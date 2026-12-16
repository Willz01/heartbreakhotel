import {build} from 'vite';

// Ship a self-contained JavaScript function, including shared starter content.
// This avoids runtime imports of source TypeScript on Vercel.
await build({
 configFile: false,
 publicDir: false,
 build: {
  ssr: 'server/share-handler.ts',
  outDir: 'api',
  emptyOutDir: false,
  rollupOptions: {output: {entryFileNames: 'share.js'}},
 },
});
