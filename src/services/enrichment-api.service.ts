import { EnrichmentAdapter } from '../adapters/report.adapter';
import { HttpClient } from '../core/http.client';
import { NominatimDTO, OpenMeteoDTO } from '../models/api.dto';
import { GeoLocation } from '../models/report.model';

export class EnrichmentApiService {
  private http = HttpClient.getInstance();

  async enrichLocation(loc: GeoLocation, signal?: AbortSignal): Promise<{ address: string; weather: string }> {
    const nominatimUrl = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${loc.latitude}&lon=${loc.longitude}`;
    const meteoUrl = `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current_weather=true`;

    const [addrRes, weatherRes] = await Promise.allSettled([
      this.http.request<NominatimDTO>(nominatimUrl, {
        headers: { 'User-Agent': 'GeoReporteApp/1.0' },
        signal,
        retries: 1,
      }),
      this.http.request<OpenMeteoDTO>(meteoUrl, { signal, retries: 1 }),
    ]);

    const address =
      addrRes.status === 'fulfilled'
        ? EnrichmentAdapter.formatAddress(addrRes.value)
        : `${loc.latitude.toFixed(4)}, ${loc.longitude.toFixed(4)}`;

    const weather =
      weatherRes.status === 'fulfilled'
        ? EnrichmentAdapter.formatWeather(weatherRes.value)
        : 'Sin datos';

    return { address, weather };
  }
}