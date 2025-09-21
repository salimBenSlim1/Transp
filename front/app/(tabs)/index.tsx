import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Dimensions,
  Platform,
  PermissionsAndroid,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';

const { width, height } = Dimensions.get('window');

const TransportBooking = () => {
  const [currentLocation, setCurrentLocation] = useState('');
  const [currentCoords, setCurrentCoords] = useState(null);
  const [destination, setDestination] = useState('');
  const [destinationCoords, setDestinationCoords] = useState(null);
  const [description, setDescription] = useState('');
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [bookingStep, setBookingStep] = useState(1);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [locationPermission, setLocationPermission] = useState(false);

  // Request location permissions
  const requestLocationPermission = async () => {
    try {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Permission',
            message: 'This app needs access to location to find your current position',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } else {
        const { status } = await Location.requestForegroundPermissionsAsync();
        return status === 'granted';
      }
    } catch (err) {
      console.warn(err);
      return false;
    }
  };

  // Get current location using device GPS
  const getCurrentLocation = async () => {
    setIsLoadingLocation(true);
    
    try {
      const hasPermission = await requestLocationPermission();
      
      if (!hasPermission) {
        Alert.alert(
          'Permission Denied',
          'Location permission is required to detect your current position. Please enable it in settings.',
          [{ text: 'OK' }]
        );
        setIsLoadingLocation(false);
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
        timeout: 15000,
        maximumAge: 10000,
      });

      const { latitude, longitude } = location.coords;
      setCurrentCoords({ latitude, longitude });

      // Reverse geocoding to get address
      const reverseGeocode = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });

      if (reverseGeocode.length > 0) {
        const address = reverseGeocode[0];
        const fullAddress = `${address.street || ''} ${address.streetNumber || ''}, ${address.city || ''}, ${address.region || ''} ${address.postalCode || ''}`.trim();
        setCurrentLocation(fullAddress);
      } else {
        setCurrentLocation(`${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
      }

      Alert.alert('Success', 'Current location detected successfully!');
    } catch (error) {
      console.error('Error getting location:', error);
      Alert.alert(
        'Location Error',
        'Unable to get your current location. Please enter it manually or try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsLoadingLocation(false);
    }
  };

  // Handle map press for destination
  const handleMapPress = (event) => {
    const { latitude, longitude } = event.nativeEvent.coordinate;
    setDestinationCoords({ latitude, longitude });
    
    // Reverse geocoding for destination
    Location.reverseGeocodeAsync({ latitude, longitude })
      .then((reverseGeocode) => {
        if (reverseGeocode.length > 0) {
          const address = reverseGeocode[0];
          const fullAddress = `${address.street || ''} ${address.streetNumber || ''}, ${address.city || ''}, ${address.region || ''} ${address.postalCode || ''}`.trim();
          setDestination(fullAddress);
        } else {
          setDestination(`${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
        }
      })
      .catch(() => {
        setDestination(`${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
      });
  };

  const handleBooking = () => {
    if (currentLocation && destination && selectedDate && selectedTime) {
      Alert.alert(
        'Booking Confirmed',
        'Your transport booking has been submitted successfully! We will contact you shortly.',
        [
          {
            text: 'OK',
            onPress: () => {
              // Reset form
              setCurrentLocation('');
              setCurrentCoords(null);
              setDestination('');
              setDestinationCoords(null);
              setDescription('');
              setSelectedDate('');
              setSelectedTime('');
              setBookingStep(1);
            }
          }
        ]
      );
    }
  };

  return (
    <LinearGradient
      colors={['#6A0DAD', '#9F5FDD']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={styles.container}
    >
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>🚛 Transport Booking</Text>
            <Text style={styles.subtitle}>Book reliable furniture transport service</Text>
          </View>

          <View style={styles.card}>
            {/* Progress Indicator */}
            <View style={styles.progressContainer}>
              {[1, 2, 3].map((step) => (
                <View key={step} style={styles.progressStep}>
                  <View style={[
                    styles.progressCircle,
                    bookingStep >= step ? styles.progressCircleActive : styles.progressCircleInactive
                  ]}>
                    <Text style={[
                      styles.progressText,
                      bookingStep >= step ? styles.progressTextActive : styles.progressTextInactive
                    ]}>
                      {step}
                    </Text>
                  </View>
                  {step < 3 && (
                    <View style={[
                      styles.progressLine,
                      bookingStep > step ? styles.progressLineActive : styles.progressLineInactive
                    ]} />
                  )}
                </View>
              ))}
            </View>

            {bookingStep === 1 && (
              <View style={styles.stepContainer}>
                <Text style={styles.stepTitle}>Step 1: Pickup Location</Text>
                
                {/* Current Location */}
                <View style={styles.inputContainer}>
                  <Text style={styles.label}>Current Location</Text>
                  <View style={styles.locationInputRow}>
                    <TextInput
                      style={[styles.input, styles.locationInput]}
                      value={currentLocation}
                      onChangeText={setCurrentLocation}
                      placeholder="Enter your current address"
                      placeholderTextColor="rgba(255,255,255,0.7)"
                      multiline
                    />
                    <TouchableOpacity
                      style={[styles.gpsButton, isLoadingLocation && styles.gpsButtonDisabled]}
                      onPress={getCurrentLocation}
                      disabled={isLoadingLocation}
                    >
                      {isLoadingLocation ? (
                        <ActivityIndicator color="#6A0DAD" size="small" />
                      ) : (
                        <Text style={styles.gpsButtonText}>📍 GPS</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Map for Current Location */}
                {currentCoords ? (
                  <View style={styles.mapContainer}>
                   
                  </View>
                ) : (
                  <View style={styles.mapPlaceholder}>
                    <Text style={styles.mapPlaceholderText}>📍</Text>
                    <Text style={styles.mapPlaceholderTitle}>GPS Location</Text>
                    <Text style={styles.mapPlaceholderSubtitle}>Tap "GPS" button to detect your location</Text>
                  </View>
                )}

                <TouchableOpacity
                  style={[styles.button, !currentLocation && styles.buttonDisabled]}
                  onPress={() => setBookingStep(2)}
                  disabled={!currentLocation}
                >
                  <Text style={styles.buttonText}>Continue to Destination</Text>
                </TouchableOpacity>
              </View>
            )}

            {bookingStep === 2 && (
              <View style={styles.stepContainer}>
                <Text style={styles.stepTitle}>Step 2: Destination & Details</Text>
                
                {/* Destination */}
                <View style={styles.inputContainer}>
                  <Text style={styles.label}>Destination Address</Text>
                  <TextInput
                    style={styles.input}
                    value={destination}
                    onChangeText={setDestination}
                    placeholder="Where should we transport your furniture?"
                    placeholderTextColor="rgba(255,255,255,0.7)"
                    multiline
                  />
                </View>

                {/* Map for Destination */}
                <View style={styles.mapContainer}>
               
                  <View style={styles.mapInstruction}>
                    <Text style={styles.mapInstructionText}>Tap on map to set destination</Text>
                  </View>
                </View>

                {/* Description */}
                <View style={styles.inputContainer}>
                  <Text style={styles.label}>Additional Details</Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    value={description}
                    onChangeText={setDescription}
                    placeholder="Describe your furniture, special instructions, access details, etc."
                    placeholderTextColor="rgba(255,255,255,0.7)"
                    multiline
                    numberOfLines={4}
                  />
                </View>

                <View style={styles.buttonRow}>
                  <TouchableOpacity
                    style={[styles.button, styles.buttonSecondary]}
                    onPress={() => setBookingStep(1)}
                  >
                    <Text style={styles.buttonSecondaryText}>Back</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.button, !destination && styles.buttonDisabled]}
                    onPress={() => setBookingStep(3)}
                    disabled={!destination}
                  >
                    <Text style={styles.buttonText}>Continue to Schedule</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {bookingStep === 3 && (
              <View style={styles.stepContainer}>
                <Text style={styles.stepTitle}>Step 3: Schedule & Confirm</Text>
                
                <View style={styles.dateTimeRow}>
                  <View style={styles.dateTimeItem}>
                    <Text style={styles.label}>⏰ Preferred Date</Text>
                    <TextInput
                      style={styles.input}
                      value={selectedDate}
                      onChangeText={setSelectedDate}
                      placeholder="YYYY-MM-DD"
                      placeholderTextColor="rgba(255,255,255,0.7)"
                    />
                  </View>

                  <View style={styles.dateTimeItem}>
                    <Text style={styles.label}>Preferred Time</Text>
                    <TextInput
                      style={styles.input}
                      value={selectedTime}
                      onChangeText={setSelectedTime}
                      placeholder="HH:MM"
                      placeholderTextColor="rgba(255,255,255,0.7)"
                    />
                  </View>
                </View>

                {/* Booking Summary */}
                <View style={styles.summaryContainer}>
                  <Text style={styles.summaryTitle}>Booking Summary</Text>
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryLabel}>From:</Text>
                    <Text style={styles.summaryValue}>{currentLocation || 'Not set'}</Text>
                  </View>
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryLabel}>To:</Text>
                    <Text style={styles.summaryValue}>{destination || 'Not set'}</Text>
                  </View>
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryLabel}>Date:</Text>
                    <Text style={styles.summaryValue}>{selectedDate || 'Not selected'}</Text>
                  </View>
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryLabel}>Time:</Text>
                    <Text style={styles.summaryValue}>{selectedTime || 'Not selected'}</Text>
                  </View>
                  {description && (
                    <View style={[styles.summaryItem, styles.summaryDescription]}>
                      <Text style={styles.summaryLabel}>Details:</Text>
                      <Text style={styles.summaryValue}>{description}</Text>
                    </View>
                  )}
                </View>

                <View style={styles.buttonRow}>
                  <TouchableOpacity
                    style={[styles.button, styles.buttonSecondary]}
                    onPress={() => setBookingStep(2)}
                  >
                    <Text style={styles.buttonSecondaryText}>Back</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.button,
                      (!currentLocation || !destination || !selectedDate || !selectedTime) && styles.buttonDisabled
                    ]}
                    onPress={handleBooking}
                    disabled={!currentLocation || !destination || !selectedDate || !selectedTime}
                  >
                    <Text style={styles.buttonText}>🚛 Confirm Booking</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>

          {/* Features */}
          <View style={styles.featuresContainer}>
            <View style={styles.feature}>
              <View style={styles.featureIcon}>
                <Text style={styles.featureIconText}>📍</Text>
              </View>
              <Text style={styles.featureTitle}>GPS Tracking</Text>
              <Text style={styles.featureDescription}>Real-time location detection for accurate pickup</Text>
            </View>
            <View style={styles.feature}>
              <View style={styles.featureIcon}>
                <Text style={styles.featureIconText}>🚛</Text>
              </View>
              <Text style={styles.featureTitle}>Professional Service</Text>
              <Text style={styles.featureDescription}>Experienced drivers with proper equipment</Text>
            </View>
            <View style={styles.feature}>
              <View style={styles.featureIcon}>
                <Text style={styles.featureIconText}>💬</Text>
              </View>
              <Text style={styles.featureTitle}>24/7 Support</Text>
              <Text style={styles.featureDescription}>Round-the-clock customer support</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingTop: 50,
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 18,
    color: 'rgba(255,255,255,0.8)',
  },
  card: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 25,
    padding: 25,
    marginBottom: 30,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
  },
  progressStep: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressCircleActive: {
    backgroundColor: 'white',
  },
  progressCircleInactive: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  progressText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  progressTextActive: {
    color: '#6A0DAD',
  },
  progressTextInactive: {
    color: 'white',
  },
  progressLine: {
    width: 60,
    height: 2,
    marginHorizontal: 8,
  },
  progressLineActive: {
    backgroundColor: 'white',
  },
  progressLineInactive: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  stepContainer: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 25,
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    marginBottom: 8,
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 12,
    padding: 15,
    color: 'white',
    fontSize: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  locationInputRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  locationInput: {
    flex: 1,
    marginRight: 12,
  },
  gpsButton: {
    backgroundColor: 'white',
    borderRadius: 12,
    paddingVertical: 15,
    paddingHorizontal: 20,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 50,
  },
  gpsButtonDisabled: {
    opacity: 0.5,
  },
  gpsButtonText: {
    color: '#6A0DAD',
    fontWeight: 'bold',
    fontSize: 14,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  mapContainer: {
    height: 200,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 20,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  mapPlaceholder: {
    height: 200,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.3)',
    marginBottom: 20,
  },
  mapPlaceholderText: {
    fontSize: 48,
    marginBottom: 10,
  },
  mapPlaceholderTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 5,
  },
  mapPlaceholderSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
  },
  mapInstruction: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.7)',
    padding: 8,
    borderRadius: 6,
  },
  mapInstructionText: {
    color: 'white',
    fontSize: 12,
    textAlign: 'center',
  },
  dateTimeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  dateTimeItem: {
    flex: 0.48,
  },
  summaryContainer: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    padding: 20,
    marginBottom: 25,
  },
  summaryTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 15,
  },
  summaryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    alignItems: 'flex-start',
  },
  summaryDescription: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.2)',
  },
  summaryLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
  },
  summaryValue: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14,
    flex: 1,
    textAlign: 'right',
    marginLeft: 10,
  },
  button: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    flex: 1,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#6A0DAD',
    fontSize: 18,
    fontWeight: 'bold',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 15,
  },
  buttonSecondary: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  buttonSecondaryText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  featuresContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  feature: {
    width: '30%',
    alignItems: 'center',
    marginBottom: 20,
  },
  featureIcon: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 30,
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  featureIconText: {
    fontSize: 24,
  },
  featureTitle: {
    color: 'white',
    fontWeight: 'bold',
    marginBottom: 5,
    textAlign: 'center',
  },
  featureDescription: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
    textAlign: 'center',
  },
});

export default TransportBooking;