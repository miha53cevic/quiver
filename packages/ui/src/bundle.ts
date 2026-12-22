// A page that wears @quiver/ui, bundled from its entry: one script and one stylesheet, Tailwind's utilities and
// every .css the code imports, in import order. lens's viewer and its app's pages, floorplan's planner, sprig's
// page. Node only (Bun.build), like check.ts: tsconfig.page.json leaves it out.

export interface PageBundle {
  /** The page's code, safe to inline in a <script> element */
  script: string;
  /** Its stylesheet, safe to inline in a <style> element */
  css: string;
}

export async function bundlePage(entryPoint: string): Promise<PageBundle> {
  // only here: the plugin loads a native module as it's imported, which a compiled app (its pages already
  // bundled) can't find once the checkout it was compiled from is gone
  const { default: tailwind } = await import('bun-plugin-tailwind');
  const result = await Bun.build({
    entrypoints: [entryPoint],
    format: 'iife',
    target: 'browser',
    jsx: { runtime: 'automatic' },
    define: { 'process.env.NODE_ENV': '"production"' },
    // a smaller page to parse; the names stay, so a crash's stack still says where
    minify: { whitespace: true, syntax: true },
    plugins: [tailwind],
    throw: true,
  });
  const output = (extension: string) => result.outputs.find((file) => file.path.endsWith(extension))?.text() ?? '';
  const [script, css] = await Promise.all([output('.js'), output('.css')]);
  return {
    // "</script" anywhere in the code would end an inline script early; "<\/" means the same in strings,
    // template literals and regexes alike. In a file of its own it changes nothing.
    script: script.replace(/<\/script/gi, '<\\/script'),
    // the same for an inline <style>
    css: css.replace(/<\/style/gi, '<\\/style'),
  };
}
