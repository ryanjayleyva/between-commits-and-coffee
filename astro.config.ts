import { defineConfig, envField, fontProviders } from 'astro/config'
import sitemap from '@astrojs/sitemap'
import { zenbonesCustom } from './src/lib/zenbones-custom.ts'

export default defineConfig({
  env: {
    schema: {
      PUBLIC_CF_ANALYTICS_TOKEN: envField.string({
        context: 'client',
        access: 'public',
        optional: true,
      }),
      GITHUB_TOKEN: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
    },
  },

  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: 'Inter',
      cssVariable: '--font-ui',
      weights: [400, 600],
      styles: ['normal'],
      fallbacks: ['system-ui', 'sans-serif'],
      display: 'optional',
    },
    {
      provider: fontProviders.local(),
      name: 'CaskaydiaMono Nerd Font',
      cssVariable: '--font-mono',
      fallbacks: ['ui-monospace', 'monospace'],
      display: 'optional',
      options: {
        variants: [
          {
            src: ['./src/assets/fonts/caskaydia-mono-regular.woff2'],
            weight: 400,
            style: 'normal',
          },
        ],
      },
    },
  ],

  markdown: {
    shikiConfig: {
      theme: zenbonesCustom,
      langAlias: {
        conf: 'ini',
      },
    },
  },

  site: 'https://rjleyva.com',

  server: {
    port: 3000,
    host: true,
  },

  integrations: [sitemap()],
})
