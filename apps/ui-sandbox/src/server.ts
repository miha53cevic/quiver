// `bun run sandbox`: serves the sandbox's page on the loopback with Bun's dev server, which bundles the HTML import
// (with Tailwind: bunfig.toml's [serve.static]) and rebuilds it, hot, when a file under it changes, @quiver/ui's
// sources included. So there is no bundling code here and no watcher. It runs from the checkout only: it never
// releases, and nothing here is compiled.
//
//   bun src/server.ts [--port <n>] [--no-open]
import index from './page/index.html';

/** The port it tries first, so a bookmarked tab finds it again after a restart */
export const DEFAULT_PORT = 4646;

export interface Options {
  /** null: DEFAULT_PORT, else any free one */
  port: number | null;
  open: boolean;
}

export class UsageError extends Error {}

export function parseArgs(args: string[]): Options {
  const options: Options = { port: null, open: true };
  for (let at = 0; at < args.length; at++) {
    const arg = args[at];
    if (arg === '--no-open') options.open = false;
    else if (arg === '--port') {
      const port = Number(args[++at]);
      if (!Number.isInteger(port) || port < 0 || port > 65535) throw new UsageError('--port takes a number, 0–65535');
      options.port = port;
    } else throw new UsageError(`unknown argument: ${arg} (try --port <n> or --no-open)`);
  }
  return options;
}

/** The command that opens a URL in the system's browser, as an argument list (never a shell). */
export function openCommand(platform: NodeJS.Platform, url: string): string[] {
  if (platform === 'darwin') return ['open', url];
  if (platform === 'win32') return ['explorer', url];
  return ['xdg-open', url];
}

const serve = (port: number) =>
  Bun.serve({ hostname: '127.0.0.1', port, routes: { '/': index }, development: { hmr: true, console: true } });

const inUse = (error: unknown) => (error as { code?: string }).code === 'EADDRINUSE';

/**
 * Starts the server: on the port asked for (taken: an error), else on `preferred` (DEFAULT_PORT), or on a free one
 * when that is taken.
 */
export function start(port: number | null, preferred = DEFAULT_PORT): ReturnType<typeof serve> {
  if (port !== null) return serve(port);
  try {
    return serve(preferred);
  } catch (error) {
    if (!inUse(error)) throw error;
    return serve(0);
  }
}

if (import.meta.main) {
  try {
    const options = parseArgs(process.argv.slice(2));
    const server = start(options.port);
    const url = server.url.href;
    console.log(`ui-sandbox: ${url}`);
    if (options.open) Bun.spawn(openCommand(process.platform, url), { stdout: 'ignore', stderr: 'ignore' });
  } catch (error) {
    if (error instanceof UsageError) console.error(`ui-sandbox: ${error.message}`);
    else if (inUse(error)) console.error('ui-sandbox: that port is taken: pick another with --port <n>');
    else throw error;
    process.exit(1);
  }
}
