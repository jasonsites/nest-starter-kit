import { INestApplication } from '@nestjs/common';
import { Database } from 'src/database';

// shutdown (optionally) closes db client pool and terminates application
export async function shutdown(app: INestApplication, client?: Database) {
  if (client) await client.destroy();
  await app.close();
}

// sleep pauses execution for a specified duration
export async function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
