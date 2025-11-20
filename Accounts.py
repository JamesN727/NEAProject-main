import json
class accounts:
    def __init__(self):
        pass  
    def register(self, newAccountData):
        self.newAccount = newAccountData
        self.NewUsername = self.newAccount["Account"]["Username"]    
        with open('accounts.json', 'r+') as file:
            #Loads existing data to python variable
            existingData = json.load(file)
            if self.NewUsername in existingData:
                #Returns 201 which will be the code for the username already exists
                return 201
            else:
                #Writes new data to existing file and the username is the index
                existingData[f"{self.NewUsername}"] = (self.newAccount)
                #Ensures file current position is set correctly
                file.seek(0)
                #converts and writes in JSON
                json.dump(existingData, file, indent=4)
                #200 is the code for a valid
                return 200
    def LoginValidation(self, Username, Password):
        self.Username = Username
        self.Password = Password
        with open('accounts.json', 'r+') as file:
            #Opens the accounts.json file
            accountData = json.load(file)
            #Checks if the username exists
            if self.Username in accountData:
                #Checks if the password is correct 
                if self.Password == accountData[self.Username]["Account"]["Password"]:
                    if accountData[self.Username]["Account"]["Type"] == "Customer":
                        #200 is the code for a valid customer login
                        return 200
                    elif accountData[self.Username]["Account"]["Type"] == "Admin":
                        #201 is the code a a valid admin login
                        return 201
                else:
                    #202 is the code for an invalid username or password
                    return 202
            else:
                #202 is the code for if the username or password is incorrect
                return 202