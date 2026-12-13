import { ForbiddenException, Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { NextFunction, Request, Response } from 'express';
import { ContextService } from 'src/packages/context';

import { SESSION_COOKIE } from '../constants';
import { sessionSchema } from '../session';

@Injectable()
export class IdentityMiddleware implements NestMiddleware {
  constructor(
    private readonly context: ContextService,
    private readonly jwt: JwtService,
  ) {}

  use(req: Request, res: Response, next: NextFunction) {
    const cookies = req.headers.cookie?.split(';').map(value => value.trim())
      .filter(value => value.startsWith(`${SESSION_COOKIE}=`));
    if (cookies?.length !== 1) throw new UnauthorizedException();

    const token = cookies[0].slice(SESSION_COOKIE.length + 1);
    let identity;
    try {
      identity = sessionSchema.parse(this.jwt.verify(token));
    } catch {
      throw new UnauthorizedException();
    }
    this.context.setTenantId(identity.tenant_id);
    this.context.setUserId(identity.sub);

    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      const origin = req.get('origin');
      const site = req.get('sec-fetch-site');
      const expected = `${req.protocol}://${req.get('host')}`;
      // Browsers send Origin on unsafe requests. Reject cross-site and opaque origins;
      // non-browser clients such as curl need not fabricate browser metadata.
      if ((origin !== undefined && origin !== expected) || (site && site !== 'same-origin')
        || (!origin && req.get('referer') && !req.get('referer')?.startsWith(`${expected}/`))) {
        throw new ForbiddenException('cross-origin request');
      }
    }
    res.set('Cache-Control', 'private, no-store');
    next();
  }
}
