import { useCallback, useEffect, useRef, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { StorageService } from '../core/storage.service';
import { Report, ReportStatus } from '../models/report.model';
import { ReportsApiService } from '../services/reports-api.service';
import { OfflineSyncService } from '../services/offline-sync.service';

const PAGE_LIMIT = 5;

export function useReportsViewModel() {
  const [reports, setReports] = useState<Report[]>([]);
  const [filteredReports, setFilteredReports] = useState<Report[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const apiRef = useRef(new ReportsApiService());
  const storageRef = useRef(StorageService.getInstance());
  const syncRef = useRef(new OfflineSyncService());
  const abortControllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadReports = useCallback(async (pageNum = 1, isRefresh = false) => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const requestId = ++requestIdRef.current;
    const requestedPage = isRefresh ? 1 : pageNum;

    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      if (requestedPage === 1 && !isRefresh) {
        const cached = await storageRef.current.getCachedReports();
        const pending = await storageRef.current.getOfflineQueue();
        if (cached.length > 0 || pending.length > 0) {
          setReports([...pending, ...cached].slice(0, PAGE_LIMIT));
        }
      }

      const remote = await apiRef.current.getAll(
        requestedPage,
        PAGE_LIMIT,
        controller.signal
      );

      if (requestId !== requestIdRef.current) return;
      setHasNextPage(remote.length === PAGE_LIMIT);
      setPage(requestedPage);

      if (requestedPage === 1) {
        const pending = await storageRef.current.getOfflineQueue();
        if (requestId !== requestIdRef.current) return;
        setReports([...pending, ...remote]);
        await storageRef.current.saveCachedReports(remote);
      } else {
        setReports((current) => {
          const ids = new Set(current.map((report) => report.id));
          return [...current, ...remote.filter((report) => !ids.has(report.id))];
        });
      }
    } catch (err: any) {
      if (requestId === requestIdRef.current && err.name !== 'AbortError') {
        setError('Sin conexión o error al cargar reportes. Mostrando datos guardados.');
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    loadReports(1);
    syncRef.current.startListening((count) => {
      showToast(`Se sincronizaron ${count} reporte(s) pendiente(s).`);
      loadReports(1, true);
    });
    return () => {
      syncRef.current.stopListening();
      abortControllerRef.current?.abort();
    };
  }, [loadReports]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const q = searchQuery.trim().toLowerCase();
      if (!q) {
        setFilteredReports(reports);
      } else {
        setFilteredReports(
          reports.filter(
            (r) =>
              r.title.toLowerCase().includes(q) ||
              r.category.toLowerCase().includes(q) ||
              r.address.toLowerCase().includes(q)
          )
        );
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, reports]);

  const addReport = async (newReport: Omit<Report, 'id'>) => {
    const net = await NetInfo.fetch();
    if (!net.isConnected) {
      const offlineItem: Report = {
        ...newReport,
        id: `offline-${Date.now()}`,
        status: 'Sin conexión',
        isOfflinePending: true,
      };
      await storageRef.current.enqueueOfflineReport(offlineItem);
      setReports((prev) => [offlineItem, ...prev]);
      showToast('Guardado sin conexión. Se enviará al recuperar internet.');
      return;
    }

    const created = await apiRef.current.create(newReport);
    setReports((prev) => [created, ...prev].slice(0, PAGE_LIMIT));
    setPage(1);
    showToast('Reporte creado exitosamente.');
  };

  const changeStatus = async (id: string, status: ReportStatus) => {
    try {
      const updated = await apiRef.current.updateStatus(id, status);
      setReports((prev) => prev.map((r) => (r.id === id ? updated : r)));
      showToast(`Estado actualizado a ${status}`);
    } catch {
      setError('No se pudo actualizar el reporte. Se conservó el estado local.');
    }
  };

  const deleteReport = async (id: string) => {
    try {
      await apiRef.current.remove(id);
      setReports((prev) => prev.filter((r) => r.id !== id));
      showToast('Reporte eliminado.');
    } catch {
      setError('No se pudo eliminar el reporte. Se conservó en la lista.');
    }
  };

  const nextPage = () => {
    if (!loading && !refreshing && hasNextPage) {
      loadReports(page + 1);
    }
  };

  const prevPage = () => {
    if (!loading && !refreshing && page > 1) {
      loadReports(page - 1);
    }
  };

  return {
    reports: filteredReports,
    loading,
    refreshing,
    error,
    searchQuery,
    setSearchQuery,
    toastMessage,
    page,
    hasNextPage,
    hasPrevPage: page > 1,
    loadReports,
    nextPage,
    prevPage,
    addReport,
    changeStatus,
    deleteReport,
  };
}
