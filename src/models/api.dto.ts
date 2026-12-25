export interface ReportDTO {
  id?: string;
  titulo: string;
  categoria: string;
  descripcion: string;
  estado: 'Pendiente' | 'En revisión' | 'Resuelto';
  prioridad: 'Baja' | 'Media' | 'Alta';
  latitud: number;
  longitud: number;
  direccion: string;
  clima: string;
  foto_uri: string;
  fecha_creacion: string;
}

export interface NominatimDTO {
  display_name?: string;
  address?: {
    road?: string;
    suburb?: string;
    city?: string;
    town?: string;
    municipality?: string;
  };
}

export interface OpenMeteoDTO {
  current_weather?: {
    temperature: number;
    weathercode: number;
  };
}