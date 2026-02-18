import { RateRequest, RateResponse } from '../types/domain';
import { CarrierServiceError, ErrorCode } from '../types/errors';

export interface Carrier {
  name: string;
  getRateQuotes(request: RateRequest): Promise<RateResponse>;
}

export abstract class BaseCarrier implements Carrier {
  abstract name: string;

  abstract getRateQuotes(request: RateRequest): Promise<RateResponse>;

  protected validateRequest(request: RateRequest): void {
    if (!request.origin || !request.destination) {
      throw new CarrierServiceError(
        ErrorCode.VALIDATION_ERROR,
        'Origin and destination addresses are required'
      );
    }
    if (!request.packages || request.packages.length === 0) {
      throw new CarrierServiceError(
        ErrorCode.VALIDATION_ERROR,
        'At least one package is required'
      );
    }
  }
}
