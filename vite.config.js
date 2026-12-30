import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import mdx from '@mdx-js/rollup'
import remarkGfm from 'remark-gfm'
import remarkFrontmatter from 'remark-frontmatter'
import remarkMdxFrontmatter from 'remark-mdx-frontmatter'
import { fileURLToPath, URL } from 'node:url'

// Plugin untuk menangani Cloudflare Pages Function (/api/send-push) saat pengujian lokal di Vite dev server
function localPushApiPlugin() {
  return {
    name: 'local-push-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url?.startsWith('/api/send-push') && req.method === 'POST') {
          let bodyStr = '';
          req.on('data', chunk => { bodyStr += chunk; });
          req.on('end', async () => {
            try {
              const { onRequestPost } = await import('./functions/api/send-push.js');
              const host = req.headers.host || 'localhost:5173';
              const webReq = new Request(`http://${host}/api/send-push`, {
                method: 'POST',
                headers: {
                  'Content-Type': req.headers['content-type'] || 'application/json',
                },
                body: bodyStr
              });
              const webRes = await onRequestPost({ request: webReq, env: process.env });
              res.statusCode = webRes.status;
              webRes.headers.forEach((val, key) => res.setHeader(key, val));
              const resBody = await webRes.text();
              res.end(resBody);
            } catch (err) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: err.message }));
            }
          });
          return;
        }
        next();
      });
    }
  };
}

// https://vite.dev/config/
export default defineConfig({
  base: "/",
  plugins: [
    {
      enforce: 'pre',
      ...mdx({
        providerImportSource: '@mdx-js/react',
        remarkPlugins: [remarkGfm, remarkFrontmatter, [remarkMdxFrontmatter, { name: 'frontmatter' }]]
      })
    },
    react(),
    localPushApiPlugin()
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react') || id.includes('react-dom') || id.includes('react-router-dom')) {
              return 'vendor-react';
            }
            if (id.includes('@supabase')) {
              return 'vendor-supabase';
            }
            if (id.includes('lucide-react')) {
              return 'vendor-icons';
            }
            if (id.includes('react-joyride')) {
              return 'vendor-joyride';
            }
            if (id.includes('xlsx')) {
              return 'vendor-excel';
            }
            if (id.includes('mermaid') || id.includes('cytoscape') || id.includes('katex') || id.includes('d3')) {
              return 'vendor-diagram';
            }
            if (id.includes('remark') || id.includes('@mdx-js') || id.includes('react-markdown')) {
              return 'vendor-markdown';
            }
            if (id.includes('@radix-ui') || id.includes('clsx') || id.includes('tailwind-merge') || id.includes('class-variance-authority')) {
              return 'vendor-ui';
            }
            if (id.includes(`${'/'}three${'/'}`) || id.includes('\\three\\')) {
              return 'vendor-three';
            }
          }
        }
      }
    }
  }
})
