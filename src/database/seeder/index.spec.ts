import { ConfigService } from '@nestjs/config';
import { Database } from 'src/database';

import { DatabaseSeeder } from './index';

describe('destructive database command guards', () => {
  it.each(['production', 'stage', 'unknown', undefined])('rejects reset and seed in %j', async (environment) => {
    const database = { transaction: vi.fn() };
    const seeder = new DatabaseSeeder(
      database as unknown as Database,
      new ConfigService({ app: { metadata: { environment } } }),
    );
    await expect(seeder.reset()).rejects.toThrow('only allowed in development or test');
    await expect(seeder.seed()).rejects.toThrow('only allowed in development or test');
    expect(database.transaction).not.toHaveBeenCalled();
  });

  it.each(['development', 'test'])('allows reset in %s', async (environment) => {
    const trx = { deleteFrom: vi.fn().mockReturnThis(), where: vi.fn().mockReturnThis(), execute: vi.fn() };
    const database = { transaction: () => ({ execute: (callback: (value: typeof trx) => unknown) => callback(trx) }) };
    const seeder = new DatabaseSeeder(
      database as unknown as Database,
      new ConfigService({ app: { metadata: { environment } } }),
    );
    await seeder.reset();
    expect(trx.deleteFrom).toHaveBeenCalledWith('book');
    expect(trx.where).toHaveBeenCalledTimes(2);
    expect(trx.where).toHaveBeenCalledWith('tenant_id', '=', expect.any(String));
  });
});
