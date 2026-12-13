import type { JwtModuleOptions } from '@nestjs/jwt';
import { z } from 'zod';

const issuer = 'nsk';
const audience = 'nsk-api';

export const identitySchema = z.strictObject({ tenant_id: z.uuid(), sub: z.uuid() });
export const sessionSchema = identitySchema.extend({
  iss: z.literal(issuer),
  aud: z.literal(audience),
  exp: z.int().positive(),
  iat: z.int().positive(),
});

export function sessionOptions(secret: string | undefined): JwtModuleOptions {
  if (!secret || secret.trim().length < 32) {
    throw new Error('SESSION_SECRET must be at least 32 characters');
  }
  return {
    secret,
    signOptions: { algorithm: 'HS256', issuer, audience, expiresIn: '1h' },
    verifyOptions: { algorithms: ['HS256'], issuer, audience },
  };
}
