import { UPSCarrier } from '../carriers/ups/ups-carrier';
import { RateRequest, RateResponse } from '../types/domain';
import { MockHttpClient } from '../http/mock-client';
import { TokenManager } from '../auth/token-manager';
import { UPSRateResponse } from '../carriers/ups/types';

async function demo() {
  console.log('UPS Carrier Service Demo\n');
  console.log('This demo uses mocked HTTP responses to show how the service works.\n');

  const mockHttpClient = new MockHttpClient();

  const config = {
    clientId: 'demo-client-id',
    clientSecret: 'demo-client-secret',
    baseUrl: 'https://demo.ups.com',
    tokenUrl: 'https://demo.ups.com/oauth/token',
    rateUrl: 'https://demo.ups.com/api/rate'
  };

  const tokenManager = new TokenManager(
    mockHttpClient,
    config.tokenUrl,
    config.clientId,
    config.clientSecret
  );

  const carrier = new UPSCarrier(config);
  (carrier as any).httpClient = mockHttpClient;
  (carrier as any).tokenManager = tokenManager;

  const tokenResponse = {
    access_token: 'demo-token-12345',
    token_type: 'Bearer',
    expires_in: 3600
  };

  const mockRateResponse: UPSRateResponse = {
    RateResponse: {
      Response: {
        ResponseStatus: {
          Code: '1',
          Description: 'Success'
        },
        TransactionReference: {
          CustomerContext: 'demo-request-001'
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
  mockHttpClient.mockPost(config.rateUrl, { data: mockRateResponse });

  const rateRequest: RateRequest = {
    origin: {
      street: ['123 Main Street'],
      city: 'New York',
      state: 'NY',
      postalCode: '10001',
      country: 'US'
    },
    destination: {
      street: ['456 Oak Avenue'],
      city: 'Los Angeles',
      state: 'CA',
      postalCode: '90001',
      country: 'US'
    },
    packages: [
      {
        weight: 10,
        weightUnit: 'LBS',
        dimensions: {
          length: 12,
          width: 10,
          height: 8,
          unit: 'IN'
        }
      }
    ]
  };

  console.log('Sample Rate Request:');
  console.log(`Origin: ${rateRequest.origin.city}, ${rateRequest.origin.state}`);
  console.log(`Destination: ${rateRequest.destination.city}, ${rateRequest.destination.state}`);
  console.log(`Package: ${rateRequest.packages[0].weight} ${rateRequest.packages[0].weightUnit}\n`);

  try {
    console.log('Processing rate request...\n');
    const response: RateResponse = await carrier.getRateQuotes(rateRequest);

    console.log(`Received ${response.quotes.length} rate quote(s):\n`);
    response.quotes.forEach((quote, index) => {
      console.log(`${index + 1}. ${quote.serviceName} (${quote.serviceLevel})`);
      console.log(`   Price: ${quote.currency} ${quote.totalCharges.toFixed(2)}`);
      if (quote.estimatedDelivery) {
        console.log(`   Estimated Delivery: ${quote.estimatedDelivery}`);
      }
      console.log();
    });

  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  demo().catch(error => {
    console.error('Unexpected error:', error);
    process.exit(1);
  });
}
