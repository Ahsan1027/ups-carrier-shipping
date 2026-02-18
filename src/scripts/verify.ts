#!/usr/bin/env node

import '../config/load-env';
import { loadConfig } from '../config';
import { UPSCarrier } from '../carriers/ups/ups-carrier';
import { RateRequest } from '../types/domain';
import { rateRequestSchema } from '../validation/schemas';

async function verifySetup() {
  console.log('Verifying UPS Carrier Service Setup...\n');

  console.log('Checking environment variables...');
  try {
    const config = loadConfig();
    console.log('All required environment variables are set');
    console.log(`Base URL: ${config.ups.baseUrl}`);
    console.log(`Token URL: ${config.ups.tokenUrl}`);
    console.log(`Rate URL: ${config.ups.rateUrl}`);
    console.log(`Sandbox mode: ${config.ups.useSandbox ? 'Yes' : 'No'}\n`);
    if (config.ups.requestTimeoutMs) {
      console.log(`HTTP timeout: ${config.ups.requestTimeoutMs}ms\n`);
    }
  } catch (error) {
    console.error('Configuration error:', (error as Error).message);
    console.error('Please ensure all required environment variables are set in .env file');
    console.error('See .env.example for required variables\n');
    process.exit(1);
  }

  console.log('Testing carrier initialization...');
  try {
    const config = loadConfig();
    const carrier = new UPSCarrier(config.ups);
    console.log(`Carrier initialized: ${carrier.name}\n`);
  } catch (error) {
    console.error('Failed to initialize carrier:', (error as Error).message);
    process.exit(1);
  }

  console.log('Testing request validation...');
  try {
    const config = loadConfig();
    const carrier = new UPSCarrier(config.ups);

    const testRequest: RateRequest = {
      origin: {
        street: ['123 Test St'],
        city: 'New York',
        state: 'NY',
        postalCode: '10001',
        country: 'US'
      },
      destination: {
        street: ['456 Test Ave'],
        city: 'Los Angeles',
        state: 'CA',
        postalCode: '90001',
        country: 'US'
      },
      packages: [
        {
          weight: 5,
          weightUnit: 'LBS',
          dimensions: {
            length: 10,
            width: 8,
            height: 6,
            unit: 'IN'
          }
        }
      ]
    };

    const validationResult = rateRequestSchema.safeParse(testRequest);
    if (!validationResult.success) {
      throw new Error('Request validation failed: ' + JSON.stringify(validationResult.error.errors));
    }
    console.log('Request structure is valid\n');
  } catch (error) {
    console.error('Request validation failed:', (error as Error).message);
    process.exit(1);
  }

  console.log('All basic checks passed!\n');
  console.log('Next steps:');
  console.log('  - Run tests: npm test');
  console.log('  - Try example: npm run example');
  console.log('  - Build project: npm run build\n');
}

if (require.main === module) {
  verifySetup().catch(error => {
    console.error('Unexpected error:', error);
    process.exit(1);
  });
}
