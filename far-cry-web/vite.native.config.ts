import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('.', import.meta.url));
export default defineConfig({
  base: '/native/',
  build: {
    target: 'es2022',
    outDir: 'dist-native',
    emptyOutDir: true,
    rollupOptions: { input: resolve(root, 'native.html') },
  },
});
