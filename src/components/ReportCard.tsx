import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Report, ReportStatus } from '../models/report.model';

interface Props {
  report: Report;
  onAdvanceStatus: (report: Report) => void;
  onDelete: (id: string) => void;
}

const STATUS_COLORS: Record<ReportStatus, { bg: string; text: string }> = {
  Pendiente: { bg: '#FEF3C7', text: '#92400E' },
  'En revisión': { bg: '#DBEAFE', text: '#1E40AF' },
  Resuelto: { bg: '#D1FAE5', text: '#065F46' },
  'Sin conexión': { bg: '#F3F4F6', text: '#374151' },
};

export const ReportCard: React.FC<Props> = ({ report, onAdvanceStatus, onDelete }) => {
  const colors = STATUS_COLORS[report.status] ?? STATUS_COLORS.Pendiente;

  return (
    <View style={styles.card}>
      <Image
        source={{ uri: report.photoUri || 'https://via.placeholder.com/150?text=Sin+Foto' }}
        style={styles.thumb}
      />
      <View style={styles.content}>
        <View style={styles.headerRow}>
          <Text style={styles.title} numberOfLines={1}>
            {report.title}
          </Text>
          <View style={[styles.badge, { backgroundColor: colors.bg }]}>
            <Text style={[styles.badgeText, { color: colors.text }]}>
              {report.status || 'Pendiente'}
            </Text>
          </View>
        </View>

        <Text style={styles.meta} numberOfLines={1}>
          <Ionicons name="location-outline" size={13} color="#4B5563" /> {report.address}
        </Text>
        <Text style={styles.meta}>
          <Ionicons name="partly-sunny-outline" size={13} color="#4B5563" /> {report.weatherInfo} •{' '}
          {report.category}
        </Text>

        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => onAdvanceStatus(report)}
            disabled={report.isOfflinePending}
          >
            <Ionicons name="sync-outline" size={18} color="#2563EB" />
            <Text style={styles.actionText}>Estado</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.deleteBtn} onPress={() => onDelete(report.id)}>
            <Ionicons name="trash-outline" size={18} color="#DC2626" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  thumb: { width: 84, height: 84, borderRadius: 10, backgroundColor: '#E5E7EB' },
  content: { flex: 1, marginLeft: 12, justifyContent: 'space-between' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 16, fontWeight: '700', color: '#111827', flex: 1, marginRight: 8 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  meta: { fontSize: 13, color: '#4B5563', marginTop: 2 },
  actionsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 8 },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 96,
    paddingHorizontal: 10,
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    gap: 4,
  },
  actionText: { fontSize: 13, fontWeight: '600', color: '#2563EB' },
  deleteBtn: {
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
  },
});