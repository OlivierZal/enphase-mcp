# Security policy

If you discover a security vulnerability in this connector, please report
it privately via [GitHub security advisories](https://github.com/OlivierZal/enphase-mcp/security/advisories/new)
instead of opening a public issue.

Only the latest commit of `main` receives security updates.

## What this connector is, for triage

Each deployment is one person's own: a Cloudflare Worker that holds the
token of that person's Enphase gateway as a secret, and that reads the
gateway, inside their home network, for whoever it lets in. It is an
OAuth 2.1 authorization server in front of one MCP endpoint, with GitHub
as its only identity. It reaches the gateway through a Cloudflare Tunnel
the person runs at home.

Four consequences for a report:

- **Who gets in is the whole perimeter.** A way to obtain a grant, or to
  call `/mcp`, without being the one GitHub account a deployment allows
  is a vulnerability: around the allow-list, around the consent page
  (skipped, replayed, approved from another site), or through the GitHub
  sign-in (its state, its code, its redirect).
- **The connector reads, and reads one thing.** It sends the gateway
  `GET` requests for the addresses its code names, and nothing else. A
  way to have it write to a gateway, switch something on it, or reach
  another address of the gateway or another host of the home network
  through the tunnel is a vulnerability.
- **Nothing a person owns may leave.** The gateway's token, or the
  Enphase account it names, reaching a log line, an error message
  returned to a client or a response body is a disclosure, not a logging
  bug. So is a serial number of the system.
- **The gateway's certificate is not verified, by design.** A gateway
  signs its own certificate, so the tunnel reaches it without checking
  who answers: a device of the home network that took the gateway's
  address would be handed the token. This is known, and is the place of
  every local reader of a gateway. A way to verify the gateway is a
  welcome contribution rather than a report.
