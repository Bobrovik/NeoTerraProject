import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import type { Connect, Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { intelligenceSourceById } from './src/domain/intelligence-sources'

const require = createRequire(import.meta.url)
const mapLibreWorkerPath = require.resolve('maplibre-gl/dist/maplibre-gl-worker.mjs')
const mapLibreWorkerFile = 'maplibre-gl-worker.cjs'

function mapLibreWorkerSource(): string {
  return readFileSync(mapLibreWorkerPath, 'utf8').replace(/;export\{[^}]+\};/, ';')
}

function serveMapLibreWorker(middlewares: Connect.Server) {
  middlewares.use((request, response, next) => {
    const path = request.url?.split('?')[0]
    if (path !== `/${mapLibreWorkerFile}`) {
      next()
      return
    }
    response.setHeader('Content-Type', 'text/javascript')
    response.end(mapLibreWorkerSource())
  })
}

const intelligenceFetchHeaders = {
  Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, application/json',
  'User-Agent': 'FutureCity/0.1 (research RSS reader; NeoTerraProject)',
}

function intelligenceFeedProxyMiddleware(middlewares: Connect.Server) {
  middlewares.use((request, response, next) => {
    const path = request.url?.split('?')[0] ?? ''
    const match = path.match(/^\/intelligence-feed\/([^/]+)\/?$/)
    if (!match) {
      next()
      return
    }
    const source = intelligenceSourceById(match[1])
    if (!source) {
      response.statusCode = 404
      response.end('Unknown intelligence source')
      return
    }
    void fetch(source.feedUrl, { headers: intelligenceFetchHeaders })
      .then(async (upstream) => {
        response.statusCode = upstream.status
        response.setHeader(
          'Content-Type',
          upstream.headers.get('content-type') ?? (source.kind === 'json' ? 'application/json' : 'application/xml'),
        )
        response.end(Buffer.from(await upstream.arrayBuffer()))
      })
      .catch((error: unknown) => {
        response.statusCode = 502
        response.end(error instanceof Error ? error.message : 'Intelligence proxy failed')
      })
  })
}

function intelligenceFeedProxy(): Plugin {
  return {
    name: 'intelligence-feed-proxy',
    configureServer(server) {
      intelligenceFeedProxyMiddleware(server.middlewares)
    },
    configurePreviewServer(server) {
      intelligenceFeedProxyMiddleware(server.middlewares)
    },
  }
}

function mapLibreWorker(): Plugin {
  return {
    name: 'maplibre-worker',
    configureServer(server) {
      serveMapLibreWorker(server.middlewares)
    },
    configurePreviewServer(server) {
      serveMapLibreWorker(server.middlewares)
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: mapLibreWorkerFile,
        source: mapLibreWorkerSource(),
      })
    },
  }
}

const ucdpProxy = {
  '/ucdp-feed': {
    target: 'https://ucdp.uu.se',
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/ucdp-feed/, ''),
  },
  '/opensky-feed': {
    target: 'https://opensky-network.org',
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/opensky-feed/, '/api'),
  },
  '/world-bank-feed': {
    target: 'https://api.worldbank.org',
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/world-bank-feed/, ''),
  },
  '/noaa-co2-feed': {
    target: 'https://gml.noaa.gov',
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/noaa-co2-feed/, ''),
  },
}

export default defineConfig({
  plugins: [react(), mapLibreWorker(), intelligenceFeedProxy()],
  server: { proxy: ucdpProxy },
  preview: { proxy: ucdpProxy },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
