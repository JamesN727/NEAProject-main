import { React, useState } from "react";
import { StyleSheet, Text, View, TextInput, Button, Alert } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import DateTimePicker from 'react-native-ui-datepicker';
import dayjs from 'dayjs';
import { Picker } from '@react-native-picker/picker';
import JSONTree from 'react-native-json-tree';
//RoutesJSON is globally declared so that the route select page can access this information
var RoutesJSON
//Selected route is globally declared so that it can be accessed within the route selection
var SelectedRoute
//NewBookingDetails as global variab;le
var newBookingDetails
//Global Variable for user that is currently logged in and active booking
var ActiveLogin
var ActiveBookingJSON
var AllBookingsJSON
//Function that converts seconds to hours and mins using built in Date function
function toTime(seconds) {
  var date = new Date(null);
  date.setSeconds(seconds);
  return date.toISOString().substr(11, 8);
}
//The Stack Navigator which allows for multiple pages to be navigated across
const Stack = createNativeStackNavigator();
const app = () => {
  //Each Page(stack), is assigned to a function.
  return (
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="Login" component={LogInScreen} />
        <Stack.Screen name="HomePage" component={HomeScreen} />
        <Stack.Screen name="Make a Booking" component={BookingScreen} />
        <Stack.Screen name="Create an Account" component={AccountCreateScreen} />
        <Stack.Screen name="RouteSelect" component={RouteSelect} />
        <Stack.Screen name="BookingConfirmation" component={BookingConfirmation} />
        <Stack.Screen name="ManageBooking" component={ManageBooking} />
        <Stack.Screen name="AdminPage" component={AdminPage} />
        <Stack.Screen name="AccountDataPage" component={AccountDataPage} />
        <Stack.Screen name="BookingDataPage" component={BookingDataPage} />
      </Stack.Navigator>
    </NavigationContainer>
  )
}
//The function that holds all login screen elements
const LogInScreen = ({ navigation }) => {
  var [UsernameText, setUsernameText] = useState('');
  var [PasswordText, setPasswordText] = useState('');
  //Anything placed within the View element is a GUI element and contains elements that will be displayed to the user
  return (
    <View style={styles.container}>
      <Text style={styles.maintext}>Swan Cars</Text>
      <TextInput
        style={styles.inputfield}
        placeholder="Username"
        onChangeText={newValue => setUsernameText(newValue)}
      />
      <TextInput
        style={styles.inputfield}
        placeholder="Password"
        secureTextEntry={true}
        onChangeText={newValue => setPasswordText(newValue)}
      />
      {ButtonCondition()}
      <Button
        title="Create an Account"
        onPress={() => {
          navigation.navigate('Create an Account');
        }}
      />
    </View>
  )
  //Below is the function that is responsible for disabling the log in button if the text fields are left blank
  function ButtonCondition() {
    if (UsernameText === "" || PasswordText === "") {
      return <Button
        title="Log in"
        disabled={true}
      />
    } else {
      return <Button
        title="Log in"
        onPress={() => { LoginValidation() }}
      />
    }
  }
  async function LoginValidation() {
    //Assigns Login information to JSON object to be sent 
    const LoginInfoObj = {
      "LoginInfo": {
        "Username": UsernameText,
        "Password": PasswordText,
      }
    };
    //POST request to flask server to check for the username and password in the database
    const LoginResponse = await fetch('http://127.0.0.1:5000/LoginValidation', {
      method: 'POST',
      headers: {
        'Content-type': 'application/json'
      },
      body: JSON.stringify(LoginInfoObj),
    });
    if (LoginResponse.status == 202)
      alert('Username or Password invalid')
    else if (LoginResponse.status == 201) {
      ActiveLogin = UsernameText
      navigation.navigate('AdminPage')
    }
    else if (LoginResponse.status == 200) {
      ActiveLogin = UsernameText;
      navigation.navigate('HomePage')
    }
    return LoginResponse.json()
  }
};
const AdminPage = ({ navigation }) => {
  return (
    <View style={styles.container}>
      <Button
        title="View All Account Data"
        onPress={() => navigation.navigate("AccountDataPage")}
      />
      <Button
        title="View all Bookings"
        onPress={() => ViewAllBookings()}
      />
    </View>
  )
  async function ViewAllBookings() {
    const response = await fetch('http://127.0.0.1:5000/GetAllBookings', {
      method: 'POST',
    });
    if (response.status == 200) {
      AllBookingsJSON = JSON.parse(await response.json())
      navigation.navigate("BookingDataPage")
    }
  }
};
const AccountDataPage = ({ navigation }) => {
  return (
    <View style={styles.container}>
      {JSONViewer()}
    </View>
  )
  function JSONViewer() {
    const JSONdata = require('./accounts.json');
    return (
      <JSONTree data={JSONdata} />
    )
  }
};
const BookingDataPage = ({ navigation }) => {
  var [AdminUsernameText, setAdminUsernameText] = useState('');
  return (
    <View style={styles.container}>
      <JSONTree data={AllBookingsJSON} />
      <Text style={styles.subtext}>Enter the username of the booking to delete:</Text>
      <TextInput
        style={styles.inputfield}
        placeholder="Username"
        onChangeText={newValue => setAdminUsernameText(newValue)}
      />
      {DelAdminBookingButton()}
    </View>
  )
  function DelAdminBookingButton() {
    if (AdminUsernameText == "") {
      return (
        <Button
          title="Delete Booking"
          disabled={true}
        />
      )
    }
    else {
      return (
        <Button
          title="Delete Booking"
          onPress={() => AdminDeleteBooking()}
        />
      )
    }
  }
  async function AdminDeleteBooking() {
    var AdminDelUsername = {
      "ToDelUsername": AdminUsernameText
    }
    const response = await fetch('http://127.0.0.1:5000/AdminDelBooking', {
      method: 'POST',
      headers: {
        'Content-type': 'application/json'
      },
      body: JSON.stringify(AdminDelUsername),
    });
    if (response.status == 200) {
      alert("Booking Deleted")
      navigation.navigate("AdminPage")
    }
  }
}
const HomeScreen = ({ navigation }) => {
  return (
    <View style={styles.container}>
      <Text style={styles.maintext}>Welcome</Text>
      <Button
        title="Make a Booking"
        onPress={() => navigation.navigate('Make a Booking')}
      />
      <Button
        title="Manage Bookings"
        onPress={() => { GetBooking() }} />
    </View>
  )
  async function GetBooking() {
    var ActiveLoginJSON = {
      "Username": ActiveLogin
    }
    const response = await fetch('http://127.0.0.1:5000/ViewBooking', {
      method: 'POST',
      headers: {
        'Content-type': 'application/json'
      },
      body: JSON.stringify(ActiveLoginJSON),
    });
    if (response.status == 201) {
      ActiveBookingJSON = 0
      navigation.navigate("ManageBooking")
    }
    else if (response.status == 200) {
      ActiveBookingJSON = JSON.parse(await response.json());
      navigation.navigate("ManageBooking")
    }

  }
};
const ManageBooking = ({ navigation }) => {
  return (
    <View style={styles.container}>
      <Text style={styles.maintext}>Manage Booking</Text>
      {BookingDetails()}
      {DeleteBookingButton()}
    </View>
  )
  function BookingDetails() {
    if (ActiveBookingJSON == 0) {
      return (
        <View style={styles.container}>
          <Text style={styles.subtext}>No Active Booking</Text>
        </View>
      )
    }
    else {
      return (
        <View style={styles.container}>
          <Text style={styles.subtext}>Origin: {ActiveBookingJSON["Origin"]}</Text>
          <Text style={styles.subtext}>Destination: {ActiveBookingJSON["Destination"]}</Text>
          <Text style={styles.subtext}>Departure Date/Time: {ActiveBookingJSON["Date/Time"]}</Text>
          <Text style={styles.subtext}>Passenger Count: {ActiveBookingJSON["Passengers"]}</Text>
        </View>
      )
    }
  }
  function DeleteBookingButton() {
    if (ActiveBookingJSON == 0) {
      return (
        <Button
          title="Delete Booking"
          disabled={true} />
      )
    }
    else {
      return (
        <Button
          title="Delete Booking"
          onPress={() => DeleteBooking()} />
      )
    }
  }
  async function DeleteBooking() {
    const response = await fetch('http://127.0.0.1:5000/DeleteBooking', {
      method: 'POST',
    });
    if (response.status == 200) {
      alert("Booking Deleted")
      navigation.navigate("HomePage")
    }
  }
}
const BookingScreen = ({ navigation }) => {
  var [OriginText, setOriginText] = useState('');
  var [DestinationText, setDestinationText] = useState('');
  var [DateTime, setDateTime] = useState(dayjs());
  var [selectedPassengers, setSelectedPassengers] = useState();
  return (
    <View style={styles.container}>
      <Text style={styles.maintext}>Make a Booking</Text>
      <TextInput
        style={styles.inputfield}
        placeholder="Origin"
        onChangeText={(newValue => setOriginText(newValue))}
      />
      <TextInput
        style={styles.inputfield}
        placeholder="Destination"
        onChangeText={(newValue => setDestinationText(newValue))}
      />
      <Text style={styles.subtext}>Select Departure Date and Time:</Text>
      <View style={styles.DateTime}>
        <DateTimePicker
          mode="single"
          date={DateTime}
          onChange={(params) => setDateTime(params.date)}
          minDate={dayjs()}
          height={150}
          timePicker={true}
        />
      </View>
      <Text style={styles.subtext}>Number of Passengers:</Text>
      <Picker
        selectedValue={selectedPassengers}
        onValueChange={(itemValue, itemIndex) =>
          setSelectedPassengers(itemValue)
        }>
        <Picker.Item label="0" value="0" />
        <Picker.Item label="1" value="1" />
        <Picker.Item label="2" value="2" />
        <Picker.Item label="3" value="3" />
        <Picker.Item label="4" value="4" />
        <Picker.Item label="5" value="5" />
        <Picker.Item label="6" value="6" />
        <Picker.Item label="7" value="7" />
      </Picker>
      <Button
        title="Submit"
        onPress={() => { SubmitBooking() }}
      />
    </View>
  )
  async function SubmitBooking() {
    newBookingDetails = {
      "Booking": {
        "Origin": OriginText,
        "Destination": DestinationText,
        "DateTime": DateTime,
        "Passenger": selectedPassengers,
        "Username": ActiveLogin
      }
    };
    //Function that calls the flask python server to send the new account data over.
    const response = await fetch('http://127.0.0.1:5000/SubmitBooking', {
      method: 'POST',
      headers: {
        'Content-type': 'application/json'
      },
      body: JSON.stringify(newBookingDetails),
    });
    if (response.status == 202) {
      alert('Origin and Destination Addresses are invalid')
    }
    else if (response.status == 201) {
      alert('Invalid Destination address')
    }
    else if (response.status == 203) {
      alert('Invalid Origin Address')
    }
    else if (response.status == 200) {
      RoutesJSON = JSON.parse(await response.json());
      console.log(RoutesJSON)
      navigation.navigate("RouteSelect")
    }
  }
}
const RouteSelect = ({ navigation }) => {
  //The layout of the page is seen, with each function for each route
  return (
    <View style={styles.container}>
      <Text style={styles.maintext}>Route 1</Text>
      {RouteOne()}
      {Route1Button()}
      <Text style={styles.maintext}>Route 2</Text>
      {RouteTwo()}
      {Route2Button()}
      <Text style={styles.maintext}>Route 3</Text>
      {RouteThree()}
      {Route3Button()}
    </View>
  )
  //Function for assigning the correct route when registering booking
  function PickRoute(routeNum) {
    SelectedRoute = routeNum
    navigation.navigate("BookingConfirmation")
  }
  function Route1Button() {
    return (
      <Button
        title="Select Route 1"
        onPress={() => { PickRoute(1) }}
      />
    )
  }
  //Checks if the route exists and hence disables the button if it does not
  function Route2Button() {
    if (RoutesJSON["RouteCount"] > 1) {
      return (
        <Button
          title="Select Route 2"
          onPress={() => { PickRoute(2) }}
        />
      )
    }
    else {
      return (
        <Button
          title="Select Route 2"
          disabled={true}
        />
      )
    }
  }
  function Route3Button() {
    if (RoutesJSON["RouteCount"] > 2) {
      return (
        <Button
          title="Select Route 3"
          onPress={() => { PickRoute(3) }}
        />
      )
    }
    else {
      return (
        <Button
          title="Select Route 3"
          disabled={true}
        />
      )
    }
  }
}
//Function for Route one, no if statement as there will always be at least one route
function RouteOne() {
  var Distance1 = RoutesJSON["Distances"][0]
  //toTime is a previously declared function that converts seconds to hours minutes and seconds
  var Time1 = toTime(RoutesJSON["TimeTakenTraffic"][0])
  var EnviroScore1 = RoutesJSON["FinalScores"][0]
  //Returns the route information as required
  return (
    <View style={styles.container}>
      <Text style={styles.subtext}>Distance: {(Distance1 / 1000).toFixed(2)}km / {(Distance1 / 1609).toFixed(2)} Miles</Text>
      <Text style={styles.subtext}>Journey Time: {Time1}</Text>
      <Text style={styles.subtext}>Environmental Efficiency Score: {EnviroScore1.toFixed(2)} / 100</Text>
    </View>
  )
}
//Same function as RouteOne but has an if statement to check if the route is present
function RouteTwo() {
  if (RoutesJSON["RouteCount"] > 1) {
    var Distance2 = RoutesJSON["Distances"][1]
    var Time2 = toTime(RoutesJSON["TimeTakenTraffic"][1])
    var EnviroScore2 = RoutesJSON["FinalScores"][1]
    return (
      <View style={styles.container}>
        <Text style={styles.subtext}>Distance: {(Distance2 / 1000).toFixed(2)}km / {(Distance2 / 1609).toFixed(2)} Miles</Text>
        <Text style={styles.subtext}>Journey Time: {Time2}</Text>
        <Text style={styles.subtext}>Environmental Efficiency Score: {EnviroScore2.toFixed(2)} / 100</Text>
      </View>
    )
  }
  else {
    return (
      <Text style={styles.subtext}>No Route Available</Text>
    )
  }
}
//Same as RouteTwo but for the third route
function RouteThree() {
  if (RoutesJSON["RouteCount"] > 2) {
    var Distance3 = RoutesJSON["Distances"][2]
    var Time3 = toTime(RoutesJSON["TimeTakenTraffic"][2])
    var EnviroScore3 = RoutesJSON["FinalScores"][2]
    return (
      <View style={styles.container}>
        <Text style={styles.subtext}>Distance: {(Distance3 / 1000).toFixed(2)}km / {(Distance3 / 1609).toFixed(2)} Miles</Text>
        <Text style={styles.subtext}>Journey Time: {Time3}</Text>
        <Text style={styles.subtext}>Environmental Efficiency Score: {EnviroScore3.toFixed(2)} / 100</Text>
      </View>
    )
  }
  else {
    return (
      <Text style={styles.subtext}>No Route Available</Text>
    )
  }
}
const BookingConfirmation = ({ navigation }) => {
  return (
    <View style={styles.container}>
      <Text style={styles.maintext}>Confirm Details</Text>
      {SelectBookingDetails()}
    </View>
  )
  function SelectBookingDetails() {
    var Distance = RoutesJSON["Distances"][(SelectedRoute - 1)]
    return (
      <View style={styles.container}>
        <Text style={styles.subtext}>Origin: {newBookingDetails["Booking"]["Origin"]}</Text>
        <Text style={styles.subtext}>Destination: {newBookingDetails["Booking"]["Destination"]}</Text>
        <Text style={styles.subtext}>Date/Time: {newBookingDetails["Booking"]["DateTime"]}</Text>
        <Text style={styles.subtext}>Passenger Count: {newBookingDetails["Booking"]["Passenger"]}</Text>
        <Text style={styles.subtext}>Distance: {(Distance / 1000).toFixed(2)}km / {(Distance / 1609).toFixed(2)} Miles</Text>
        <Text style={styles.subtext}>Journey Time: {toTime(RoutesJSON["TimeTakenTraffic"][(SelectedRoute - 1)])}</Text>
        <Text style={styles.subtext}>Environmental Efficiency Score: {(RoutesJSON["FinalScores"][(SelectedRoute - 1)]).toFixed(2)}</Text>
        <Button
          title="Submit"
          onPress={() => FinaliseBooking()}
        />
      </View>
    )
    async function FinaliseBooking() {
      var FinalsiseBookingData = {
        "UserInfo": {
          "Username": ActiveLogin,
          "SelectedRoute": SelectedRoute
        }
      }
      const response = await fetch('http://127.0.0.1:5000/FinaliseBooking', {
        method: 'POST',
        body: JSON.stringify(FinalsiseBookingData)
      });
      if (response.status == 200) {
        alert('Booking Successful')
        navigation.navigate('HomePage')
      }
      return response


    }

  }
}
const AccountCreateScreen = ({ navigation }) => {
  var [NewFullName, setNewFullName] = useState('');
  var [NewUsername, setNewUsername] = useState('');
  var [NewEmail, setNewEmail] = useState('');
  var [NewPassword, setNewPassword] = useState('');
  var [NewPasswordConfirm, setNewPasswordConfirm] = useState('');
  return (
    <View style={styles.container}>
      <Text style={styles.maintext}>Create an Account</Text>
      <TextInput
        style={styles.inputfield}
        placeholder="Full Name"
        onChangeText={newValue => setNewFullName(newValue)}
      />
      <TextInput
        style={styles.inputfield}
        placeholder="Username"
        onChangeText={newValue => setNewUsername(newValue)}
      />
      <TextInput
        style={styles.inputfield}
        placeholder="Email Address"
        onChangeText={newValue => setNewEmail(newValue)}
      />
      <TextInput
        style={styles.inputfield}
        placeholder="Password"
        onChangeText={newValue => setNewPassword(newValue)}
        secureTextEntry={true}
      />
      <TextInput
        style={styles.inputfield}
        placeholder="Confirm Password"
        onChangeText={newValue => setNewPasswordConfirm(newValue)}
        secureTextEntry={true}
      />
      {AccountButtonCondition()}
      <Text style={styles.subtext}>Username: At least 5 characters, Password: At least 8 characters and contain numbers, Email: must contain @</Text>
      <Text style={styles.subtext}>All Fields must be entered and the passwords must be equal</Text>
    </View>
  )
  //Function that ensures that all of the fields have data entered as well as ensuring that the password and confirm password are equal
  function AccountButtonCondition() {
    if (NewUsername === "" || NewPassword === "" || NewFullName === "" || NewPasswordConfirm === "" || NewEmail === "")
      return <Button
        title="Submit"
        disabled={true}
      />
    else if (NewPassword != NewPasswordConfirm)
      return <Button
        title="Submit"
        disabled={true}
      />
    else if (NewUsername.length < 5 || NewPassword.length < 8 || /\d/.test(NewPassword) == false || NewEmail.includes('@') == false)
      return <Button
        title="Submit"
        disabled={true}
      />
    else
      return <Button
        title="Submit"
        onPress={() => { SendData() }}
      />
  }
  async function SendData() {
    const newAccountObj = {
      "Account": {
        "Username": NewUsername,
        "Fullname": NewFullName,
        "Email": NewEmail,
        "Password": NewPassword,
        "Type": "Customer",
      }
    };
    //Function that calls the flask python server to send the new account data over.
    const response = await fetch('http://127.0.0.1:5000/PostNewAccount', {
      method: 'POST',
      headers: {
        'Content-type': 'application/json'
      },
      body: JSON.stringify(newAccountObj),
    });
    if (response.status == 201)
      alert('Username is already in use')
    else
      alert('Account Created')
    return response.json()
  }
}
export default app;
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#34568B',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  maintext: {
    fontSize: 36,
    color: 'white',
    fontFamily: 'Courier',
    fontWeight: 'bold',
    letterSpacing: '1.5',
    padding: 15,
  },
  inputfield: {
    height: 20,
    borderColor: 'white',
    borderWidth: 2,
    backgroundColor: 'gray',
    width: 250,
    height: 50,
    borderRadius: 15,
    padding: 10,
  },
  subtext: {
    fontSize: 18,
    color: 'white',
    fontFamily: 'Courier',
    fontWeight: 'bold',
    letterSpacing: '1.5',
    padding: 15,
  },
  DateTime: {
    backgroundColor: 'white',
    width: 300,
    padding: 30,
    borderColor: 'black',
    borderWidth: 2,
    borderRadius: 15,
  }
})
