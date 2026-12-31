---
paths:
  - '/wrangler.jsonc'
  - '/.dev.vars.example'
  - 'src/{environment,index,logger}.ts'
  - 'src/enphase/gateway.ts'
  - '/README.md'
---

# The deployment

The record is `.claude/decisions/deployment.md`. Nothing is deployed yet:
it lists what the first deployment has to verify.

- `wrangler.jsonc` is public. It names one thing of the account it is
  deployed to: the id of the gateway's VPC Service, which Cloudflare takes
  by id alone. The id is no secret. Everything else a deployment sets is a
  secret.
- The service id stands in both `vpc_services`, the deployment's and the
  one of `env.dev`. On `main` it is the owner's own, not a placeholder: it
  is there so that a build from `main` can bind their gateway. A copy
  writes its own over it.
- A required secret stands in both lists, `secrets.required` and the one of
  `env.dev`. wrangler hands a local Worker the names of that second list
  and no other, and refuses to deploy while one of the first is missing.
- The gateway is reached through the `GATEWAY` binding and no other way.
  The service decides where a request goes: the host the code writes is
  what the gateway reads as `Host`, and routes nothing.
- The service does not check the gateway's certificate, which the gateway
  signs itself. The token crosses the home network under that
  certificate.
- The store carries no id. After a first deploy from a terminal, wrangler
  writes the id into the file: that line is the deployer's to keep or
  remove.
- One address: `workers_dev` on, `preview_urls` off. A preview would keep a
  replaced version reachable, with the same secrets.
- `MCP_RESOURCE` is the deployed address, exactly. Access tokens are bound
  to it.
- `limits.cpu_ms` is the sibling's figure, not a measure of this
  connector. Measure on the deployed Worker before moving it. A limit
  needs the Workers Paid plan.
- The logs keep failures only.
- `npm run dev` reads the real gateway: a VPC Service has no local
  stand-in.
