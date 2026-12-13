import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Database } from 'src/database';
import { PostgresClientProvider } from 'src/packages/kysely';
import { uuidv7 } from 'uuidv7';

const fixtures = [
  { tenant_id: '11111111-1111-4111-8111-111111111111', user_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', title: 'Dune' },
  { tenant_id: '22222222-2222-4222-8222-222222222222', user_id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', title: 'Foundation' },
];

@Injectable()
export class DatabaseSeeder {
  constructor(
    @Inject(PostgresClientProvider) private readonly client: Database,
    private readonly config: ConfigService,
  ) {}

  async reset(): Promise<void> {
    await this.replaceBooks(false);
  }

  async seed(): Promise<void> {
    await this.replaceBooks(true);
  }

  private async replaceBooks(seed: boolean) {
    const environment = this.config.get<string>('app.metadata.environment');
    if (environment !== 'development' && environment !== 'test') {
      throw new Error('database reset/seed is only allowed in development or test environments');
    }
    await this.client.transaction().execute(async (trx) => {
      for (const { tenant_id, user_id, title } of fixtures) {
        await trx.deleteFrom('book').where('tenant_id', '=', tenant_id).execute();
        if (seed) {
          await trx.insertInto('book').values({
            id: uuidv7(), tenant_id, title,
            created_context: { user_id }, modified_context: { trace_id: uuidv7(), user_id },
          }).execute();
        }
      }
    });
  }
}
