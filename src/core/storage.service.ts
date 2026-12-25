import AsyncStorage from '@react-native-async-storage/async-storage';
import { Report } from '../models/report.model';

const KEYS = {
  CACHE_REPORTS: '@georeporte:cache_reports',
  OFFLINE_QUEUE: '@georeporte:offline_queue',
};

export class StorageService {
  private static instance: StorageService;

  private constructor() {}

  public static getInstance(): StorageService {
    if (!StorageService.instance) {
      StorageService.instance = new StorageService();
    }
    return StorageService.instance;
  }

  async saveCachedReports(reports: Report[]): Promise<void> {
    await AsyncStorage.setItem(KEYS.CACHE_REPORTS, JSON.stringify(reports));
  }

  async getCachedReports(): Promise<Report[]> {
    const raw = await AsyncStorage.getItem(KEYS.CACHE_REPORTS);
    return raw ? JSON.parse(raw) : [];
  }

  async getOfflineQueue(): Promise<Report[]> {
    const raw = await AsyncStorage.getItem(KEYS.OFFLINE_QUEUE);
    return raw ? JSON.parse(raw) : [];
  }

  async enqueueOfflineReport(report: Report): Promise<void> {
    const queue = await this.getOfflineQueue();
    queue.unshift(report);
    await AsyncStorage.setItem(KEYS.OFFLINE_QUEUE, JSON.stringify(queue));
  }

  async clearOfflineQueue(): Promise<void> {
    await AsyncStorage.removeItem(KEYS.OFFLINE_QUEUE);
  }

  async removeOfflineReport(id: string): Promise<void> {
    const queue = await this.getOfflineQueue();
    const remaining = queue.filter((report) => report.id !== id);
    if (remaining.length === 0) {
      await AsyncStorage.removeItem(KEYS.OFFLINE_QUEUE);
      return;
    }
    await AsyncStorage.setItem(KEYS.OFFLINE_QUEUE, JSON.stringify(remaining));
  }
}
