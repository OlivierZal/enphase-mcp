import { library } from '@olivierzal/configs/eslint'
import { type Config, defineConfig } from 'eslint/config'

const config: Config[] = defineConfig([
  // `.wrangler/` holds the local runtime's state; the Worker's
  // environment types are generated (`npm run generate`); `local/` is
  // the owner's own, which git ignores too.
  {
    ignores: ['.wrangler/', 'coverage/', 'local/', 'worker-configuration.d.ts'],
  },
  ...library({
    // The Workers runtime loads the module `wrangler.jsonc` names as
    // `main` by its path.
    entryPointFiles: ['src/index.ts'],
    wireNamingEntries: [
      // The Worker's environment: bindings, variables and secrets are
      // named in UPPER_SNAKE, as wrangler and the OAuth provider
      // (`OAUTH_PROVIDER`) spell them.
      {
        filter: { match: true, regex: '^[A-Z][A-Z0-9]*(_[A-Z0-9]+)+$' },
        format: null,
        selector: 'typeProperty',
      },
      // The OAuth 2.0 and PKCE parameters GitHub reads (`client_id`,
      // `code_verifier`), the protected-resource metadata of RFC 9728
      // (`resource_name`), and the gateway's own names for what it
      // measures (`agg_p_mw`, `enc_agg_energy`).
      {
        filter: { match: true, regex: '^[a-z][a-z0-9]*(_[a-z0-9]+)+$' },
        format: null,
        selector: 'objectLiteralProperty',
      },
    ],
    // The modules that speak a vocabulary of someone else's; the strict
    // core holds everywhere else.
    wireNamingFiles: [
      'src/enphase/live-status.ts',
      'src/environment.ts',
      'src/github.ts',
      'src/index.ts',
    ],
  }),
  {
    // `cloudflare:workers` is a module of the Workers runtime, with no
    // path on disk: what `import-x/core-modules` is for.
    settings: { 'import-x/core-modules': ['cloudflare:workers'] },
  },
  {
    // A Worker is its module's default export: the runtime calls it.
    files: ['src/index.ts'],
    rules: { 'import-x/no-default-export': 'off' },
  },
  {
    // `console` is the Workers runtime's only log sink. This module is
    // where the connector's failure lines are bound to it; `console.log`
    // stays refused here as everywhere.
    files: ['src/logger.ts'],
    rules: { 'no-console': ['error', { allow: ['error'] }] },
  },
  {
    // A Worker is deployed, never imported: its manifest publishes no
    // types.
    files: ['package.json'],
    rules: { 'package-json/require-types': 'off' },
  },
])

export default config
