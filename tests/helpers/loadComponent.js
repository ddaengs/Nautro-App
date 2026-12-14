import path from 'node:path'
import { pathToFileURL } from 'node:url'

const root = process.cwd()
const viteEntry = pathToFileURL(path.join(root, 'node_modules/vite/dist/node/index.js')).href

/**
 * Render a React component to static HTML using one Vite SSR module graph.
 * Props must be JSON-serializable; callbacks are replaced by no-ops via FN.
 */
export async function renderComponentToStaticMarkup({
  modulePath,
  exportName = 'default',
  props = {},
}) {
  const { createServer } = await import(viteEntry)
  const server = await createServer({
    configFile: false,
    root,
    server: { middlewareMode: true, hmr: false, watch: null, ws: false },
    appType: 'custom',
    logLevel: 'error',
    optimizeDeps: { noDiscovery: true, include: [] },
    plugins: [
      {
        name: 'mock-supabase',
        enforce: 'pre',
        resolveId(id) {
          if (id === '/src/lib/supabase.js' || id === './supabase.js' || id.endsWith('/lib/supabase.js')) {
            return '\0mock-supabase'
          }
          if (id === '\0render-entry') return id
        },
        load(id) {
          if (id === '\0mock-supabase') {
            return `export const isSupabaseConfigured = false;
export const supabase = null;
export const supabaseUrl = 'https://example.supabase.co';
export const supabaseAnonKey = 'test-anon-key';`
          }
          if (id === '\0render-entry') {
            const propsJson = JSON.stringify(props)
            return `
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MantineProvider } from '@mantine/core'
import { theme } from '/src/theme.js'
import * as mod from ${JSON.stringify(modulePath)}

globalThis.React = React
const Component = mod[${JSON.stringify(exportName)}]
const rawProps = ${propsJson}
function revive(value) {
  if (value === '__FN__') return () => {}
  if (Array.isArray(value)) return value.map(revive)
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, revive(v)]))
  }
  return value
}
export const html = renderToStaticMarkup(
  React.createElement(MantineProvider, { theme }, React.createElement(Component, revive(rawProps)))
)
`
          }
        },
      },
    ],
  })

  try {
    const mod = await server.ssrLoadModule('\0render-entry')
    return mod.html
  } finally {
    await server.close()
  }
}

export const FN = '__FN__'
