import { BaseCarrier } from '../base';
import { RateRequest, RateResponse } from '../../types/domain';
import { rateRequestSchema } from '../../validation/schemas';
import { ErrorCode, CarrierServiceError } from '../../types/errors';
import { TokenManager } from '../../auth/token-manager';
import { AxiosHttpClient, HttpClient } from '../../http/client';
import { UPSMapper } from './mapper';
import { UPSRateResponse } from './types';
import { upsRateResponseSchema } from './schemas';

export interface UPSConfig {
  clientId: string;
  clientSecret: string;
  baseUrl: string;
  tokenUrl: string;
  rateUrl: string;
  useSandbox?: boolean;
  requestTimeoutMs?: number;
}

export class UPSCarrier extends BaseCarrier {
  name = 'UPS';
  private tokenManager: TokenManager;
  private httpClient: HttpClient;

  constructor(
    private config: UPSConfig,
    dependencies?: {
      httpClient?: HttpClient;
      tokenManager?: TokenManager;
    }
  ) {
    super();
    this.httpClient = dependencies?.httpClient ?? new AxiosHttpClient(
      config.baseUrl,
      config.requestTimeoutMs
    );
    this.tokenManager = dependencies?.tokenManager ?? new TokenManager(
      this.httpClient,
      config.tokenUrl,
      config.clientId,
      config.clientSecret
    );
  }

  async getRateQuotes(request: RateRequest): Promise<RateResponse> {
    this.validateRequest(request);

    const validated = rateRequestSchema.safeParse(request);
    if (!validated.success) {
      throw new CarrierServiceError(
        ErrorCode.VALIDATION_ERROR,
        'Invalid rate request',
        undefined,
        validated.error.errors
      );
    }

    try {
      const token = await this.tokenManager.getToken();
      this.httpClient.setAuthToken(token);

      const upsReq = UPSMapper.toUPSRateRequest(validated.data);
      const upsResp = await this.httpClient.post<UPSRateResponse>(
        this.config.rateUrl,
        upsReq
      );

      const validatedResponse = upsRateResponseSchema.safeParse(upsResp);
      if (!validatedResponse.success) {
        throw new CarrierServiceError(
          ErrorCode.MALFORMED_RESPONSE,
          'UPS rate response payload is malformed',
          undefined,
          validatedResponse.error.errors
        );
      }

      return UPSMapper.fromUPSRateResponse(validatedResponse.data);
    } catch (error) {
      if (error instanceof CarrierServiceError) {
        throw error;
      }
      throw new CarrierServiceError(
        ErrorCode.CARRIER_ERROR,
        'Failed to get rate quotes from UPS',
        undefined,
        error
      );
    }
  }
}
