// Conecta la interfaz con el servidor en desarrollo
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3000,
    // Las peticiones a /api se envían al backend (Express) en el puerto 5000
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
});
