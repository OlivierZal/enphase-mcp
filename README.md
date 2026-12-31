# Enphase connector for Claude

A connector that lets Claude read what your Enphase solar system does
now, straight from the IQ Gateway in your home: in a conversation, or from
a Claude widget on your iPhone.

You deploy it yourself, on your own Cloudflare account. It reads and
changes nothing, the gateway's token stays there, and only you can sign in
to it.

[![License](https://img.shields.io/github/license/OlivierZal/enphase-mcp)](LICENSE)
[![Node](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FOlivierZal%2Fenphase-mcp%2Fmain%2Fpackage.json&query=%24.engines.node&label=node&color=brightgreen)](package.json)
[![CI](https://img.shields.io/github/actions/workflow/status/OlivierZal/enphase-mcp/ci.yml?branch=main&label=CI)](https://github.com/OlivierZal/enphase-mcp/actions/workflows/ci.yml)
[![CodeQL](https://github.com/OlivierZal/enphase-mcp/actions/workflows/github-code-scanning/codeql/badge.svg?branch=main)](https://github.com/OlivierZal/enphase-mcp/security/code-scanning)

[![Quality Gate](https://sonarcloud.io/api/project_badges/measure?project=OlivierZal_enphase-mcp&metric=alert_status)](https://sonarcloud.io/dashboard?id=OlivierZal_enphase-mcp)
[![Test coverage](https://sonarcloud.io/api/project_badges/measure?project=OlivierZal_enphase-mcp&metric=coverage)](https://sonarcloud.io/component_measures?id=OlivierZal_enphase-mcp&metric=coverage)

## What Claude can do with it

| Tool              | What it does                                                                                                                                                                                                 |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `get_live_status` | Reads what the system does now: the power the solar panels produce, the power the home uses, the power drawn from the grid or sent to it, the power the battery takes or gives, and how full the battery is. |

Powers are whole watts. The battery's charge is a percentage, and the
energy it holds is in watt-hours.

Each flow is told by its direction, so no number has a sign to remember:
the grid reads as `importingWatts` or `exportingWatts`, the battery as
`chargingWatts` or `dischargingWatts`, and the direction that does not
hold reads 0.

The tool answers the moment, not the day: it gives no daily totals. It
takes no input and changes nothing on the system.

The connector was built on one system: an IQ Gateway on firmware 8.3, with
production and consumption meters and one IQ Battery. No other layout was
tried.

## What you need

- A Cloudflare account on the **Workers Paid** plan. The connector caps
  the CPU time a call may cost, which the free plan does not allow.
- A machine in your home that stays on, on the same network as the
  gateway. It runs `cloudflared`, Cloudflare's tunnel, which is how the
  connector reaches the gateway.
- A GitHub account. It is how you prove who you are to the connector.
- An Enphase system whose IQ Gateway asks for a token, and the Enphase
  account that owns it.
- Node.js 22 (22.23 or later), 24 (24.18 or later) or 26 (26.4 or later).
- A GitHub token that can read packages, in `NODE_AUTH_TOKEN`: the shared
  configuration this connector is built with is published to GitHub
  Packages.

## Set it up

Everything below is done once. What is yours is given to Cloudflare as
secrets, but for one value, which goes into `wrangler.jsonc`. Replace
`<subdomain>` with your account's `workers.dev` subdomain: the Cloudflare
dashboard shows it on the **Workers & Pages** page, under **Subdomain**.
Run every command from the connector's folder: wrangler reads the Worker's
name there.

1. Install, with your GitHub token in `NODE_AUTH_TOKEN`, and sign in to
   Cloudflare.

   ```sh title="install"
   npm ci
   npx wrangler login
   ```

2. Give the gateway an address that does not change: reserve one for it in
   your router. The steps below name the gateway by that address.

3. Open a tunnel from your home to Cloudflare. In the Cloudflare
   dashboard, open **Workers VPC**, then the **Tunnels** tab, and select
   **Create**. Name the tunnel, save it, choose the system of the machine
   that stays on at home, and run on that machine the commands the page
   shows: they install `cloudflared` as a service, which starts with the
   machine. The page says when the tunnel is connected. Note the tunnel's
   id.

4. Tell Cloudflare where the gateway is, behind that tunnel.

   ```sh title="service"
   npx wrangler vpc service create enphase-gateway --type http --tunnel-id <tunnel id> --ipv4 <gateway address> --https-port 443 --cert-verification-mode disabled
   ```

   The gateway signs its own certificate, which nobody can check: the last
   option says so. The command prints the id of the service it created.
   Write that id into `wrangler.jsonc`, over the one on its two
   `service_id` lines: the id that ships there is the repository owner's,
   and opens nothing outside their account. Yours is no secret either.

5. Create a GitHub OAuth app (GitHub, **Settings**, **Developer
   settings**, **OAuth Apps**, **New OAuth App**):
   - Homepage URL: `https://enphase-mcp.<subdomain>.workers.dev`
   - Redirect URI (named Authorization callback URL on older forms):
     `https://enphase-mcp.<subdomain>.workers.dev/callback`
   - Leave the boxes below it unticked: wildcard matching, device flow
     and expiring user tokens.

   Then generate a client secret for it: GitHub shows it once. The app's
   page shows its Client ID, which goes in `GITHUB_CLIENT_ID`.

6. Get the gateway's token. Sign in at `https://entrez.enphaseenergy.com`
   with the Enphase account that owns the system, choose the system and
   its gateway, and create the access token. Enphase issues it for one
   year.

7. Give the connector its secrets. Each command asks for the value and
   stores it at Cloudflare: nothing is written to a file. The first one
   offers to create the Worker: accept. `--env=""` names the deployment
   itself: the project also holds a `dev` environment, for running the
   connector on your machine, which these commands must not touch.

   ```sh title="secrets"
   npx wrangler secret put GITHUB_CLIENT_ID --env=""
   npx wrangler secret put GITHUB_CLIENT_SECRET --env=""
   npx wrangler secret put ALLOWED_GITHUB_USER_ID --env=""
   npx wrangler secret put MCP_RESOURCE --env=""
   npx wrangler secret put GATEWAY_TOKEN --env=""
   ```

   - `ALLOWED_GITHUB_USER_ID` is the numeric id of your GitHub account
     (`gh api user --jq .id`). No other account can sign in.
   - `MCP_RESOURCE` is `https://enphase-mcp.<subdomain>.workers.dev/mcp`:
     the connector's address exactly as you will type it into Claude.
   - `GATEWAY_TOKEN` is the token of step 6.

   A value typed wrong is corrected by running its command again. The
   dashboard can do it too (the Worker's **Settings**, **Variables and
   Secrets**): keep the type **Secret** there, as a value of the type
   **Text** is shown to anyone with access to the dashboard and is removed
   by the next deploy.

8. Deploy. The first deploy creates the store the connector keeps its
   sign-ins in.

   ```sh title="deploy"
   npm run deploy
   ```

   Wrangler then writes the id of that store into `wrangler.jsonc`. You
   can keep that line or remove it: later deploys find the store either
   way.

## Let Cloudflare deploy it (optional)

Cloudflare can deploy the connector by itself each time the `main` branch
of your own GitHub copy changes. That copy must hold your service id in
its `wrangler.jsonc`. In the dashboard, open the Worker, then
**Settings**, **Build**, and connect your repository:

- **Build variables and secrets**: add `NODE_AUTH_TOKEN`, marked as a
  secret, with your GitHub token. The Worker's own **Variables and
  Secrets** is another section: a token put there reaches the connector,
  not the build.
- **Build configuration**: `npm run deploy` as the deploy command, and no
  build command.
- **Branch control**: `main`, with **Enable Preview Builds** unticked.
- **API token**: the token Cloudflare creates for builds cannot bind the
  gateway's service. Add the permission **Connectivity Directory Bind** to
  it, under your profile's **API Tokens**: without it, a build ends on
  error 10196.

Every change to `main` then goes live without you, the updates of its
dependencies included. Should the GitHub token expire or be deleted,
builds fail and the connector goes on running as it is: put a new token in
its place, then retry the last build.

## Connect it to Claude

In Claude, open the connectors page (`claude.ai/customize/connectors`),
choose **Add custom connector**, and enter
`https://enphase-mcp.<subdomain>.workers.dev/mcp`.

Claude then sends you to the connector, which asks whether Claude may read
your system, and to GitHub, where you sign in. Once back in Claude, the
tool is available: ask what your solar panels produce now. The connector
asks again each time an app signs in.

## Good to know

- The gateway's token ends. Every answer says how many whole days it
  still holds (`gatewayTokenDaysLeft`). Once it has ended, the tool says
  so and reads nothing: create a new one as in step 6, and give it to the
  connector with `npx wrangler secret put GATEWAY_TOKEN --env=""`.
- When the gateway cannot be read, the tool says why and gives no figure:
  the tunnel or the gateway is out of reach, the gateway did not answer in
  time, its figures stand still, it refused the token, or it gave an
  answer the connector cannot read. None of these means the system is
  gone.
- An answer takes a little over a second: the gateway is read twice, a
  second apart, and the connector only tells figures the gateway is
  renewing.
- The gateway is out of reach while the machine that runs the tunnel is
  off or asleep.
- A gateway is reported to stop answering for a moment each day, shortly
  after 23:00 local time (the pyenphase project documents it). A call made
  then gives no figure, and says why.
- If the gateway's address changes, give the service the new one: run the
  command of step 4 again, with `update <service id> --name enphase-gateway`
  in place of `create enphase-gateway`. Keep every option: one left out is
  cleared.
- On a system that is not laid out as the one the connector was built on,
  a figure the gateway does not give makes the tool answer that it cannot
  read the gateway, and name what it missed.
- A secret is changed with the same `npx wrangler secret put` command, and
  is used from the next call on.
- If a deploy reports that the store is missing, create it with
  `npx wrangler kv namespace create OAUTH_KV` and add the id it prints to
  the store's line in the first `kv_namespaces` of `wrangler.jsonc`, the
  one outside `env`.
- To stop everything, delete the Worker and its store (the KV namespace
  `enphase-mcp-oauth-kv`) in the Cloudflare dashboard, then the service
  and the tunnel under **Workers VPC**, the OAuth app at GitHub, and
  `cloudflared` on the machine that ran it
  (`sudo cloudflared service uninstall`). A store left behind stops a
  later first deploy, which finds its name taken.

## Disclaimer

This connector is not endorsed, verified or approved by Enphase Energy, Inc. Enphase cannot be held liable for any claims or damages that may occur when using this connector to read Enphase systems.

## License

MIT
