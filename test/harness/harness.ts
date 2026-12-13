import { ShutdownServiceProvider } from 'src/packages/shutdown';
import { InjectionToken } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test, TestingModule } from '@nestjs/testing';
import { Database } from 'src/database';
import { HEADER } from 'src/http/constants';
import { OpenAPIService } from 'src/openapi/service';
import { AppModule } from 'src/modules/app/app.module';
import { PostgresClientProvider } from 'src/packages/kysely';
import { configureServer } from 'src/runtime/server';
import { ContextDataFX } from 'test/fixtures';
import { ContextData } from 'test/interfaces';
import * as mock from 'test/mocks';
import { uuidv7 } from 'uuidv7';

interface HarnessOptions {
  context?: ContextData;
  overrides?: { provide: InjectionToken; useValue: unknown }[];
}

/** Real HTTP/CLS/database paths; only shutdown hooks are doubled. */
export class TestHarness {
  readonly context: ContextData & { tenantID: string; userID: string; traceID: string };
  readonly headers: Record<string, string>;
  readonly shutdownService = new mock.ShutdownService();
  private module?: TestingModule;
  private application?: NestExpressApplication;
  private database?: Database;

  constructor(private readonly options: HarnessOptions = {}) {
    this.context = {
      ...new ContextDataFX().build(),
      ...options.context,
      tenantID: options.context?.tenantID ?? uuidv7(),
      userID: options.context?.userID ?? uuidv7(),
      traceID: options.context?.traceID ?? uuidv7(),
    };
    this.headers = this.headersFor(this.context);
  }

  headersFor(context: ContextData): Record<string, string> {
    const token = new JwtService().sign({ tenant_id: context.tenantID, sub: context.userID }, {
      secret: process.env.SESSION_SECRET, algorithm: 'HS256', issuer: 'nsk', audience: 'nsk-api', expiresIn: '5m',
    });
    return {
      cookie: `nsk_session=${token}`,
      [HEADER.requestID]: context.traceID ?? uuidv7(),
    };
  }

  get app(): NestExpressApplication {
    if (!this.application) throw new Error('TestHarness is not initialized');
    return this.application;
  }

  get db(): Database {
    if (!this.database) throw new Error('TestHarness is not initialized');
    return this.database;
  }

  async initialize(): Promise<void> {
    if (this.module) throw new Error('TestHarness is already initialized');
    let builder = Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(ShutdownServiceProvider).useValue(this.shutdownService);
    for (const { provide, useValue } of this.options.overrides ?? []) {
      builder = builder.overrideProvider(provide).useValue(useValue);
    }
    this.module = await builder.compile();
    try {
      this.application = this.module.createNestApplication<NestExpressApplication>();
      this.database = this.app.get(PostgresClientProvider);
      // Share parsing, prefix and versioning with production; do not launch a listener.
      configureServer(this.app);
      new OpenAPIService(this.app).buildDocument().serveDocument();
      await this.app.init();
    } catch (error) {
      await this.shutdown();
      throw error;
    }
  }

  /** Restore spies and clear call history; retain standalone mock implementations and all DB data. */
  reset(): void {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  }

  async shutdown(): Promise<void> {
    const app = this.application;
    const module = this.module;
    const db = this.database;
    this.application = undefined;
    this.module = undefined;
    this.database = undefined;
    try {
      await db?.destroy();
    } finally {
      // The app owns the testing module's providers; do not close both.
      if (app) await app.close();
      else await module?.close();
    }
  }
}
