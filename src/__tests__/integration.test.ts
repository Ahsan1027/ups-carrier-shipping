import { UPSCarrier } from '../carriers/ups/ups-carrier';
import { RateRequest, Address, Package } from '../types/domain';
import { ErrorCode } from '../types/errors';
import { MockHttpClient } from '../http/mock-client';
import { TokenManager } from '../auth/token-manager';
import { UPSRateResponse } from '../carriers/ups/types';

describe('UPS Carrier Integration Tests', () => {
  let carrier: UPSCarrier;
  let mockHttpClient: MockHttpClient;
  let tokenManager: TokenManager;

  const config = {
    clientId: 'test-client-id',
    clientSecret: 'test-client-secret',
    baseUrl: 'https://test.ups.com',
    tokenUrl: 'https://test.ups.com/oauth/token',
    rateUrl: 'https://test.ups.com/api/rate'
  };

  const originAddress: Address = {
    street: ['123 Main Street'],
    city: 'New York',
    state: 'NY',
    postalCode: '10001',
    country: 'US'
  };

  const destinationAddress: Address = {
    street: ['456 Oak Avenue'],
    city: 'Los Angeles',
    state: 'CA',
    postalCode: '90001',
    country: 'US'
  };

  const testPackage: Package = {
    weight: 10,
    weightUnit: 'LBS',
    dimensions: {
      length: 12,
      width: 10,
      height: 8,
      unit: 'IN'
    }
  };

  beforeEach(() => {
    mockHttpClient = new MockHttpClient();
    tokenManager = new TokenManager(
      mockHttpClient,
      config.tokenUrl,
      config.clientId,
      config.clientSecret
    );

    carrier = new UPSCarrier(config, {
      httpClient: mockHttpClient,
      tokenManager
    });
  });

  describe('End-to-End Rate Request Flow', () => {
    it('should successfully complete full rate request flow', async () => {
      const request: RateRequest = {
        origin: originAddress,
        destination: destinationAddress,
        packages: [testPackage]
      };

      const tokenResponse = {
        access_token: 'test-access-token-123',
        token_type: 'Bearer',
        expires_in: 3600
      };

      const upsRateResponse: UPSRateResponse = {
        RateResponse: {
          Response: {
            ResponseStatus: {
              Code: '1',
              Description: 'Success'
            },
            TransactionReference: {
              CustomerContext: 'rate-request-001'
            }
          },
          RatedShipment: [
            {
              Service: {
                Code: '03',
                Description: 'UPS Ground'
              },
              TotalCharges: {
                CurrencyCode: 'USD',
                MonetaryValue: '18.50'
              },
              GuaranteedDelivery: {
                Date: '2024-01-20'
              }
            },
            {
              Service: {
                Code: '02',
                Description: 'UPS Second Day Air'
              },
              TotalCharges: {
                CurrencyCode: 'USD',
                MonetaryValue: '32.75'
              }
            },
            {
              Service: {
                Code: '01',
                Description: 'UPS Next Day Air'
              },
              TotalCharges: {
                CurrencyCode: 'USD',
                MonetaryValue: '45.90'
              }
            }
          ]
        }
      };

      mockHttpClient.mockPost(config.tokenUrl, { data: tokenResponse });
      mockHttpClient.mockPost(config.rateUrl, { data: upsRateResponse });

      const result = await carrier.getRateQuotes(request);

      expect(result.quotes).toHaveLength(3);
      expect(result.requestId).toBe('rate-request-001');

      const groundService = result.quotes.find(q => q.serviceLevel === '03');
      expect(groundService).toBeDefined();
      expect(groundService?.totalCharges).toBe(18.50);
      expect(groundService?.estimatedDelivery).toBe('2024-01-20');

      const requests = mockHttpClient.getRequestLog();
      expect(requests).toHaveLength(2);
      expect(requests[0].url).toBe(config.tokenUrl);
      expect(requests[1].url).toBe(config.rateUrl);
      expect(mockHttpClient.getAuthToken()).toBe('test-access-token-123');
    });

    it('should reuse cached token for multiple requests', async () => {
      const request: RateRequest = {
        origin: originAddress,
        destination: destinationAddress,
        packages: [testPackage]
      };

      const tokenResponse = {
        access_token: 'cached-token',
        token_type: 'Bearer',
        expires_in: 3600
      };

      const upsRateResponse: UPSRateResponse = {
        RateResponse: {
          Response: {
            ResponseStatus: {
              Code: '1',
              Description: 'Success'
            }
          },
          RatedShipment: [
            {
              Service: {
                Code: '03',
                Description: 'UPS Ground'
              },
              TotalCharges: {
                CurrencyCode: 'USD',
                MonetaryValue: '18.50'
              }
            }
          ]
        }
      };

      mockHttpClient.mockPost(config.tokenUrl, { data: tokenResponse });
      mockHttpClient.mockPost(config.rateUrl, { data: upsRateResponse });

      await carrier.getRateQuotes(request);
      await carrier.getRateQuotes(request);
      await carrier.getRateQuotes(request);

      const requests = mockHttpClient.getRequestLog();
      const tokenRequests = requests.filter(r => r.url === config.tokenUrl);
      expect(tokenRequests).toHaveLength(1);
      expect(requests.filter(r => r.url === config.rateUrl)).toHaveLength(3);
    });

    it('should handle authentication failure and retry', async () => {
      const request: RateRequest = {
        origin: originAddress,
        destination: destinationAddress,
        packages: [testPackage]
      };

      mockHttpClient.mockPost(config.tokenUrl, {
        data: null,
        shouldThrow: true,
        errorCode: ErrorCode.AUTHENTICATION_ERROR,
        status: 401
      });

      await expect(carrier.getRateQuotes(request)).rejects.toThrow();
    });

    it('should handle rate API errors', async () => {
      const request: RateRequest = {
        origin: originAddress,
        destination: destinationAddress,
        packages: [testPackage]
      };

      const tokenResponse = {
        access_token: 'test-token',
        token_type: 'Bearer',
        expires_in: 3600
      };

      const errorResponse: UPSRateResponse = {
        RateResponse: {
          Response: {
            ResponseStatus: {
              Code: '0',
              Description: 'Invalid Ship To Address'
            }
          }
        }
      };

      mockHttpClient.mockPost(config.tokenUrl, { data: tokenResponse });
      mockHttpClient.mockPost(config.rateUrl, { data: errorResponse });

      await expect(carrier.getRateQuotes(request)).rejects.toThrow();
    });

    it('should handle network timeout', async () => {
      const request: RateRequest = {
        origin: originAddress,
        destination: destinationAddress,
        packages: [testPackage]
      };

      const tokenResponse = {
        access_token: 'test-token',
        token_type: 'Bearer',
        expires_in: 3600
      };

      mockHttpClient.mockPost(config.tokenUrl, { data: tokenResponse });
      mockHttpClient.mockPost(config.rateUrl, {
        data: null,
        delay: 35000,
        shouldThrow: true,
        errorCode: ErrorCode.TIMEOUT_ERROR
      });

      await expect(carrier.getRateQuotes(request)).rejects.toThrow();
    });

    it('should return structured malformed response error when UPS payload shape is invalid', async () => {
      const request: RateRequest = {
        origin: originAddress,
        destination: destinationAddress,
        packages: [testPackage]
      };

      const tokenResponse = {
        access_token: 'test-token',
        token_type: 'Bearer',
        expires_in: 3600
      };

      const malformedRateResponse = {
        RateResponse: {
          Response: {
            ResponseStatus: {
              Code: '1',
              Description: 'Success'
            }
          },
          RatedShipment: [
            {
              Service: {
                Code: '03',
                Description: 'UPS Ground'
              },
              TotalCharges: {
                CurrencyCode: 'USD',
                MonetaryValue: null
              }
            }
          ]
        }
      };

      mockHttpClient.mockPost(config.tokenUrl, { data: tokenResponse });
      mockHttpClient.mockPost(config.rateUrl, { data: malformedRateResponse });

      await expect(carrier.getRateQuotes(request)).rejects.toMatchObject({
        code: ErrorCode.MALFORMED_RESPONSE
      });
    });

    it('should handle rate limiting', async () => {
      const request: RateRequest = {
        origin: originAddress,
        destination: destinationAddress,
        packages: [testPackage]
      };

      const tokenResponse = {
        access_token: 'test-token',
        token_type: 'Bearer',
        expires_in: 3600
      };

      mockHttpClient.mockPost(config.tokenUrl, { data: tokenResponse });
      mockHttpClient.mockPost(config.rateUrl, {
        data: null,
        shouldThrow: true,
        errorCode: ErrorCode.RATE_LIMIT_ERROR,
        status: 429
      });

      await expect(carrier.getRateQuotes(request)).rejects.toThrow();
    });

    it('should validate request payload structure', async () => {
      const request: RateRequest = {
        origin: originAddress,
        destination: destinationAddress,
        packages: [testPackage]
      };

      const tokenResponse = {
        access_token: 'test-token',
        token_type: 'Bearer',
        expires_in: 3600
      };

      const upsRateResponse: UPSRateResponse = {
        RateResponse: {
          Response: {
            ResponseStatus: {
              Code: '1',
              Description: 'Success'
            }
          },
          RatedShipment: [
            {
              Service: {
                Code: '03',
                Description: 'UPS Ground'
              },
              TotalCharges: {
                CurrencyCode: 'USD',
                MonetaryValue: '18.50'
              }
            }
          ]
        }
      };

      mockHttpClient.mockPost(config.tokenUrl, { data: tokenResponse });
      mockHttpClient.mockPost(config.rateUrl, { data: upsRateResponse });

      await carrier.getRateQuotes(request);

      const requests = mockHttpClient.getRequestLog();
      const rateRequest = requests.find(r => r.url === config.rateUrl);
      const requestData = rateRequest?.data as any;

      expect(requestData).toHaveProperty('RateRequest');
      expect(requestData.RateRequest).toHaveProperty('Shipment');
      expect(requestData.RateRequest.Shipment).toHaveProperty('Shipper');
      expect(requestData.RateRequest.Shipment).toHaveProperty('ShipTo');
      expect(requestData.RateRequest.Shipment).toHaveProperty('Package');
      expect(Array.isArray(requestData.RateRequest.Shipment.Package)).toBe(true);
      expect(requestData.RateRequest.Shipment.Package[0]).toHaveProperty('Weight');
    });

    it('should handle service level filtering', async () => {
      const request: RateRequest = {
        origin: originAddress,
        destination: destinationAddress,
        packages: [testPackage],
        serviceLevel: '03'
      };

      const tokenResponse = {
        access_token: 'test-token',
        token_type: 'Bearer',
        expires_in: 3600
      };

      const upsRateResponse: UPSRateResponse = {
        RateResponse: {
          Response: {
            ResponseStatus: {
              Code: '1',
              Description: 'Success'
            }
          },
          RatedShipment: [
            {
              Service: {
                Code: '03',
                Description: 'UPS Ground'
              },
              TotalCharges: {
                CurrencyCode: 'USD',
                MonetaryValue: '18.50'
              }
            }
          ]
        }
      };

      mockHttpClient.mockPost(config.tokenUrl, { data: tokenResponse });
      mockHttpClient.mockPost(config.rateUrl, { data: upsRateResponse });

      await carrier.getRateQuotes(request);

      const requests = mockHttpClient.getRequestLog();
      const rateRequest = requests.find(r => r.url === config.rateUrl);
      const requestData = rateRequest?.data as any;

      expect(requestData.RateRequest.Shipment.Service).toBeDefined();
      expect(requestData.RateRequest.Shipment.Service.Code).toBe('03');
    });
  });
});
