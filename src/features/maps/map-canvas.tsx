import { useEffect, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { InitialMapPoint, isMapPoint, type MapCanvasProps } from './map-model';

export const MapSupportsPointSelection = true;
export function MapCanvas({ point, onSelect, onStatus }: MapCanvasProps) {
  const map = useRef<MapView>(null);
  const watchdog = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const requiresDevelopmentBuild = Platform.OS === 'ios' && Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
  useEffect(() => {
    if (requiresDevelopmentBuild) { onStatus('error'); return; }
    watchdog.current = setTimeout(() => onStatus('error'), 25000);
    return () => clearTimeout(watchdog.current);
  }, [onStatus, requiresDevelopmentBuild]);
  useEffect(() => {
    if (point) map.current?.animateToRegion({ ...point, latitudeDelta: 0.008, longitudeDelta: 0.008 }, 300);
  }, [point]);
  if (requiresDevelopmentBuild) return <View style={StyleSheet.absoluteFill} />;
  return <MapView ref={map} provider={PROVIDER_GOOGLE} style={StyleSheet.absoluteFill}
    initialRegion={{ ...InitialMapPoint, latitudeDelta: 0.06, longitudeDelta: 0.06 }}
    onMapReady={() => {
      clearTimeout(watchdog.current); onStatus('ready');
      if (point) map.current?.animateToRegion({ ...point, latitudeDelta: 0.008, longitudeDelta: 0.008 }, 300);
    }} showsUserLocation={false}
    onPress={event => { if (isMapPoint(event.nativeEvent.coordinate)) onSelect(event.nativeEvent.coordinate); }}>
    {point && <Marker coordinate={point} title="Vị trí trên bản đồ" />}
  </MapView>;
}
