import { z } from 'zod';
import { UPSRateResponse } from './types';

const upsResponseStatusSchema = z.object({
  Code: z.string().min(1),
  Description: z.string().min(1)
});

const upsRatedShipmentSchema = z.object({
  Service: z.object({
    Code: z.string().min(1),
    Description: z.string().min(1)
  }),
  TotalCharges: z.object({
    CurrencyCode: z.string().min(1),
    MonetaryValue: z.string().min(1)
  }),
  GuaranteedDelivery: z.object({
    Date: z.string().min(1)
  }).optional()
});

export const upsRateResponseSchema: z.ZodType<UPSRateResponse> = z.object({
  RateResponse: z.object({
    Response: z.object({
      ResponseStatus: upsResponseStatusSchema,
      TransactionReference: z.object({
        CustomerContext: z.string().min(1)
      }).optional()
    }),
    RatedShipment: z.array(upsRatedShipmentSchema).optional()
  })
});
