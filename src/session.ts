import { JwtService } from '@nestjs/jwt';

import { SESSION_COOKIE } from './http/constants';
import { identitySchema, sessionOptions } from './http/session';

async function main() {
  const [tenant_id, sub] = process.argv.slice(2);
  const probe = tenant_id === '--probe';
  const identity = identitySchema.parse(probe
    ? { tenant_id: process.env.PROBE_TENANT_ID, sub: process.env.PROBE_USER_ID }
    : { tenant_id, sub });
  const jwt = new JwtService(sessionOptions(process.env.SESSION_SECRET));
  const token = jwt.sign(identity, { expiresIn: probe ? '15s' : '1h' });
  const cookie = `${SESSION_COOKIE}=${token}`;
  if (probe) {
    const response = await fetch(`http://127.0.0.1:${process.env.API_PORT || 9000}/health`, {
      headers: { cookie }, signal: AbortSignal.timeout(3000), redirect: 'error',
    });
    if (!response.ok) throw new Error(`health check failed: ${response.status}`);
  } else {
    if (process.env.NODE_ENV === 'production') throw new Error('development sessions only');
    console.log(`${cookie}; Path=/; HttpOnly; SameSite=Strict; Max-Age=3600`);
  }
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
