import { commander } from './commander';
import { server } from './server';

export function initialize(): void {
  void runApplication().catch((error: unknown) => {
    console.error(error);
    // A failed API startup may have opened clients without Nest shutdown hooks.
    process.exit(1);
  });
}

/** Dispatches the selected runtime mode without taking ownership of process errors. */
export async function runApplication(args: string[] = process.argv.slice(2)): Promise<void> {
  if (args.length > 2) throw new Error('unexpected extra command arguments');
  if (args.length) return commander(args[0], args[1]);
  return server();
}
