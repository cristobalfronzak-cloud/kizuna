interface RequestOptions extends RequestInit {
  timeoutMs?: number;
  retries?: number;
}

class HttpStatusError extends Error {
  constructor(public readonly status: number) {
    super(status >= 500 ? `Error del servidor (${status})` : `Error del cliente (${status})`);
    this.name = 'HttpStatusError';
  }
}

export class HttpClient {
  private static instance: HttpClient;

  private constructor() {}

  public static getInstance(): HttpClient {
    if (!HttpClient.instance) {
      HttpClient.instance = new HttpClient();
    }
    return HttpClient.instance;
  }

  public async request<T>(url: string, options: RequestOptions = {}): Promise<T> {
    const { timeoutMs = 8000, retries = 2, headers, signal, ...rest } = options;

    for (let attempt = 0; attempt <= retries; attempt++) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
      const abortFromCaller = () => controller.abort();

      if (signal) {
        if (signal.aborted) controller.abort();
        else signal.addEventListener('abort', abortFromCaller, { once: true });
      }

      const startTime = Date.now();
      try {
        const response = await fetch(url, {
          ...rest,
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/json',
            'X-App-Client': 'GeoReporte-Mobile/1.0',
            ...headers,
          },
        });

        const latency = Date.now() - startTime;
        console.log(`[HTTP] ${rest.method || 'GET'} ${url} -> ${response.status} (${latency}ms)`);

        if (!response.ok) {
          throw new HttpStatusError(response.status);
        }

        if (response.status === 204) return {} as T;
        return (await response.json()) as T;
      } catch (error: any) {
        if (signal) signal.removeEventListener('abort', abortFromCaller);
        if (error.name === 'AbortError' && signal?.aborted) {
          throw error;
        }
        if (error instanceof HttpStatusError && error.status < 500) {
          throw error;
        }
        if (attempt === retries) {
          if (error instanceof HttpStatusError) throw error;
          if (error.name === 'AbortError') throw new Error('Tiempo de espera agotado');
          throw new Error(error.message || 'Fallo de conectividad');
        }
        await new Promise((res) => setTimeout(res, 500 * (attempt + 1)));
      } finally {
        clearTimeout(timeoutId);
        if (signal) signal.removeEventListener('abort', abortFromCaller);
      }
    }
    throw new Error('Error inesperado en HttpClient');
  }
}
