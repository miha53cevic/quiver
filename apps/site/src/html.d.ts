// The server imports the page's HTML: Bun's dev server bundles and serves what it names (src/server.ts).
declare module '*.html' {
  const page: import('bun').HTMLBundle;
  export default page;
}
