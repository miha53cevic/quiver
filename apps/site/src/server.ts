// `bun run dev [--port <n>]`: the page on this machine while it's edited, rebuilt hot by Bun's dev server (with
// Tailwind: bunfig.toml). It draws the page in the browser; `bun run build` is what makes the HTML that ships.
import { basename, join } from 'node:path';
import { PICTURES } from './build.ts';
import index from './page/index.html';

const at = process.argv.indexOf('--port');
const server = Bun.serve({
  hostname: '127.0.0.1',
  port: at === -1 ? 4647 : Number(process.argv[at + 1]),
  routes: {
    '/': index,
    '/shots/:file': (request) => new Response(Bun.file(join(PICTURES, basename(request.params.file)))),
  },
  development: { hmr: true, console: true },
});
console.log(`site: ${server.url.href}`);
