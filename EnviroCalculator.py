import googlemaps
import json
from datetime import datetime
import time
import numpy
from scipy.stats import norm
import pandas as pd
gmaps = googlemaps.Client(key='hidden')
def viewBooking(username):
    with open ('accounts.json', 'r+') as file:
        existingData = json.load(file)
        try:
            activeBooking = existingData[f"{username}"]["Booking"]
        except:
            #201 code for no booking
            return 201
        return json.dumps(activeBooking)
class Booking:
    #Taking user input to when creating a new instance of the Booking class
    def __init__(self, Origin, Destination, DepDateTime, PassengerCount):
        self.Origin = Origin 
        self.Destination = Destination
        self.DepDateTime = DepDateTime
        self.PassengerCount = PassengerCount
        #Converts the Date and Time entered by the user into Unix Epoch form to allow for it to be used in the GoogleMapsAPI
        self.UnixDepTime = time.mktime((datetime.strptime(DepDateTime,"%Y-%m-%d %H:%M")).timetuple())
    def printtest(self):
        #Returns the entered variables to the user for testing purposes
        #print(f"{self.Origin} {self.Destination} {self.DepDateTime} {self.UnixDepTime}")
        pass
    def CreateBooking(self, Username, Distance, Time):
        #Method that will save the booking's information in the JSON based database
        self.activeuser = Username
        with open('accounts.json', 'r+') as file:
            existingData = json.load(file)
            existingData[f"{self.activeuser}"]["Booking"] = {
            "Origin": self.Origin,
            "Destination": self.Destination,
            "Date/Time": self.DepDateTime,
            "Passengers": self.PassengerCount,
            "Distance": f"{round((Distance / 1000), 2)}km / {round((Distance / 1609), 2)} Miles",
            "Time": str(time.strftime("%H:%M:%S", time.gmtime(Time)))
            }
            file.seek(0)
            json.dump(existingData, file, indent=4)
            return 200

class EnviroCalc(Booking):
    def __init__(self, Origin, Destination, DepDateTime, PassengerCount):
        #This __init__ method will run whenever a new booking is made
        super().__init__(Origin, Destination, DepDateTime, PassengerCount)
    def AddressValidation(self):    
        #Google Maps Address Validation API request, focusing on the result and verdict fields to allow the validation to utilise the granularity attributes
        departvalidjson = (gmaps.addressvalidation(self.Origin, regionCode='UK'))['result']['verdict']
        destinationvalidjson = (gmaps.addressvalidation(self.Destination, regionCode='UK'))['result']['verdict']
        self.depvalid = 0
        self.destvalid = 0
        #Checks if the inputGranularity, validationGranularity and geocodeGranularity are all of a high quality (premise, sub-premise or premise-proximity)
        if (departvalidjson['inputGranularity'] == 'PREMISE' or 
            departvalidjson['inputGranularity'] == 'SUB_PREMISE' or 
            departvalidjson['inputGranularity'] == 'PREMISE_PROXIMITY') and (departvalidjson['validationGranularity'] == 'PREMISE' or 
                                                                             departvalidjson['validationGranularity'] == 'SUB_PREMISE' or
                                                                             departvalidjson['validationGranularity'] == 'PREMISE_PROXIMITY') and (departvalidjson['geocodeGranularity'] == 'PREMISE' or 
                                                                                                                                                   departvalidjson['geocodeGranularity'] == 'SUB_PREMISE' or
                                                                                                                                                   departvalidjson['geocodeGranularity'] == 'PREMISE_PROXIMITY'):
            self.depvalid = 1
        #Same as departure validation but instead for the arrival address
        if (destinationvalidjson['inputGranularity'] == 'PREMISE' or 
            destinationvalidjson['inputGranularity'] == 'SUB_PREMISE' or
            destinationvalidjson['inputGranularity'] == 'PREMISE_PROXIMITY') and (destinationvalidjson['validationGranularity'] == 'PREMISE' or 
                                                                                  destinationvalidjson['validationGranularity'] == 'SUB_PREMISE' or
                                                                                  destinationvalidjson['validationGranularity'] == 'PREMISE_PROXIMITY') and (destinationvalidjson['geocodeGranularity'] == 'PREMISE' or 
                                                                                                                                                             destinationvalidjson['geocodeGranularity'] == 'SUB_PREMISE' or
                                                                                                                                                             destinationvalidjson['geocodeGranularity'] == 'PREMISE_PROXIMITY'):
            self.destvalid = 1    
        if self.destvalid == 0 and self.depvalid == 0:
            #202 is the code for invalid departure and invalid destination
            return 202
        elif self.destvalid == 0 and self.depvalid == 1:
            #201 is the code for invalid destination only.
            return 201
        elif self.destvalid == 1 and self.depvalid == 0:
            #203 is the code for invalid departure only
            return 203
        else:
            #200 is the code for a valid address
            return 200
    def EnviroScoreCalc(self):
        #Variables that are used within the Envrioscore calculation as well as the route number
        self.directionsjson = gmaps.directions(self.Origin, self.Destination, mode="driving", departure_time = self.UnixDepTime, alternatives=True)
        self.routes = 0
        self.distance = []
        self.timetaken = []
        self.timetakentraffic = []
        #for loop works out how many route options are provided by the Google maps api and assigns the variables to an array based on route number
        for i in range(0,3):
            try:
                if self.directionsjson[i] != None:
                    self.distance.append(self.directionsjson[i]['legs'][0]['distance']['value'])
                    self.timetaken.append(self.directionsjson[i]['legs'][0]['duration']['value'])
                    self.timetakentraffic.append(self.directionsjson[i]['legs'][0]['duration_in_traffic']['value'])
                    self.routes = self.routes + 1
            except:
                pass
        #Converts the provided address into latitude and longitude
        latOrigin = (gmaps.geocode(self.Origin)[0]['geometry']['location']['lat'])
        longOrigin = (gmaps.geocode(self.Origin)[0]['geometry']['location']['lng'])
        latDestination = (gmaps.geocode(self.Destination)[0]['geometry']['location']['lat'])
        longDestination = (gmaps.geocode(self.Destination)[0]['geometry']['location']['lng'])
        self.elevation = round((gmaps.elevation((latDestination, longDestination))[0]['elevation']) - (gmaps.elevation((latOrigin, longOrigin))[0]['elevation']))
        self.trafficscore = []
        self.totalscore = []
        self.elevationscore = (ElevationScoreCalc(self))
        self.fuelscore = (FuelScoreCalc(self))
        routenum = 0
        for routenum in range(0, self.routes):
            self.trafficscore.append(TrafficScoreCalc(self, routenum))   
            self.totalscore.append((self.trafficscore[routenum] + self.elevationscore + self.fuelscore))
        EnviroRoutes = {
            "Distances": self.distance,
            "TimeTakenTraffic": self.timetakentraffic,
            "FinalScores": self.totalscore,
            "RouteCount": self.routes
        }
        return(EnviroRoutes)
def TrafficScoreCalc(self, routenum):
    NormProbability = NormalDistribution(self, (self.timetakentraffic[routenum]), routenum)
    return((NormProbability * 65))
def NormalDistribution(self, TimeTakenTraffic, routenum):
    values = []
    for timebase in range(1,5):
        #Code that produces a new API response for the desired journey adding 1 hour to the departure time each recursion
        timechange = (timebase * 3600) #Time Change is +- i * one hour then + one week into future below
        normalapiresponseforward = gmaps.directions(self.Origin, self.Destination, mode="driving", departure_time = (self.UnixDepTime + timechange + 604800), alternatives=True)
        #Time taken in traffic forward hours is added to list
        values.append((normalapiresponseforward[0]['legs'][0]['duration_in_traffic']['value']))
        normalapiresponsebackward = gmaps.directions(self.Origin, self.Destination, mode="driving", departure_time = (self.UnixDepTime - timechange + 604800), alternatives=True)
        #Time taken in traffic backward hours is addd to list
        values.append((normalapiresponsebackward[0]['legs'][0]['duration_in_traffic']['value']))
        
    #Code below sets mean as provided by API and calculates standard deviation from the 10 values.
    mean = (normalapiresponseforward[routenum]['legs'][0]['duration']['value'])
    stddeviation = numpy.std(values)
    #Calculates the probability that greater than the time taken in traffic of the original journey occurs  
    cdf_value = norm(loc=mean , scale=stddeviation).cdf(TimeTakenTraffic)
    return(1 - cdf_value)
def ElevationScoreCalc(self):
    #Proportion of elevation compared to typical UK elevation of 20m
    elevationchange = (self.elevation / (20))
    ElevationScore = (1/elevationchange) * 7.5
    #Ensures that the ElevationScore does not exceed maximum of 15 and if the elevation is negative then the elevation score is at a maximum regardless.
    if ElevationScore > 15 or ElevationScore < 0:
        ElevationScore = 15
    return(ElevationScore)
def FuelScoreCalc(self):
    carValid = 0
    #Reads the CSV file and stores it in the variable CarDataPresent
    CarDataPresent = pd.read_csv("Latest_VehicleData.csv", encoding='latin-1', header=0, usecols=['Manufacturer', 'Model', 'WLTP CO2'])
    CarData2016 = pd.read_csv("2016_VehicleData.csv", encoding='latin-1', header=0, usecols=['Manufacturer', 'Model', 'CO2 g/km'])
    #Takes input of car make and model from the user and checks if its present in either database
    while carValid == 0:
        carMake = "Toyota"
        carModel = "Prius"
        #The user input for car make and model is used within the database
        carDF = CarDataPresent.loc[(CarDataPresent['Manufacturer'].str.contains(carMake, case=False)) & (CarDataPresent['Model'].str.contains(carModel, case=False))]
        #Checks if the dataframe is empty meaning the user input has no values, if true then the 2016 database will be checked
        if carDF.empty == True:
            carDF = CarData2016.loc[(CarData2016['Manufacturer'].str.contains(carMake, case=False)) & (CarData2016['Model'].str.contains(carModel, case=False))]
            #Checks if vehicle is in 2016 database if not present then the user input is returned as invalid
            if carDF.empty == True:
                print("Invalid Vehicle")
            else:
                #Removes any rows that has a missing value for emissions
                carDF = carDF[carDF['CO2 g/km'].notna()]
                #sum of the emissions value for all selected rows
                sumemission = (carDF["CO2 g/km"].sum())            
                carValid = 1
        else:
            #Removes any rows that has a missing value for emissions
            carDF = carDF[carDF['WLTP CO2'].notna()]
            #sum of the emissions value for all selected rows
            sumemission = (carDF["WLTP CO2"].sum())
            carValid = 1        
    #Obtains how many values there are for Emissions to use when finding average
    rowcount = len(carDF)
    average = (sumemission / rowcount)
    FuelProp = (average / 150)
    FuelScore = (1/FuelProp) * 10
    if FuelScore > 20:
        FuelScore = 20
    return(FuelScore)


    
        






