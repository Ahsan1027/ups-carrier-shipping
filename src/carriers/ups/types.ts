export interface UPSAddress {
  AddressLine?: string[];
  City: string;
  StateProvinceCode: string;
  PostalCode: string;
  CountryCode: string;
}

export interface UPSPackage {
  Weight: {
    UnitOfMeasurement: {
      Code: string;
    };
    Weight: string;
  };
  Dimensions?: {
    UnitOfMeasurement: {
      Code: string;
    };
    Length: string;
    Width: string;
    Height: string;
  };
}

export interface UPSRateRequest {
  RateRequest: {
    Request: {
      RequestOption: string;
      TransactionReference?: {
        CustomerContext: string;
      };
    };
    Shipment: {
      Shipper: {
        Address: UPSAddress;
      };
      ShipTo: {
        Address: UPSAddress;
      };
      ShipFrom?: {
        Address: UPSAddress;
      };
      Package: UPSPackage[];
      Service?: {
        Code: string;
        Description?: string;
      };
    };
  };
}

export interface UPSRateResponse {
  RateResponse: {
    Response: {
      ResponseStatus: {
        Code: string;
        Description: string;
      };
      TransactionReference?: {
        CustomerContext: string;
      };
    };
    RatedShipment?: Array<{
      Service: {
        Code: string;
        Description: string;
      };
      TotalCharges: {
        CurrencyCode: string;
        MonetaryValue: string;
      };
      GuaranteedDelivery?: {
        Date: string;
      };
    }>;
  };
}
