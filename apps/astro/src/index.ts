import type { AstroIntegration } from 'astro'
import type { OximImageServiceConfig } from './types'

export type { OximImageServiceConfig } from './types'

export const Oxim = (config: OximImageServiceConfig = {}): AstroIntegration => ({
  name: '@oxim/astro',
  hooks: {
    'astro:config:setup'({ updateConfig }) {
      updateConfig({
        image: {
          service: {
            entrypoint: '@oxim/astro/service',
            config,
          },
        },
      })
    },
  },
})
