export interface Address {
  street: string[];
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface Package {
  weight: number;
  weightUnit: 'LBS' | 'KGS';
  dimensions?: {
    length: number;
    width: number;
    height: number;
    unit: 'IN' | 'CM';
  };
}

export interface RateRequest {
  origin: Address;
  destination: Address;
  packages: Package[];
  serviceLevel?: string;
}

export interface RateQuote {
  serviceLevel: string;
  serviceName: string;
  totalCharges: number;
  currency: string;
  estimatedDelivery?: string;
  carrier: string;
}

export interface RateResponse {
  quotes: RateQuote[];
  requestId?: string;
}
