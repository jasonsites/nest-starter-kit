import { createServer } from 'node:http';
import { once } from 'node:events';

import type { INestApplication } from '@nestjs/common';

import { ShutdownService } from './service';

describe('graceful shutdown', () => {
  it('terminates the HTTP listener before invoking cleanup with the shutdown signal', async () => {
    const server = createServer();
    const app = { getHttpServer: () => server, enableShutdownHooks: vi.fn() } as unknown as INestApplication;
    const cleanup = vi.fn();
    const service = new ShutdownService({ cleanup });
    service.initialize({ app });
    expect(app.enableShutdownHooks).toHaveBeenCalledOnce();
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    try {
      await service.beforeApplicationShutdown();
      expect(server.listening).toBe(false);
      expect(cleanup).not.toHaveBeenCalled();
      await service.onApplicationShutdown('SIGTERM');
      expect(cleanup).toHaveBeenCalledWith(app, 'SIGTERM');
    } finally {
      if (server.listening) server.close();
    }
  });
});
