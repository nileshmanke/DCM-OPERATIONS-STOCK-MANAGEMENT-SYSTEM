import 'dotenv/config';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Mounts the exact same Vercel Serverless API handler (`api/index.js`) inside Vite dev server
 * so `npm run dev` serves both the React app and `/api/*` connected to MongoDB Atlas in one command!
 */
function localVercelApiPlugin() {
  return {
    name: 'local-vercel-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api')) {
          return next();
        }
        try {
          const mod = await server.ssrLoadModule('/api/index.js');
          return await mod.default(req, res);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: err.message || 'Local API middleware error' }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localVercelApiPlugin()],
  server: {
    port: 5174,
    open: false,
  },
  build: {
    chunkSizeWarningLimit: 1500,
  },
});
