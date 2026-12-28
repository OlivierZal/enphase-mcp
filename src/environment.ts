import type { OAuthHelpers } from '@cloudflare/workers-oauth-provider'

/**
 * The environment as the OAuth provider hands it to its handlers: what
 * `wrangler types` derives from `wrangler.jsonc`, the provider's own
 * helpers added.
 */
export interface HandlerEnvironment extends Cloudflare.Env {
  readonly OAUTH_PROVIDER: OAuthHelpers
}
