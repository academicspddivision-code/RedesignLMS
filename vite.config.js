import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const spaHotFile = path.resolve(__dirname, 'ruang_anagata/public/spa.hot')

function spaHotPlugin() {
  const removeHotFile = () => {
    try {
      if (fs.existsSync(spaHotFile)) {
        fs.unlinkSync(spaHotFile)
      }
    } catch {
      // Ignore cleanup errors on exit.
    }
  }

  return {
    name: 'lms-spa-hot-file',
    apply: 'serve',
    configureServer(server) {
      server.httpServer?.once('listening', () => {
        const address = server.httpServer?.address()
        const port = typeof address === 'object' && address ? address.port : 5173
        const url = `http://localhost:${port}`
        fs.mkdirSync(path.dirname(spaHotFile), { recursive: true })
        fs.writeFileSync(spaHotFile, url)
      })

      server.httpServer?.once('close', removeHotFile)
      process.once('exit', removeHotFile)
      process.once('SIGINT', () => {
        removeHotFile()
        process.exit()
      })
      process.once('SIGTERM', () => {
        removeHotFile()
        process.exit()
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backendUrl = env.VITE_BACKEND_URL || 'http://127.0.0.1:8000'

  // /app/* is not listed: Vite serves index.html for it (SPA fallback), so every page can be
  // opened or refreshed without Laravel. The session comes from /api/v1/me.
  const proxyTargets = [
    // Blade dashboard pages, except /dashboard/guru/* and /dashboard/admin/* which are React pages.
    '^/dashboard(?!/(?:guru|admin)(?:/|\\?|$))(?:/|\\?|$)',
    '/spa',
    '/api',
    '/storage',
    '/login',
    '/logout',
    '/register',
    '/forgot-password',
    '/reset-password',
    '/verify-email',
    '/email',
    '/admin',
    '/Karyawan',
    '/peserta',
    '/mentor',
    '/sekolah',
    // Static files of the Blade pages (ruang_anagata/public): theme CSS/JS, Laravel's own
    // Vite build, images. Without these the Blade pages opened via :5173 have no styling.
    '/assets',
    '/asset',
    '/build',
    '/invoice-paud',
    '/koding_ka25',
    '/rekap-nilai',
    '/favicon.ico',
  ]

  // /assets/* also exists in this repo (assets/background.webp, ...) for the React app:
  // a file that is here is served by Vite, everything else goes to Laravel.
  const serveLocalFile = (req) => {
    const urlPath = decodeURIComponent((req.url || '').split('?')[0])
    const file = path.join(__dirname, urlPath)
    if (file.startsWith(__dirname + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()) {
      return req.url
    }
    return undefined
  }

  const proxy = Object.fromEntries(
    proxyTargets.map((targetPath) => [
      targetPath,
      {
        target: backendUrl,
        // Keep the browser's Host (localhost:5173): Laravel builds redirect URLs from it,
        // so after login it stays on this origin and keeps the session cookie.
        changeOrigin: false,
        secure: false,
        ...(targetPath === '/assets' ? { bypass: serveLocalFile } : {}),
      },
    ])
  )

  // Standalone build for Vercel: `vite build --mode vercel` (npm run build:vercel).
  // Vercel also sets VERCEL=1, so a plain `npm run build` there takes this path too.
  // Locally, `npm run build` keeps building into Laravel's public/spa.
  const isVercelBuild = command === 'build' && (mode === 'vercel' || process.env.VERCEL === '1')

  const build = isVercelBuild
    ? {
        // index.html is the entry, so dist/index.html exists for Vercel to serve.
        outDir: 'dist',
        emptyOutDir: true,
      }
    : {
        outDir: 'ruang_anagata/public/spa',
        emptyOutDir: true,
        manifest: 'manifest.json',
        rollupOptions: {
          input: 'src/main.jsx',
        },
      }

  return {
    base: command === 'build' && !isVercelBuild ? '/spa/' : '/',
    plugins: [
      react(),
      tailwindcss(),
      spaHotPlugin(),
    ],
    build,
    server: {
      host: 'localhost',
      port: 5173,
      // When the SPA is opened through Laravel (http://127.0.0.1:8000/app), imported
      // assets (logos, images) must still be fetched from this dev server.
      origin: 'http://localhost:5173',
      proxy,
    },
  }
})
