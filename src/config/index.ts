import { UPSConfig } from '../carriers/ups/ups-carrier';
import './load-env';

export interface AppConfig {
  ups: UPSConfig;
}

export function loadConfig(): AppConfig {
  const requiredEnvVars = [
    'UPS_CLIENT_ID',
    'UPS_CLIENT_SECRET',
    'UPS_BASE_URL',
    'UPS_TOKEN_URL',
    'UPS_RATE_URL'
  ];

  const missing = requiredEnvVars.filter(key => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  const parsedTimeoutMs = process.env.UPS_HTTP_TIMEOUT_MS
    ? Number.parseInt(process.env.UPS_HTTP_TIMEOUT_MS, 10)
    : undefined;

  if (parsedTimeoutMs !== undefined && Number.isNaN(parsedTimeoutMs)) {
    throw new Error('UPS_HTTP_TIMEOUT_MS must be a valid integer');
  }

  return {
    ups: {
      clientId: process.env.UPS_CLIENT_ID!,
      clientSecret: process.env.UPS_CLIENT_SECRET!,
      baseUrl: process.env.UPS_BASE_URL!,
      tokenUrl: process.env.UPS_TOKEN_URL!,
      rateUrl: process.env.UPS_RATE_URL!,
      useSandbox: process.env.UPS_USE_SANDBOX === 'true',
      requestTimeoutMs: parsedTimeoutMs
    }
  };
}
