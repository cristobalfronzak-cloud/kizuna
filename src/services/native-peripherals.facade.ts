import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import * as ImageManipulator from 'expo-image-manipulator';
import { GeoLocation } from '../models/report.model';

export class NativePeripheralsFacade {
  async takeAndCompressPhoto(): Promise<{ uri: string | null; error?: string }> {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      return { uri: null, error: 'Permiso de cámara denegado. Puedes continuar sin foto.' };
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.7,
      allowsEditing: true,
    });

    if (result.canceled || !result.assets[0]) {
      return { uri: null };
    }

    const manipulated = await ImageManipulator.manipulateAsync(
      result.assets[0].uri,
      [{ resize: { width: 1024 } }],
      { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG }
    );

    return { uri: manipulated.uri };
  }

  async getCurrentLocation(): Promise<{ location: GeoLocation | null; error?: string }> {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return {
        location: null,
        error: 'Permiso de ubicación denegado. Ingresa la dirección manualmente.',
      };
    }

    try {
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      return {
        location: {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        },
      };
    } catch {
      const last = await Location.getLastKnownPositionAsync();
      if (last) {
        return {
          location: {
            latitude: last.coords.latitude,
            longitude: last.coords.longitude,
          },
        };
      }
      return { location: null, error: 'No se pudo obtener la señal GPS.' };
    }
  }
}