import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Only for development: the Vite server forwards /api requests to the API,
// so the client code can use relative URLs. In the Compose stack nginx does
// the same job.
const API_IN_DEVELOPMENT = 'http://localhost:3000';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': API_IN_DEVELOPMENT,
    },
  },
});
