import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const nonBlockingAppStyles = {
  name: 'non-blocking-app-styles',
  transformIndexHtml: {
    order: 'post' as const,
    handler(html: string) {
      return html.replace(
        /<link rel="stylesheet" crossorigin href="([^"]+)">/g,
        (_link, href: string) => `<link rel="preload" as="style" crossorigin href="${href}" onload="this.onload=null;this.rel='stylesheet'"><noscript><link rel="stylesheet" crossorigin href="${href}"></noscript>`,
      )
    },
  },
}

export default defineConfig({
  plugins: [react(), nonBlockingAppStyles],
})
