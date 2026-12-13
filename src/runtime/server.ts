import { ContextLoggerProvider as ContextLogger } from 'src/packages/logger';
import { ShutdownServiceProvider as ShutdownService } from 'src/packages/shutdown';
import { NestMiddleware, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import qs from 'qs';
import { IdentityMiddleware, LoggerMiddleware, ObservabilityMiddleware } from 'src/http/middleware';
import { AppModule } from 'src/modules/app/app.module';
import { OpenAPIService } from 'src/openapi/service';
import { ClsService } from 'src/packages/context';

export function configureServer(app: NestExpressApplication): void {
  app.set('query parser', (query: string) => qs.parse(query, { arrayLimit: 64 }));
  app.useLogger(app.get(ContextLogger));
  const { namespace } = app.get(ConfigService).get('api');
  app.enableVersioning({ type: VersioningType.HEADER, header: 'api-version' });
  app.setGlobalPrefix(namespace, { exclude: ['health'] });

  // Swagger installs Express routes before Nest binds module middleware.
  // Establish a fresh store and verify scope before either router or the body parser.
  const cls = app.get(ClsService);
  app.use(helmet());
  app.use((_req: Request, _res: Response, next: NextFunction) => cls.run(() => next()));
  for (const provider of [ObservabilityMiddleware, IdentityMiddleware, LoggerMiddleware]) {
    const middleware = app.get<NestMiddleware>(provider);
    app.use(middleware.use.bind(middleware));
  }
}

export async function server(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  try {
    // Initialize hooks before configuration/document creation can fail and call app.close().
    app.get(ShutdownService).initialize({ app });
    configureServer(app);
    const logger = app.get(ContextLogger);
    const { port } = app.get(ConfigService).get('api');
    new OpenAPIService(app).buildDocument().serveDocument();
    await app.listen(port);
    logger.log(`application listening on port ${port}`, server.name);
  } catch (error) {
    await app.close();
    throw error;
  }
}
