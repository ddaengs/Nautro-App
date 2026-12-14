import path from 'node:path'
import { pathToFileURL } from 'node:url'

const root = process.cwd()
const viteEntry = pathToFileURL(path.join(root, 'node_modules/vite/dist/node/index.js')).href

export async function loadDbWithMock({ isSupabaseConfigured = false, supabase = null } = {}) {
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
          if (
            id === '/src/lib/supabase.js' ||
            id === './supabase.js' ||
            id.endsWith('/lib/supabase.js')
          ) {
            return '\0mock-supabase'
          }
        },
        load(id) {
          if (id !== '\0mock-supabase') return
          return `export const isSupabaseConfigured = ${JSON.stringify(isSupabaseConfigured)};
export const supabase = globalThis.__TEST_SUPABASE__;
export const supabaseUrl = 'https://example.supabase.co';
export const supabaseAnonKey = 'test-anon-key';`
        },
      },
    ],
  })

  globalThis.__TEST_SUPABASE__ = supabase
  const mod = await server.ssrLoadModule('/src/lib/db.js')

  return {
    db: mod,
    async close() {
      delete globalThis.__TEST_SUPABASE__
      await server.close()
    },
  }
}
