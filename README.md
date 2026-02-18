# Carrier Integration Service (UPS Rating)

This project implements a backend carrier integration module in TypeScript for the Cybership take-home assessment. It exposes a normalized rate-shopping API while isolating UPS-specific request and response formats behind mappers.

The implementation is designed so additional carriers (FedEx, USPS, DHL) and operations (labels, tracking, validation) can be added without rewriting existing UPS logic.

## Design Decisions

- **Domain-first modeling**: callers use `RateRequest` and receive `RateResponse`; UPS payload shapes are kept in `src/carriers/ups`.
- **Extensibility pattern**: every carrier extends `BaseCarrier` and owns its own mapper, external types, and validation.
- **Runtime validation**: Zod validates inbound domain requests and UPS response payloads before mapping.
- **OAuth lifecycle management**: `TokenManager` handles client-credentials token acquisition, cache/reuse, proactive expiry buffer, and concurrent refresh deduplication.
- **Structured error contract**: all failures bubble up as `CarrierServiceError` with explicit `ErrorCode` values.
- **Testability by design**: `UPSCarrier` supports dependency injection for HTTP and token management so integration tests can run end-to-end with stubbed payloads.

## Requirements Coverage

- **Rate shopping**: `UPSCarrier.getRateQuotes()` maps normalized request -> UPS payload -> normalized quotes.
- **Authentication**: token acquisition, caching, refresh, and concurrency are handled by `TokenManager`.
- **Extensible architecture**: carrier-specific concerns are encapsulated under `src/carriers/<carrier-name>/`.
- **Configuration**: secrets and URLs are loaded from environment variables via `loadConfig()`.
- **Types and validation**: strong TypeScript contracts plus Zod schemas for inputs and carrier responses.
- **Error handling**: handles auth issues, rate limits, timeouts, network failures, carrier-side errors, and malformed payloads.
- **Integration tests**: request mapping, response normalization, token lifecycle, and error paths are covered with realistic mocked UPS payloads.

## Project Layout

```text
src/
  auth/                 # OAuth token lifecycle
  carriers/
    base.ts             # Carrier contract
    ups/
      mapper.ts         # Domain <-> UPS mapping
      schemas.ts        # UPS response validation
      types.ts          # UPS API shape contracts
      ups-carrier.ts    # UPS implementation
  config/               # Env/config loading
  http/                 # Axios client + mock client
  types/                # Domain + error contracts
  validation/           # Domain request schemas
  __tests__/            # Integration test suite
```

## Environment

Copy the example file:

```bash
cp .env.example .env
```

Required values:

- `UPS_CLIENT_ID`
- `UPS_CLIENT_SECRET`
- `UPS_BASE_URL`
- `UPS_TOKEN_URL`
- `UPS_RATE_URL`

Optional values:

- `UPS_USE_SANDBOX`
- `UPS_HTTP_TIMEOUT_MS`

## Commands

```bash
npm install
npm test
npm run build
npm run verify
npm run demo
```

Notes:

- `npm run demo` uses fully mocked responses (no UPS credentials required).
- `npm run example` can be used for live calls if valid UPS credentials are available.

## Example Usage

```ts
import { UPSCarrier, loadConfig } from './src';

const config = loadConfig();
const carrier = new UPSCarrier(config.ups);

const result = await carrier.getRateQuotes({
  origin: {
    street: ['123 Main St'],
    city: 'New York',
    state: 'NY',
    postalCode: '10001',
    country: 'US'
  },
  destination: {
    street: ['456 Oak Ave'],
    city: 'Los Angeles',
    state: 'CA',
    postalCode: '90001',
    country: 'US'
  },
  packages: [
    {
      weight: 10,
      weightUnit: 'LBS',
      dimensions: { length: 12, width: 10, height: 8, unit: 'IN' }
    }
  ],
  serviceLevel: '03'
});

console.log(result.quotes);
```

## Improvements With More Time

- Add additional operations (shipment creation, label purchase, tracking).
- Introduce retry/backoff policy for transient failures.
- Add request correlation IDs and richer structured logging.
- Add contract tests against saved real UPS sandbox payloads.
- Add carrier registry/factory module to instantiate multiple carriers from unified config.
