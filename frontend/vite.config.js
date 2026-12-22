import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Builds straight into Flask's static folder. The output is committed,
// so the server (Railway) only needs Python.
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: '../static/app',
    emptyOutDir: true,
    rollupOptions: {
      input: 'src/main.jsx',
      output: { entryFileNames: 'app.js', assetFileNames: 'app[extname]' },
    },
  },
});
