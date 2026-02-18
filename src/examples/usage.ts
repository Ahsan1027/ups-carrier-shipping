import '../config/load-env';

import { UPSCarrier, loadConfig, RateRequest, CarrierServiceError, ErrorCode } from '../index';

async function main() {
  try {
    const config = loadConfig();
    const carrier = new UPSCarrier(config.ups);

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
      ],
      serviceLevel: '03'
    };

    console.log('Requesting rate quotes from UPS...');
    const response = await carrier.getRateQuotes(rateRequest);

    console.log(`\nFound ${response.quotes.length} rate quote(s):\n`);
    response.quotes.forEach((quote, index) => {
      console.log(`${index + 1}. ${quote.serviceName} (${quote.serviceLevel})`);
      console.log(`   Price: ${quote.currency} ${quote.totalCharges.toFixed(2)}`);
      if (quote.estimatedDelivery) {
        console.log(`   Estimated Delivery: ${quote.estimatedDelivery}`);
      }
      console.log();
    });
  } catch (error) {
    if (error instanceof CarrierServiceError) {
      console.error('Carrier Service Error:');
      console.error(`  Code: ${error.code}`);
      console.error(`  Message: ${error.message}`);
      if (error.statusCode) {
        console.error(`  Status Code: ${error.statusCode}`);
      }
      if (error.details) {
        console.error(`  Details:`, error.details);
      }
    } else {
      console.error('Unexpected error:', error);
    }
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}
