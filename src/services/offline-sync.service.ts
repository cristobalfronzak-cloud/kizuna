import NetInfo from '@react-native-community/netinfo';
import { StorageService } from '../core/storage.service';
import { ReportsApiService } from './reports-api.service';

let syncInProgress = false;

export class OfflineSyncService {
  private storage = StorageService.getInstance();
  private api = new ReportsApiService();
  private unsubscribeNet?: () => void;

  startListening(onSynced: (count: number) => void): void {
    this.unsubscribeNet = NetInfo.addEventListener(async (state) => {
      if (state.isConnected && state.isInternetReachable) {
        try {
          const synced = await this.syncPendingReports();
          if (synced > 0) onSynced(synced);
        } catch {
          // Keep queued reports for a later synchronization attempt.
        }
      }
    });
  }

  stopListening(): void {
    this.unsubscribeNet?.();
  }

  async syncPendingReports(): Promise<number> {
    if (syncInProgress) return 0;
    syncInProgress = true;

    try {
      const queue = await this.storage.getOfflineQueue();
      if (queue.length === 0) return 0;

      let syncedCount = 0;
      for (const report of queue) {
        try {
          const { id, isOfflinePending, ...payload } = report;
          await this.api.create({ ...payload, status: 'Pendiente' });
          await this.storage.removeOfflineReport(id);
          syncedCount++;
        } catch {
          break;
        }
      }
      return syncedCount;
    } finally {
      syncInProgress = false;
    }
  }
}
