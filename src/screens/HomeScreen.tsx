import React from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ReportCard } from '../components/ReportCard';
import { Report } from '../models/report.model';
import { useReportsViewModel } from '../viewmodels/useReportsViewModel';

export const HomeScreen = ({ navigation }: any) => {
  const vm = useReportsViewModel();

  const handleDelete = (id: string) => {
    Alert.alert(
      'Eliminar reporte',
      '¿Estás seguro de que deseas eliminar este reporte? Esta acción no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: () => vm.deleteReport(id) },
      ]
    );
  };

  const handleAdvanceStatus = (report: Report) => {
    const nextStatus =
      report.status === 'Pendiente'
        ? 'En revisión'
        : report.status === 'En revisión'
        ? 'Resuelto'
        : 'Pendiente';
    vm.changeStatus(report.id, nextStatus);
  };

  return (
    <View style={styles.container}>
      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={20} color="#6B7280" />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar por título, categoría o calle..."
          value={vm.searchQuery}
          onChangeText={vm.setSearchQuery}
        />
      </View>

      {vm.error && (
        <TouchableOpacity style={styles.errorBanner} onPress={() => vm.loadReports(vm.page, true)}>
          <Ionicons name="cloud-offline-outline" size={18} color="#991B1B" />
          <Text style={styles.errorText}>{vm.error} Toca para reintentar.</Text>
        </TouchableOpacity>
      )}

      {vm.loading && vm.reports.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#2563EB" />
          <Text style={styles.muted}>Cargando incidencias...</Text>
        </View>
      ) : (
        <FlatList
          data={vm.reports}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 16, paddingBottom: 110 }}
          renderItem={({ item }) => (
            <ReportCard
              report={item}
              onAdvanceStatus={handleAdvanceStatus}
              onDelete={handleDelete}
            />
          )}
          refreshControl={
            <RefreshControl
              refreshing={vm.refreshing}
              onRefresh={() => vm.loadReports(vm.page, true)}
            />
          }
          ListFooterComponent={
            <View style={styles.paginationBar}>
              <TouchableOpacity
                style={[styles.pageBtn, !vm.hasPrevPage && styles.pageBtnDisabled]}
                onPress={vm.prevPage}
                disabled={!vm.hasPrevPage || vm.loading}
              >
                <Ionicons
                  name="chevron-back-outline"
                  size={18}
                  color={vm.hasPrevPage ? '#1D4ED8' : '#9CA3AF'}
                />
                <Text style={[styles.pageBtnText, !vm.hasPrevPage && styles.pageBtnTextDisabled]}>
                  5 anteriores
                </Text>
              </TouchableOpacity>

              <Text style={styles.pageIndicator}>Pág. {vm.page}</Text>

              <TouchableOpacity
                style={[styles.pageBtn, !vm.hasNextPage && styles.pageBtnDisabled]}
                onPress={vm.nextPage}
                disabled={!vm.hasNextPage || vm.loading}
              >
                <Text style={[styles.pageBtnText, !vm.hasNextPage && styles.pageBtnTextDisabled]}>
                  5 siguientes
                </Text>
                <Ionicons
                  name="chevron-forward-outline"
                  size={18}
                  color={vm.hasNextPage ? '#1D4ED8' : '#9CA3AF'}
                />
              </TouchableOpacity>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.center}>
              <Ionicons name="document-text-outline" size={48} color="#9CA3AF" />
              <Text style={styles.emptyTitle}>No hay reportes para mostrar</Text>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => navigation.navigate('CreateReport', { onCreated: vm.addReport })}
              >
                <Text style={styles.primaryBtnText}>Crear primer reporte</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('CreateReport', { onCreated: vm.addReport })}
      >
        <Ionicons name="add" size={28} color="#FFFFFF" />
      </TouchableOpacity>

      {vm.toastMessage && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{vm.toastMessage}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    margin: 16,
    marginBottom: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    minHeight: 48,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 15, color: '#111827' },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    marginHorizontal: 16,
    padding: 10,
    borderRadius: 8,
    gap: 8,
  },
  errorText: { color: '#991B1B', fontSize: 13, flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 },
  muted: { color: '#6B7280', fontSize: 14 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: '#374151' },
  primaryBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 20,
    paddingVertical: 12,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 10,
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  paginationBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingVertical: 8,
  },
  pageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 12,
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
    gap: 4,
  },
  pageBtnDisabled: {
    backgroundColor: '#F3F4F6',
  },
  pageBtnText: { color: '#1D4ED8', fontWeight: '600', fontSize: 13 },
  pageBtnTextDisabled: { color: '#9CA3AF' },
  pageIndicator: { fontSize: 14, fontWeight: '700', color: '#374151' },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
  },
  toast: {
    position: 'absolute',
    bottom: 96,
    left: 20,
    right: 20,
    backgroundColor: '#111827',
    padding: 14,
    borderRadius: 10,
  },
  toastText: { color: '#FFFFFF', textAlign: 'center', fontWeight: '600' },
});