import { cloudflareTest } from '@cloudflare/vitest-plugin'
import { coverageDefaults } from '@olivierzal/configs/vitest-coverage'
import { type ViteUserConfig, defineConfig } from 'vitest/config'

import { TEST_BINDINGS } from './tests/secrets.ts'

// Two suites. `unit` runs on Node and holds the coverage bar: the reading
// of the gateway, over a stand-in for it. `worker` runs inside workerd,
// the runtime the connector is deployed on: the OAuth flow end to end,
// then the tool.
const config: ViteUserConfig = defineConfig({
  test: {
    coverage: {
      ...coverageDefaults,
      include: ['src/enphase/**/*.ts', 'src/github.ts', 'src/props.ts'],
    },
    projects: [
      { test: { include: ['tests/unit/**/*.test.ts'], name: 'unit' } },
      {
        plugins: [
          cloudflareTest({
            miniflare: { bindings: TEST_BINDINGS },
            // The gateway's binding is a VPC Service, which has no local
            // stand-in: left on, the plugin signs in to Cloudflare to
            // reach the real one. Off, the binding is there and refuses
            // every request, and the suite answers in its place.
            remoteBindings: false,
            wrangler: { configPath: './wrangler.jsonc' },
          }),
        ],
        test: { include: ['tests/worker/**/*.test.ts'], name: 'worker' },
      },
    ],
  },
})

export default config
