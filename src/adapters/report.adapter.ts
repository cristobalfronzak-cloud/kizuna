import { NominatimDTO, OpenMeteoDTO, ReportDTO } from '../models/api.dto';
import { Report, ReportCategory } from '../models/report.model';

export class ReportAdapter {
  static fromDTO(dto: ReportDTO): Report {
    return {
      id: dto.id ?? `temp-${Date.now()}`,
      title: dto.titulo,
      category: (dto.categoria as ReportCategory) || 'Bache',
      description: dto.descripcion,
      status: dto.estado || 'Pendiente',
      priority: dto.prioridad || 'Media',
      location: {
        latitude: Number(dto.latitud),
        longitude: Number(dto.longitud),
      },
      address: dto.direccion || 'Dirección no disponible',
      weatherInfo: dto.clima || 'Sin datos',
      photoUri: dto.foto_uri,
      createdAt: dto.fecha_creacion || new Date().toISOString(),
      isOfflinePending: false,
    };
  }

  static toDTO(report: Omit<Report, 'id'>): ReportDTO {
    return {
      titulo: report.title,
      categoria: report.category,
      descripcion: report.description,
      estado: report.status === 'Sin conexión' ? 'Pendiente' : report.status,
      prioridad: report.priority,
      latitud: report.location.latitude,
      longitud: report.location.longitude,
      direccion: report.address,
      clima: report.weatherInfo,
      foto_uri: report.photoUri,
      fecha_creacion: report.createdAt,
    };
  }
}

export class EnrichmentAdapter {
  static formatAddress(dto: NominatimDTO): string {
    if (!dto.address) return dto.display_name ?? 'Ubicación aproximada';
    const road = dto.address.road ?? '';
    const commune =
      dto.address.municipality ?? dto.address.city ?? dto.address.town ?? dto.address.suburb ?? '';
    return [road, commune].filter(Boolean).join(', ') || 'Dirección sin especificar';
  }

  static formatWeather(dto: OpenMeteoDTO): string {
    const w = dto.current_weather;
    if (!w) return 'Clima no disponible';
    return `${w.temperature}°C`;
  }
}