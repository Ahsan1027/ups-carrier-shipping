import { Address, Package, RateRequest } from '../../types/domain';
import { UPSAddress, UPSPackage, UPSRateRequest, UPSRateResponse } from './types';
import { RateQuote, RateResponse } from '../../types/domain';
import { ErrorCode, CarrierServiceError } from '../../types/errors';

export class UPSMapper {
  static toUPSAddress(address: Address): UPSAddress {
    return {
      AddressLine: address.street,
      City: address.city,
      StateProvinceCode: address.state,
      PostalCode: address.postalCode,
      CountryCode: address.country
    };
  }

  static toUPSPackage(pkg: Package): UPSPackage {
    const upsPackage: UPSPackage = {
      Weight: {
        UnitOfMeasurement: {
          Code: pkg.weightUnit
        },
        Weight: pkg.weight.toString()
      }
    };

    if (pkg.dimensions) {
      upsPackage.Dimensions = {
        UnitOfMeasurement: {
          Code: pkg.dimensions.unit
        },
        Length: pkg.dimensions.length.toString(),
        Width: pkg.dimensions.width.toString(),
        Height: pkg.dimensions.height.toString()
      };
    }

    return upsPackage;
  }

  static toUPSRateRequest(request: RateRequest): UPSRateRequest {
    const req: UPSRateRequest = {
      RateRequest: {
        Request: {
          RequestOption: 'Rate',
          TransactionReference: {
            CustomerContext: `RateRequest_${Date.now()}`
          }
        },
        Shipment: {
          Shipper: {
            Address: this.toUPSAddress(request.origin)
          },
          ShipTo: {
            Address: this.toUPSAddress(request.destination)
          },
          Package: request.packages.map(pkg => this.toUPSPackage(pkg))
        }
      }
    };

    if (request.serviceLevel) {
      req.RateRequest.Shipment.Service = {
        Code: request.serviceLevel,
        Description: this.getServiceDescription(request.serviceLevel)
      };
    }

    return req;
  }

  static fromUPSRateResponse(upsResp: UPSRateResponse): RateResponse {
    const resp = upsResp.RateResponse;

    if (resp.Response.ResponseStatus.Code !== '1') {
      throw new CarrierServiceError(
        ErrorCode.CARRIER_ERROR,
        `UPS API error: ${resp.Response.ResponseStatus.Description}`,
        undefined,
        resp.Response
      );
    }

    if (!resp.RatedShipment || resp.RatedShipment.length === 0) {
      return { quotes: [] };
    }

    const quotes: RateQuote[] = resp.RatedShipment.map(shipment => {
      const amount = Number.parseFloat(shipment.TotalCharges.MonetaryValue);
      if (Number.isNaN(amount)) {
        throw new CarrierServiceError(
          ErrorCode.MALFORMED_RESPONSE,
          `UPS returned a non-numeric charge value for service ${shipment.Service.Code}`,
          undefined,
          shipment
        );
      }

      return {
        serviceLevel: shipment.Service.Code,
        serviceName: shipment.Service.Description,
        totalCharges: amount,
        currency: shipment.TotalCharges.CurrencyCode,
        estimatedDelivery: shipment.GuaranteedDelivery?.Date,
        carrier: 'UPS'
      };
    });

    return {
      quotes,
      requestId: resp.Response.TransactionReference?.CustomerContext
    };
  }

  private static getServiceDescription(code: string): string {
    const serviceMap: Record<string, string> = {
      '01': 'UPS Next Day Air',
      '02': 'UPS Second Day Air',
      '03': 'UPS Ground',
      '12': 'UPS Three Day Select',
      '13': 'UPS Next Day Air Saver',
      '14': 'UPS Next Day Air Early AM',
      '59': 'UPS Second Day Air AM',
      '65': 'UPS Saver'
    };
    return serviceMap[code] || `UPS Service ${code}`;
  }
}
