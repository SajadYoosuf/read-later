import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react(), {
    name: 'app-shell-assets',
    apply: 'build',
    generateBundle(_options, bundle) {
      const assets = Object.keys(bundle).filter(name => /\.(js|css)$/.test(name)).map(name => `/${name}`)
      this.emitFile({ type: 'asset', fileName: 'app-shell-assets.json', source: JSON.stringify(assets) })
    },
  }],
})
