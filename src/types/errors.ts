export enum ErrorCode {
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  AUTHENTICATION_ERROR = 'AUTHENTICATION_ERROR',
  NETWORK_ERROR = 'NETWORK_ERROR',
  TIMEOUT_ERROR = 'TIMEOUT_ERROR',
  RATE_LIMIT_ERROR = 'RATE_LIMIT_ERROR',
  MALFORMED_RESPONSE = 'MALFORMED_RESPONSE',
  CARRIER_ERROR = 'CARRIER_ERROR',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR'
}

export class CarrierServiceError extends Error {
  constructor(
    public code: ErrorCode,
    message: string,
    public statusCode?: number,
    public details?: unknown
  ) {
    super(message);
    this.name = 'CarrierServiceError';
    Object.setPrototypeOf(this, CarrierServiceError.prototype);
  }

  toJSON() {
    return {
      code: this.code,
      message: this.message,
      statusCode: this.statusCode,
      details: this.details
    };
  }
}
