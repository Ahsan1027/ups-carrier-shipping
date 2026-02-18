import { z } from 'zod';

export const addressSchema = z.object({
  street: z.array(z.string().min(1)).min(1),
  city: z.string().min(1),
  state: z.string().length(2),
  postalCode: z.string().min(1),
  country: z.string().length(2)
});

export const packageSchema = z.object({
  weight: z.number().positive(),
  weightUnit: z.enum(['LBS', 'KGS']),
  dimensions: z.object({
    length: z.number().positive(),
    width: z.number().positive(),
    height: z.number().positive(),
    unit: z.enum(['IN', 'CM'])
  }).optional()
});

export const rateRequestSchema = z.object({
  origin: addressSchema,
  destination: addressSchema,
  packages: z.array(packageSchema).min(1),
  serviceLevel: z.string().optional()
});

export type ValidatedAddress = z.infer<typeof addressSchema>;
export type ValidatedPackage = z.infer<typeof packageSchema>;
export type ValidatedRateRequest = z.infer<typeof rateRequestSchema>;
