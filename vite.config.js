import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import paginas from './scripts/paginas.js';
import vercel from './vercel.json';

// Las mismas cabeceras de seguridad que pone Vercel, para probarlas en local.
const headers = Object.fromEntries(vercel.headers[0].headers.map((h) => [h.key, h.value]));

export default defineConfig({
  plugins: [react(), paginas()],
  preview: { headers },
  server: {
    port: 5173,
    open: false,
  },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks: {
          gsap: ['gsap'],
          motion: ['framer-motion'],
          react: ['react', 'react-dom', 'react-router-dom'],
        },
      },
    },
  },
});