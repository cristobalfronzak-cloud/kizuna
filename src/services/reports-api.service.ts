import { ReportAdapter } from '../adapters/report.adapter';
import { HttpClient } from '../core/http.client';
import { ReportDTO } from '../models/api.dto';
import { Report, ReportStatus } from '../models/report.model';

const BASE_URL = 'https://6b2c8b678ba0cd654a3f2938.mockapi.io/reports/reports';

export class ReportsApiService {
  private http = HttpClient.getInstance();

  async getAll(page = 1, limit = 10, signal?: AbortSignal): Promise<Report[]> {
    const dtos = await this.http.request<ReportDTO[]>(
      `${BASE_URL}?page=${page}&limit=${limit}`,
      { signal }
    );
    return dtos.map(ReportAdapter.fromDTO);
  }

  async create(report: Omit<Report, 'id'>): Promise<Report> {
    const dto = await this.http.request<ReportDTO>(BASE_URL, {
      method: 'POST',
      body: JSON.stringify(ReportAdapter.toDTO(report)),
    });
    return ReportAdapter.fromDTO(dto);
  }

  async updateStatus(id: string, status: ReportStatus): Promise<Report> {
    const dto = await this.http.request<ReportDTO>(`${BASE_URL}/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ estado: status }),
    });
    return ReportAdapter.fromDTO(dto);
  }

  async remove(id: string): Promise<void> {
    await this.http.request<void>(`${BASE_URL}/${id}`, {
      method: 'DELETE',
    });
  }
}