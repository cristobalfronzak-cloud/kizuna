export type ReportStatus = 'Pendiente' | 'En revisión' | 'Resuelto' | 'Sin conexión';
export type ReportPriority = 'Baja' | 'Media' | 'Alta';
export type ReportCategory =
  | 'Bache'
  | 'Luminaria'
  | 'Microbasural'
  | 'Señalética'
  | 'Fuga de agua';

export interface GeoLocation {
  latitude: number;
  longitude: number;
}

export interface Report {
  id: string;
  title: string;
  category: ReportCategory;
  description: string;
  status: ReportStatus;
  priority: ReportPriority;
  location: GeoLocation;
  address: string;
  weatherInfo: string;
  photoUri: string;
  createdAt: string;
  isOfflinePending?: boolean;
}