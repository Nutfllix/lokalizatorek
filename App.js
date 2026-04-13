import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import * as Location from 'expo-location';
import MapView, { Marker, Polyline } from 'react-native-maps';
import axios from 'axios';

 
const generateUniqueId = (prefix) =>
    `${prefix}-${Math.random().toString(36).substr(2, 9)}`;
 
export default function App() {
    const [location, setLocation] = useState(null);
    const [errorMsg, setErrorMsg] = useState(null);
    const [busStops, setBusStops] = useState([]);
    const [selectedStop, setSelectedStop] = useState(null);
    const [distance, setDistance] = useState(null);
    //sdsderge
 
    const fetchBusStops = useCallback(async () => {
        try {
            const response = await axios.get(
                'https://api.um.warszawa.pl/api/action/dbtimetable_get',
                {
                    params: {
                        id: 'ab75c33d-3a26-4342-b36a-6e5fef0a3ac3',
                        apikey: '',
                    },
                }
            );
            if (response.data && response.data.result) {
                const stops = response.data.result
                    .map((item) => {
                        const values = item.values.reduce((acc, curr) => {
                            acc[curr.key] = curr.value;
                            return acc;
                        }, {});
                        if (values.szer_geo && values.dlug_geo) {
                            const latitude = parseFloat(values.szer_geo);
                            const longitude = parseFloat(values.dlug_geo);
                            if (!isNaN(latitude) && !isNaN(longitude)) {
                                return {
                                    id: generateUniqueId(`${values.zespol}-${values.slupek}`),
                                    name: values.nazwa_zespolu || 'Brak nazwy',
                                    latitude,
                                    longitude,
                                };
                            }
                        }
                        return null;
                    })
                    .filter(Boolean);
                setBusStops(stops);
            } else {
                console.error('Nie udało się pobrać przystanków');
            }
        } catch (error) {
            console.error('Błąd pobierania przystanków:', error);
        }
    }, []);
    useEffect(() => {
        const getLocationAndFetchBusStops = async () => {
            try {
                const { status } = await Location.requestForegroundPermissionsAsync();
                if (status !== 'granted') {
                    setErrorMsg('Nie masz uprawnień do lokalizacji');
                    return;
                }
                setLocation({
                    coords: {
                        latitude: 52.41605457643253,
                        longitude:  21.1787610826675,
                    },
            });
              
                await fetchBusStops();
            } catch (error) {
                console.error('Error fetching location or stops:', error);
                setErrorMsg('Wystąpił błąd podczas uzyskiwania lokalizacji');
            }
        };
        getLocationAndFetchBusStops();
    }, [fetchBusStops]); 
    
    const calculateDistance = (lat1, lon1, lat2, lon2) => {
        const R = 6371e3; 
        const φ1 = (lat1 * Math.PI) / 180;
        const φ2 = (lat2 * Math.PI) / 180;
        const Δφ = ((lat2 - lat1) * Math.PI) / 180;
        const Δλ = ((lon2 - lon1) * Math.PI) / 180;
        const a =
            Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    };
   
 
    const handleMarkerPress = (stop) => {
        if (!selectedStop || selectedStop.id !== stop.id) {
            if (location) {
                const dist = calculateDistance(
                    location.coords.latitude,
                    location.coords.longitude,
                    stop.latitude,
                    stop.longitude
                );
                setSelectedStop(stop);
                setDistance(dist.toFixed(2));
                console.log(`Wybrano przystanek: ${stop.name}, Odległość: ${dist}`);
            }
        }
    };
    const handleMapPress = () => {
        setSelectedStop(null);
        setDistance(null);
    };
    return (
        <View style={styles.container}>
            <Text style={styles.head}>Aplikacja Lokalizatorek</Text>
            <Text style={styles.text}>
                {errorMsg
                    ? errorMsg
                    : `Szerokość: ${location?.coords.latitude || ''}, Długość: ${location?.coords.longitude || ''
                    }`}
            </Text>
            {distance && selectedStop && (
                <Text style={styles.distanceText}>
                    Odległość do przystanku "{selectedStop.name}": {distance} m
                </Text>
            )}
            {location && (
                <MapView
                    style={styles.map}
                    initialRegion={{
                        latitude: location.coords.latitude,
                        longitude: location.coords.longitude,
                        latitudeDelta: 0.01,
                        longitudeDelta: 0.01,
                    }}
                    onPress={handleMapPress}
                >
                    <Marker
                        coordinate={{
                            latitude: location.coords.latitude,
                            longitude: location.coords.longitude,
                        }}
                        title='Jesteś tutaj :)'
                    />
                    {busStops.map((stop) => (
                        <Marker
                            key={stop.id} 
                            coordinate={{
                                latitude: stop.latitude,
                                longitude: stop.longitude,
                            }}
                            title={stop.name}
                            pinColor='blue'
                            onPress={() => handleMarkerPress(stop)}
                        />
                    ))}
                    {selectedStop && (
                        <Polyline
                            coordinates={[
                                {
                                    latitude: location.coords.latitude,
                                    longitude: location.coords.longitude,
                                },
                                {
                                    latitude: selectedStop.latitude,
                                    longitude: selectedStop.longitude,
                                },
                            ]}
                            strokeWidth={2}
                            strokeColor='red'
                        />
                    )}
                </MapView>
            )}
        </View>
    );
}
 
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
        alignItems: 'center',
        justifyContent: 'center',
    },
    map: {
        width: '100%',
        height: '80%',
    },
    head: {
        fontSize: 24,
        color: '#62dafb',
    },
    text: {
        fontSize: 16,
        margin: 10,
    },
    distanceText: {
        fontSize: 18,
        color: 'green',
        marginBottom: 10,
    },
});