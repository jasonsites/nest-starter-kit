import { Context } from 'src/packages/context';
import { RawBuilder, sql } from 'kysely';
import { RecordStatus } from 'src/database';

export type StatusUpdate = {
  modified_context: {
    user_id: string;
    trace_id: string | undefined;
  };
  modified_on: string;
  status: RawBuilder<RecordStatus>;
}

export function compileActivate(ctx: Context): StatusUpdate {
  return {
    modified_context: { user_id: ctx.getUserId(), trace_id: ctx.getTraceId() },
    modified_on: sql`now()` as unknown as string,
    status: sql.val('active'),
  };
}

export function compileSoftDelete(ctx: Context): StatusUpdate {
  return {
    modified_context: { user_id: ctx.getUserId(), trace_id: ctx.getTraceId() },
    modified_on: sql`now()` as unknown as string,
    status: sql.val('deleted'),
  };
}
