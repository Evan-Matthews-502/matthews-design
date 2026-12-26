import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://matthewsdesign.co',
  devToolbar: { enabled: false },
  vite: {
    plugins: [{
      name: 'booking-preview',
      configureServer(server) {
        // Read only public openings and questions. Never forward local form data.
        let cached;
        server.middlewares.use('/api/schedule', async (req, res) => {
          if (req.method !== 'GET') return res.writeHead(405).end();
          try {
            if (!cached || cached.until < Date.now()) {
              const response = await fetch('https://staging.matthewsdesign.co/api/schedule', {
                signal: AbortSignal.timeout(12000),
              });
              if (!response.ok) return res.writeHead(response.status).end();
              cached = { until: Date.now() + 60000, body: JSON.stringify(await response.json()) };
            }
            res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
            res.end(cached.body);
          } catch {
            res.writeHead(503).end();
          }
        });
      },
    }],
  },
});
