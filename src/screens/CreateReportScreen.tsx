import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ReportCategory, ReportPriority } from '../models/report.model';
import { EnrichmentApiService } from '../services/enrichment-api.service';
import { NativePeripheralsFacade } from '../services/native-peripherals.facade';

const peripherals = new NativePeripheralsFacade();
const enrichment = new EnrichmentApiService();

export const CreateReportScreen = ({ route, navigation }: any) => {
  const { onCreated } = route.params;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ReportCategory>('Bache');
  const [priority, setPriority] = useState<ReportPriority>('Media');
  const [photoUri, setPhotoUri] = useState('');
  const [address, setAddress] = useState('');
  const [weatherInfo, setWeatherInfo] = useState('Sin datos');
  const [coords, setCoords] = useState({ latitude: -33.4489, longitude: -70.6693 });

  const [busyGps, setBusyGps] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleTakePhoto = async () => {
    const res = await peripherals.takeAndCompressPhoto();
    if (res.error) Alert.alert('Cámara', res.error);
    if (res.uri) setPhotoUri(res.uri);
  };

  const handleCaptureLocation = async () => {
    setBusyGps(true);
    const res = await peripherals.getCurrentLocation();
    if (res.error) {
      Alert.alert('GPS', res.error);
      setBusyGps(false);
      return;
    }
    if (res.location) {
      setCoords(res.location);
      const info = await enrichment.enrichLocation(res.location);
      setAddress(info.address);
      setWeatherInfo(info.weather);
    }
    setBusyGps(false);
  };

  const handleSubmit = async () => {
    if (!title.trim() || !address.trim()) {
      Alert.alert('Campos requeridos', 'Ingresa un título y captura o escribe una dirección.');
      return;
    }
    if (submitting) return;

    setSubmitting(true);
    try {
      await onCreated({
        title: title.trim(),
        category,
        description: description.trim(),
        status: 'Pendiente',
        priority,
        location: coords,
        address: address.trim(),
        weatherInfo,
        photoUri,
        createdAt: new Date().toISOString(),
      });
      navigation.goBack();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'No se pudo guardar el reporte.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.label}>Título de la incidencia *</Text>
      <TextInput
        style={styles.input}
        placeholder="Ej: Bache profundo en esquina"
        value={title}
        onChangeText={setTitle}
      />

      <Text style={styles.label}>Descripción</Text>
      <TextInput
        style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
        placeholder="Detalles adicionales..."
        multiline
        value={description}
        onChangeText={setDescription}
      />

      <View style={styles.row}>
        <TouchableOpacity style={styles.secondaryBtn} onPress={handleTakePhoto}>
          <Ionicons name="camera-outline" size={20} color="#1D4ED8" />
          <Text style={styles.secondaryBtnText}>Tomar Foto</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.secondaryBtn} onPress={handleCaptureLocation} disabled={busyGps}>
          {busyGps ? (
            <ActivityIndicator size="small" color="#1D4ED8" />
          ) : (
            <Ionicons name="locate-outline" size={20} color="#1D4ED8" />
          )}
          <Text style={styles.secondaryBtnText}>Obtener GPS</Text>
        </TouchableOpacity>
      </View>

      {photoUri ? <Image source={{ uri: photoUri }} style={styles.preview} /> : null}

      <Text style={styles.label}>Dirección (auto-completada con OpenStreetMap) *</Text>
      <TextInput
        style={styles.input}
        placeholder="Calle y comuna"
        value={address}
        onChangeText={setAddress}
      />
      <Text style={styles.helper}>Clima capturado: {weatherInfo}</Text>

      <TouchableOpacity
        style={[styles.submitBtn, submitting && { opacity: 0.6 }]}
        onPress={handleSubmit}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.submitBtnText}>Registrar Incidencia</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: '#F9FAFB', flexGrow: 1 },
  label: { fontSize: 14, fontWeight: '600', color: '#374151', marginTop: 12, marginBottom: 6 },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    minHeight: 48,
  },
  row: { flexDirection: 'row', gap: 12, marginTop: 16 },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
    minHeight: 48,
    gap: 8,
  },
  secondaryBtnText: { color: '#1D4ED8', fontWeight: '600', fontSize: 14 },
  preview: { width: '100%', height: 180, borderRadius: 12, marginTop: 12 },
  helper: { fontSize: 13, color: '#6B7280', marginTop: 6 },
  submitBtn: {
    backgroundColor: '#2563EB',
    minHeight: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
  },
  submitBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});