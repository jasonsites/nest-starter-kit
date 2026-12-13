import type { BeforeApplicationShutdown, INestApplication, OnApplicationShutdown } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import type { HttpTerminator } from 'http-terminator';
import { createHttpTerminator } from 'http-terminator';

import type { ShutdownModuleOptions, ShutdownServiceInitConfiguration } from './interfaces';

@Injectable()
export class ShutdownService implements BeforeApplicationShutdown, OnApplicationShutdown {
  private app!: INestApplication;
  private terminator!: HttpTerminator;

  constructor(private options: ShutdownModuleOptions) {
    const { cleanup, timeout = 5000 } = options;
    this.options = { cleanup, timeout };
  }

  initialize(config: ShutdownServiceInitConfiguration): void {
    const { app, signals } = config;
    const { timeout } = this.options;

    app.enableShutdownHooks(signals);
    this.app = app;

    this.terminator = createHttpTerminator({
      gracefulTerminationTimeout: timeout,
      server: app.getHttpServer(),
    });
  }

  async beforeApplicationShutdown(): Promise<void> {
    if (!this.terminator) throw new Error('initialize(app) must be invoked during app initialization');
    await this.terminator.terminate();
  }

  async onApplicationShutdown(signal?: string): Promise<void> {
    if (!this.app) throw new Error('initialize(app) must be invoked during app initialization');
    await this.options.cleanup(this.app, signal);
  }
}
