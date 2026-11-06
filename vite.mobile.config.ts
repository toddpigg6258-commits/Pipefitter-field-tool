import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    outDir: 'dist-mobile',
    rollupOptions: {
      input: { native: 'src/native.ts' },
      output: { entryFileNames: 'native.js', assetFileNames: 'assets/[name]-[hash][extname]' },
    },
  },
});
