import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Saat `npm run dev`, Vite tidak menjalankan folder /api milik Vercel.
// Plugin kecil ini menjalankan api/gas.js yang sama persis di dev server,
// jadi perilaku lokal = perilaku di Vercel.
function devApi(env) {
  return {
    name: 'dev-api',
    configureServer(server) {
      server.middlewares.use('/api/gas', async (req, res) => {
        Object.assign(process.env, env);

        let raw = '';
        for await (const chunk of req) raw += chunk;
        try {
          req.body = raw ? JSON.parse(raw) : {};
        } catch {
          req.body = {};
        }

        res.status = (code) => {
          res.statusCode = code;
          return res;
        };
        res.json = (obj) => {
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(obj));
        };

        const mod = await server.ssrLoadModule('/api/gas.js');
        await mod.default(req, res);
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ''); // baca .env (GAS_URL, GAS_SECRET)
  return { plugins: [react(), devApi(env)] };
});
