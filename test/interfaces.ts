import { z } from 'zod';

export const contextDataSchema = z.object({
  idempotencyKey: z.string().optional(),
  impersonatorID: z.string().optional(),
  tenantID: z.string().optional(),
  traceID: z.string().optional(),
  userID: z.string().optional(),
});

export type ContextData = z.infer<typeof contextDataSchema>;
