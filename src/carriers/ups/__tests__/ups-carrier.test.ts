import { UPSCarrier } from '../ups-carrier';
import { RateRequest, Address, Package } from '../../../types/domain';
import { ErrorCode } from '../../../types/errors';
import { MockHttpClient } from '../../../http/mock-client';
import { TokenManager } from '../../../auth/token-manager';
import { UPSRateResponse } from '../types';

describe('UPSCarrier', () => {
  let carrier: UPSCarrier;
  let mockHttpClient: MockHttpClient;
  let tokenManager: TokenManager;

  const baseConfig = {
    clientId: 'test-client-id',
    clientSecret: 'test-client-secret',
    baseUrl: 'https://test.ups.com',
    tokenUrl: 'https://test.ups.com/oauth/token',
    rateUrl: 'https://test.ups.com/api/rate'
  };

  const sampleAddress: Address = {
    street: ['123 Main St'],
    city: 'New York',
    state: 'NY',
    postalCode: '10001',
    country: 'US'
  };

  const samplePackage: Package = {
    weight: 5,
    weightUnit: 'LBS',
    dimensions: {
      length: 10,
      width: 8,
      height: 6,
      unit: 'IN'
    }
  };

  beforeEach(() => {
    mockHttpClient = new MockHttpClient();
    tokenManager = new TokenManager(
      mockHttpClient,
      baseConfig.tokenUrl,
      baseConfig.clientId,
      baseConfig.clientSecret
    );

    carrier = new UPSCarrier(baseConfig, {
      httpClient: mockHttpClient,
      tokenManager
    });
  });

  describe('getRateQuotes', () => {
    it('should successfully get rate quotes', async () => {
      const request: RateRequest = {
        origin: sampleAddress,
        destination: sampleAddress,
        packages: [samplePackage]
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
            },
            TransactionReference: {
              CustomerContext: 'test-request-id'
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
                MonetaryValue: '15.50'
              },
              GuaranteedDelivery: {
                Date: '2024-01-15'
              }
            },
            {
              Service: {
                Code: '02',
                Description: 'UPS Second Day Air'
              },
              TotalCharges: {
                CurrencyCode: 'USD',
                MonetaryValue: '25.75'
              }
            }
          ]
        }
      };

      mockHttpClient.mockPost(baseConfig.tokenUrl, { data: tokenResponse });
      mockHttpClient.mockPost(baseConfig.rateUrl, { data: upsRateResponse });

      const result = await carrier.getRateQuotes(request);

      expect(result.quotes).toHaveLength(2);
      expect(result.quotes[0]).toMatchObject({
        serviceLevel: '03',
        serviceName: 'UPS Ground',
        totalCharges: 15.50,
        currency: 'USD',
        estimatedDelivery: '2024-01-15',
        carrier: 'UPS'
      });
      expect(result.quotes[1]).toMatchObject({
        serviceLevel: '02',
        serviceName: 'UPS Second Day Air',
        totalCharges: 25.75,
        currency: 'USD',
        carrier: 'UPS'
      });
      expect(result.requestId).toBe('test-request-id');
    });

    it('should handle empty rate response', async () => {
      const request: RateRequest = {
        origin: sampleAddress,
        destination: sampleAddress,
        packages: [samplePackage]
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
          }
        }
      };

      mockHttpClient.mockPost(baseConfig.tokenUrl, { data: tokenResponse });
      mockHttpClient.mockPost(baseConfig.rateUrl, { data: upsRateResponse });

      const result = await carrier.getRateQuotes(request);

      expect(result.quotes).toHaveLength(0);
    });

    it('should validate request before making API call', async () => {
      const invalidRequest = {
        origin: sampleAddress,
        destination: sampleAddress,
        packages: []
      } as RateRequest;

      await expect(carrier.getRateQuotes(invalidRequest)).rejects.toThrow();
    });

    it('should handle UPS API errors', async () => {
      const request: RateRequest = {
        origin: sampleAddress,
        destination: sampleAddress,
        packages: [samplePackage]
      };

      const tokenResponse = {
        access_token: 'test-token',
        token_type: 'Bearer',
        expires_in: 3600
      };

      const upsErrorResponse: UPSRateResponse = {
        RateResponse: {
          Response: {
            ResponseStatus: {
              Code: '0',
              Description: 'Invalid Request'
            }
          }
        }
      };

      mockHttpClient.mockPost(baseConfig.tokenUrl, { data: tokenResponse });
      mockHttpClient.mockPost(baseConfig.rateUrl, { data: upsErrorResponse });

      await expect(carrier.getRateQuotes(request)).rejects.toThrow();
    });

    it('should raise malformed response error for invalid payload', async () => {
      const request: RateRequest = {
        origin: sampleAddress,
        destination: sampleAddress,
        packages: [samplePackage]
      };

      const tokenResponse = {
        access_token: 'test-token',
        token_type: 'Bearer',
        expires_in: 3600
      };

      // Missing required UPS response fields on purpose
      const malformedRateResponse = {
        RateResponse: {
          Response: {}
        }
      };

      mockHttpClient.mockPost(baseConfig.tokenUrl, { data: tokenResponse });
      mockHttpClient.mockPost(baseConfig.rateUrl, { data: malformedRateResponse });

      await expect(carrier.getRateQuotes(request)).rejects.toThrow('malformed');
    });

    it('should handle service level filter', async () => {
      const request: RateRequest = {
        origin: sampleAddress,
        destination: sampleAddress,
        packages: [samplePackage],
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
                MonetaryValue: '15.50'
              }
            }
          ]
        }
      };

      mockHttpClient.mockPost(baseConfig.tokenUrl, { data: tokenResponse });
      mockHttpClient.mockPost(baseConfig.rateUrl, { data: upsRateResponse });

      const result = await carrier.getRateQuotes(request);

      const requests = mockHttpClient.getRequestLog();
      const rateRequest = requests.find(r => r.url === baseConfig.rateUrl);
      expect(rateRequest?.data).toMatchObject({
        RateRequest: {
          Shipment: {
            Service: {
              Code: '03'
            }
          }
        }
      });
    });
  });
});
