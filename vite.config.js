import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiHost = env.API_HOST && env.API_HOST !== '0.0.0.0' ? env.API_HOST : '127.0.0.1'

  return {
    plugins: [react()],
    base: '/society-ledger/',
    server: {
      proxy: {
        '/api': `http://${apiHost}:${env.API_PORT || 3001}`,
      },
    },
  }
})
