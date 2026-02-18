import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import { ErrorCode, CarrierServiceError } from '../types/errors';

export interface HttpClient {
  get<T>(url: string, config?: AxiosRequestConfig): Promise<T>;
  post<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T>;
  setAuthToken(token: string): void;
}

export class AxiosHttpClient implements HttpClient {
  private client: AxiosInstance;

  constructor(baseURL?: string, timeout = 30000) {
    this.client = axios.create({
      baseURL,
      timeout,
      headers: {
        'Content-Type': 'application/json'
      }
    });
  }

  async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    try {
      const res: AxiosResponse<T> = await this.client.get(url, config);
      return res.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async post<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
    try {
      const res: AxiosResponse<T> = await this.client.post(url, data, config);
      return res.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  setAuthToken(token: string): void {
    this.client.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  }

  private handleError(error: unknown): CarrierServiceError {
    if (axios.isAxiosError(error)) {
      if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
        return new CarrierServiceError(
          ErrorCode.TIMEOUT_ERROR,
          'Request timeout',
          undefined,
          error.message
        );
      }

      if (error.response) {
        const status = error.response.status;
        if (status === 401 || status === 403) {
          return new CarrierServiceError(
            ErrorCode.AUTHENTICATION_ERROR,
            'Authentication failed',
            status,
            error.response.data
          );
        }
        if (status === 429) {
          return new CarrierServiceError(
            ErrorCode.RATE_LIMIT_ERROR,
            'Rate limit exceeded',
            status,
            error.response.data
          );
        }
        if (status >= 400 && status < 500) {
          return new CarrierServiceError(
            ErrorCode.CARRIER_ERROR,
            `Carrier API error: ${error.response.statusText}`,
            status,
            error.response.data
          );
        }
        if (status >= 500) {
          return new CarrierServiceError(
            ErrorCode.CARRIER_ERROR,
            'Carrier API server error',
            status,
            error.response.data
          );
        }
      }

      if (error.request) {
        return new CarrierServiceError(
          ErrorCode.NETWORK_ERROR,
          'Network error - no response received',
          undefined,
          error.message
        );
      }
    }

    if (error instanceof CarrierServiceError) {
      return error;
    }

    return new CarrierServiceError(
      ErrorCode.UNKNOWN_ERROR,
      'Unknown error occurred',
      undefined,
      error instanceof Error ? error.message : String(error)
    );
  }
}
