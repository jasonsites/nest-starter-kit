import { z } from 'zod';

export const contextDataSchema = z.object({
  idempotencyKey: z.string().optional(),
  impersonatorId: z.string().optional(),
  tenantId: z.string().optional(),
  traceId: z.string().optional(),
  userId: z.string().optional(),
});

export type ContextData = z.infer<typeof contextDataSchema>;
