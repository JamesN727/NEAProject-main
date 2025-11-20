from flask import Flask, jsonify, request
from flask_cors import CORS
import json
from Accounts import accounts
from EnviroCalculator import EnviroCalc
from EnviroCalculator import viewBooking
app = Flask(__name__)
CORS(app)
@app.route('/PostNewAccount', methods=['POST'])
def PostNewAccount():
    #Gets the JSON data from App.js and assigns to a variable
    newAccountData = request.get_json(force=True)
    #Creates instance of accounts class
    newAccClass = accounts()
    #Registers the new account and takes the HTTP status code as the variable 'code'
    code = newAccClass.register(newAccountData)
    #Returns HTTP status code back to App.js
    return '', code
@app.route('/LoginValidation', methods=['POST'])
def LoginValidation():
    #Gets the Login data as JSON 
    LoginData = request.get_json(force=True)
    #Seperates the login JSON into username and password
    LoginUsername = LoginData["LoginInfo"]["Username"]
    LoginPassword = LoginData["LoginInfo"]["Password"]
    validationClass = accounts()
    code = validationClass.LoginValidation(LoginUsername, LoginPassword)
    return '', code
@app.route('/SubmitBooking', methods=['POST'])
def SubmitBooking():
    global Booking
    global EnviroRoutesJSON
    #Gets the booking data and assigns to variable
    BookingData = request.get_json(force=True)
    #The data is then seperated into individual variables
    Origin = BookingData["Booking"]["Origin"]
    Destination = BookingData["Booking"]["Destination"]
    DateTime = BookingData["Booking"]["DateTime"]
    PassengerCount = BookingData["Booking"]["Passenger"]
    Booking = EnviroCalc(Origin, Destination, DateTime, PassengerCount)
    ValidationCode = Booking.AddressValidation()
    if ValidationCode == 200:
        EnviroRoutesJSON = Booking.EnviroScoreCalc()
        return jsonify(json.dumps(EnviroRoutesJSON)), 200
    else:
        return '', ValidationCode
@app.route('/FinaliseBooking', methods=['POST'])
def FinaliseBooking():
    UserInfo = request.get_json(force=True)
    ActiveUsername = UserInfo["UserInfo"]["Username"]
    DistanceRoutes = EnviroRoutesJSON["Distances"]
    TimeRoutes = EnviroRoutesJSON["TimeTakenTraffic"]
    RouteNum = UserInfo["UserInfo"]["SelectedRoute"]
    Distance = DistanceRoutes[(RouteNum - 1)]
    Time = TimeRoutes[(RouteNum - 1)]
    code = Booking.CreateBooking(ActiveUsername, Distance, Time)
    return '', code
@app.route('/ViewBooking', methods=['POST'])
def ViewBooking():
    global ActiveUsername
    ActiveUserJSON = request.get_json(force=True)
    ActiveUsername = ActiveUserJSON["Username"]
    BookingJSON = viewBooking(ActiveUsername)
    if BookingJSON == 201:
        #Returns nothing and the status code 201 as there is no active booking
        return '', 201
    else:
        #Returns the Booking details as JSON and the status code 200 for a valid response
        return jsonify(BookingJSON), 200
@app.route('/DeleteBooking', methods=['POST'])
def DeleteBooking():
    with open('accounts.json', 'r+') as file:
        existingData = json.load(file)
        del(existingData[f"{ActiveUsername}"]["Booking"])
        file.truncate(0)
        file.seek(0)
        json.dump(existingData, file, indent=4)
        return '', 200
@app.route('/AdminDelBooking', methods=['POST'])
def AdminDelBooking():
    AdminDelUsernameJSON = request.get_json(force=True)
    AdminDelUsername = AdminDelUsernameJSON["ToDelUsername"]
    with open('accounts.json', 'r+') as file:
        existingData = json.load(file)
        del(existingData[f"{AdminDelUsername}"]["Booking"])
        file.truncate(0)
        file.seek(0)
        json.dump(existingData, file, indent=4)
        return '', 200
@app.route('/GetAllBookings', methods=['POST'])
def GetAllBookings():
    with open('accounts.json', 'r+') as file:
        existingData = json.load(file)
        Bookings = {}
        for key in existingData:
            if "Booking" in existingData[key]:
                Bookings[f'{key}'] = existingData[key]["Booking"]
    return jsonify(json.dumps(Bookings)), 200

app.run()

    