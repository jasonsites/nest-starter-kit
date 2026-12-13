import * as cli from './commander';
import { runApplication } from './initialize';
import * as web from './server';

describe('application runtime dispatch', () => {
  beforeEach(() => {
    vi.spyOn(cli, 'commander').mockResolvedValue(undefined);
    vi.spyOn(web, 'server').mockResolvedValue(undefined);
  });

  const argv = process.argv;
  afterEach(() => { vi.restoreAllMocks(); process.argv = argv; });

  it.each([
    ['db:migrate:down', '1', '--dry-run'],
    ['db:reset', '--confirm', 'unexpected'],
  ])('rejects surplus arguments before selecting a runtime: %j', async (...args) => {
    await expect(runApplication(args)).rejects.toThrow('unexpected extra command arguments');
    expect(cli.commander).not.toHaveBeenCalled();
    expect(web.server).not.toHaveBeenCalled();
  });

  it('dispatches the exact CLI command and argument without starting the server', async () => {
    await runApplication(['db:migrate:up', '2']);
    expect(cli.commander).toHaveBeenCalledWith('db:migrate:up', '2');
    expect(web.server).not.toHaveBeenCalled();
  });

  it('starts the web server when there is no command', async () => {
    await runApplication([]);
    expect(web.server).toHaveBeenCalledTimes(1);
    expect(cli.commander).not.toHaveBeenCalled();
  });

  it('reads process arguments by default', async () => {
    process.argv = ['node', 'dist/main.js', 'db:migrate:down', '1'];
    await runApplication();
    expect(cli.commander).toHaveBeenCalledWith('db:migrate:down', '1');
    expect(web.server).not.toHaveBeenCalled();
  });
});
