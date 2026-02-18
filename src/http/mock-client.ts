import { HttpClient } from './client';
import { AxiosRequestConfig } from 'axios';
import { CarrierServiceError, ErrorCode } from '../types/errors';

export type MockResponse<T> = {
  data: T;
  status?: number;
  delay?: number;
  shouldThrow?: boolean;
  errorCode?: ErrorCode;
};

export class MockHttpClient implements HttpClient {
  private responses: Map<string, MockResponse<unknown>> = new Map();
  private requestLog: Array<{ method: string; url: string; data?: unknown; config?: AxiosRequestConfig }> = [];
  private authToken: string | null = null;

  mockGet<T>(url: string, response: MockResponse<T>): void {
    this.responses.set(`GET:${url}`, response);
  }

  mockPost<T>(url: string, response: MockResponse<T>): void {
    this.responses.set(`POST:${url}`, response);
  }

  async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    this.requestLog.push({ method: 'GET', url, config });
    const key = `GET:${url}`;
    const mock = this.responses.get(key);

    if (!mock) {
      throw new Error(`No mock response configured for GET ${url}`);
    }

    if (mock.shouldThrow) {
      throw new CarrierServiceError(
        mock.errorCode || ErrorCode.UNKNOWN_ERROR,
        'Mock error',
        mock.status
      );
    }

    if (mock.delay) {
      await new Promise(resolve => setTimeout(resolve, mock.delay));
    }

    return mock.data as T;
  }

  async post<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
    this.requestLog.push({ method: 'POST', url, data, config });
    const key = `POST:${url}`;
    const mock = this.responses.get(key);

    if (!mock) {
      throw new Error(`No mock response configured for POST ${url}`);
    }

    if (mock.shouldThrow) {
      throw new CarrierServiceError(
        mock.errorCode || ErrorCode.UNKNOWN_ERROR,
        'Mock error',
        mock.status
      );
    }

    if (mock.delay) {
      await new Promise(resolve => setTimeout(resolve, mock.delay));
    }

    return mock.data as T;
  }

  setAuthToken(token: string): void {
    this.authToken = token;
  }

  getAuthToken(): string | null {
    return this.authToken;
  }

  getRequestLog(): typeof this.requestLog {
    return [...this.requestLog];
  }

  clear(): void {
    this.responses.clear();
    this.requestLog = [];
    this.authToken = null;
  }
}
