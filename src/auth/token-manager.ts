import { HttpClient } from '../http/client';
import { ErrorCode, CarrierServiceError } from '../types/errors';

export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

export interface TokenCache {
  token: string;
  expiresAt: number;
}

export class TokenManager {
  private cache: TokenCache | null = null;
  private refreshPromise: Promise<string> | null = null;
  private static readonly TOKEN_EXPIRY_BUFFER_MS = 60000;

  constructor(
    private httpClient: HttpClient,
    private tokenUrl: string,
    private clientId: string,
    private clientSecret: string
  ) {}

  async getToken(): Promise<string> {
    if (this.isTokenValid()) {
      return this.cache!.token;
    }

    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = this.acquireToken();
    try {
      const token = await this.refreshPromise;
      return token;
    } finally {
      this.refreshPromise = null;
    }
  }

  private async acquireToken(): Promise<string> {
    const auth = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64');

    try {
      const resp = await this.httpClient.post<TokenResponse>(
        this.tokenUrl,
        new URLSearchParams({ grant_type: 'client_credentials' }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Authorization': `Basic ${auth}`
          }
        }
      );

      this.validateTokenResponse(resp);
      const expiresAt = Date.now() + (resp.expires_in * 1000) - TokenManager.TOKEN_EXPIRY_BUFFER_MS;
      this.cache = {
        token: resp.access_token,
        expiresAt
      };

      return resp.access_token;
    } catch (error) {
      if (error instanceof CarrierServiceError) {
        throw error;
      }
      throw new CarrierServiceError(
        ErrorCode.AUTHENTICATION_ERROR,
        'Failed to acquire authentication token',
        undefined,
        error
      );
    }
  }

  private isTokenValid(): boolean {
    if (!this.cache) {
      return false;
    }
    return Date.now() < this.cache.expiresAt;
  }

  clearCache(): void {
    this.cache = null;
    this.refreshPromise = null;
  }

  private validateTokenResponse(response: TokenResponse): void {
    if (!response || typeof response !== 'object') {
      throw new CarrierServiceError(
        ErrorCode.MALFORMED_RESPONSE,
        'Token response is missing or invalid'
      );
    }

    if (!response.access_token || typeof response.access_token !== 'string') {
      throw new CarrierServiceError(
        ErrorCode.MALFORMED_RESPONSE,
        'Token response missing access token',
        undefined,
        response
      );
    }

    if (!response.expires_in || response.expires_in <= 0) {
      throw new CarrierServiceError(
        ErrorCode.MALFORMED_RESPONSE,
        'Token response missing a valid expires_in value',
        undefined,
        response
      );
    }
  }
}
