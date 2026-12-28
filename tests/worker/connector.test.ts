import { env, exports as worker } from 'cloudflare:workers'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

import { toCodeChallenge } from '../../src/github.ts'
import {
  type GatewayScenario,
  type StagedGateway,
  stageGateway,
} from '../gateway.ts'
import { TEST_GATEWAY_TOKEN } from '../secrets.ts'

// The connector as a client meets it, inside the runtime it is deployed
// on: discovery, registration, consent, the GitHub sign-in (GitHub itself
// a stand-in), the token, then the tool over the gateway stand-in.

const ORIGIN = 'https://enphase-mcp.example.workers.dev'

const CLIENT_REDIRECT = 'https://client.example/callback'

const VERIFIER = 'client-verifier-of-the-test-suite-0123456789-abcdefghij'

const LIVE_DATA_URL = 'https://envoy.local/ivp/livedata/status'

interface Session {
  readonly cookies: Map<string, string>
}

// A browser's cookie jar, by hand: the consent and the upstream sign-in
// are bound to the browser that began them.
const send = async (
  session: Session,
  path: string,
  init: RequestInit = {},
): Promise<Response> => {
  const headers = new Headers(init.headers)
  if (session.cookies.size > 0) {
    headers.set(
      'Cookie',
      [...session.cookies]
        .map(([name, value]) => `${name}=${value}`)
        .join('; '),
    )
  }
  const response = await worker.default.fetch(
    new Request(new URL(path, ORIGIN), {
      ...init,
      headers,
      redirect: 'manual',
    }),
  )
  for (const cookie of response.headers.getSetCookie()) {
    const [pair = ''] = cookie.split(';', 1)
    const separator = pair.indexOf('=')
    session.cookies.set(pair.slice(0, separator), pair.slice(separator + 1))
  }
  return response
}

const toLocation = (response: Response): URL =>
  new URL(response.headers.get('Location') ?? '')

// The two hosts the sign-in talks to, matched whole: a suffix would take
// `notgithub.com` for GitHub too.
const GITHUB_HOSTS = new Set(['api.github.com', 'github.com'])

// GitHub, reduced to the two answers the sign-in reads, or out of order.
// The Worker asks `fetch` for nothing else: the gateway is reached through
// its binding.
const stageGithub = (githubId: number, isDown = false): void => {
  vi.stubGlobal(
    'fetch',
    async (input: string | Request | URL, init?: RequestInit) => {
      const request = new Request(input, init)
      const { hostname, pathname } = new URL(request.url)
      await Promise.resolve()
      if (isDown && GITHUB_HOSTS.has(hostname)) {
        return new Response('<html>Unicorn!</html>', { status: 503 })
      }
      if (
        hostname === 'github.com' &&
        pathname === '/login/oauth/access_token'
      ) {
        return Response.json({ access_token: 'github-token' })
      }
      if (hostname === 'api.github.com' && pathname === '/user') {
        return Response.json({ id: githubId, login: 'someone' })
      }
      throw new TypeError(`Unexpected request to ${hostname}`)
    },
  )
}

// The gateway behind the Worker's binding: every request the Worker hands
// the binding reaches the stand-in.
const stageBinding = (scenario: GatewayScenario = {}): StagedGateway => {
  const gateway = stageGateway(scenario)
  vi.spyOn(env.GATEWAY, 'fetch').mockImplementation(gateway.fetch)
  return gateway
}

const register = async (session: Session): Promise<string> => {
  const response = await send(session, '/register', {
    body: JSON.stringify({
      client_name: 'Test <client>',
      grant_types: ['authorization_code', 'refresh_token'],
      redirect_uris: [CLIENT_REDIRECT],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
    }),
    headers: { 'Content-Type': 'application/json' },
    method: 'POST',
  })
  const { client_id: clientId } = await response.json<{ client_id: string }>()
  return clientId
}

// Up to the answer GitHub's page would send the browser back with.
const signIn = async (
  session: Session,
  clientId: string,
): Promise<Response> => {
  const authorize = new URLSearchParams({
    client_id: clientId,
    code_challenge: await toCodeChallenge(VERIFIER),
    code_challenge_method: 'S256',
    redirect_uri: CLIENT_REDIRECT,
    resource: env.MCP_RESOURCE,
    response_type: 'code',
    state: 'client-state',
  })
  const page = await send(session, `/authorize?${authorize.toString()}`)
  const html = await page.text()
  const handle = /name="handle" type="hidden" value="(?<handle>[^"]+)"/v.exec(
    html,
  )?.groups?.handle

  expect(html).toContain('Test &lt;client&gt;')
  expect(html).toContain('client.example')
  expect(html).toContain('to read your Enphase system?')

  const approved = await send(session, '/authorize', {
    body: new URLSearchParams({ decision: 'approve', handle: handle ?? '' }),
    method: 'POST',
  })
  const github = toLocation(approved)

  expect(github.origin).toBe('https://github.com')
  expect(github.searchParams.get('code_challenge_method')).toBe('S256')

  return send(
    session,
    `/callback?code=github-code&state=${github.searchParams.get('state') ?? ''}`,
  )
}

const toAccessToken = async (
  session: Session,
  clientId: string,
  code: string,
): Promise<string> => {
  const response = await send(session, '/token', {
    body: new URLSearchParams({
      client_id: clientId,
      code,
      code_verifier: VERIFIER,
      grant_type: 'authorization_code',
      redirect_uri: CLIENT_REDIRECT,
      resource: env.MCP_RESOURCE,
    }),
    method: 'POST',
  })
  const { access_token: accessToken } = await response.json<{
    access_token: string
  }>()
  return accessToken
}

const connect = async (
  scenario: GatewayScenario = {},
): Promise<{
  readonly accessToken: string
  readonly clientId: string
  readonly gateway: StagedGateway
  readonly session: Session
}> => {
  const gateway = stageBinding(scenario)
  stageGithub(4242)
  const session: Session = { cookies: new Map() }
  const clientId = await register(session)
  const back = toLocation(await signIn(session, clientId))

  expect(back.origin + back.pathname).toBe(CLIENT_REDIRECT)
  expect(back.searchParams.get('state')).toBe('client-state')

  return {
    accessToken: await toAccessToken(
      session,
      clientId,
      back.searchParams.get('code') ?? '',
    ),
    clientId,
    gateway,
    session,
  }
}

const answerSchema = z.object({
  error: z.object({ message: z.string() }).optional(),
  result: z.record(z.string(), z.unknown()).optional(),
})

// The hints a tool lists, every one of them: a hint added beside those a
// test names is read too.
const hintedToolSchema = z.object({
  annotations: z.record(z.string(), z.unknown()),
  name: z.string(),
})

// What a client is told of a tool before it calls it: what it takes, and
// what it answers.
const listedToolSchema = z.object({
  description: z.string(),
  inputSchema: z.object({ properties: z.record(z.string(), z.unknown()) }),
  name: z.string(),
  outputSchema: z.unknown(),
})

// A node of the answer's schema as a client lists it: a group of fields,
// or a field.
const listedNodeSchema = z.object({
  additionalProperties: z.unknown().optional(),
  description: z.string().optional(),
  get properties() {
    return z.record(z.string(), listedNodeSchema).optional()
  },
})

type ListedNode = z.infer<typeof listedNodeSchema>

// Every node of an answer's schema, by its path: the groups, then what
// they hold.
const toNodes = (
  { properties = {} }: ListedNode,
  prefix = '',
): (readonly [path: string, node: ListedNode])[] =>
  Object.entries(properties).flatMap(([name, node]) => [
    [`${prefix}${name}`, node] as const,
    ...toNodes(node, `${prefix}${name}.`),
  ])

// One JSON-RPC exchange with the MCP endpoint, whichever way it answers:
// its result, or what it refused the request with.
const exchange = async (
  accessToken: string,
  method: string,
  params: Record<string, unknown> = {},
): Promise<z.infer<typeof answerSchema>> => {
  const response = await worker.default.fetch(
    new Request(`${ORIGIN}/mcp`, {
      body: JSON.stringify({ id: 1, jsonrpc: '2.0', method, params }),
      headers: {
        Accept: 'application/json, text/event-stream',
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'MCP-Protocol-Version': '2025-06-18',
      },
      method: 'POST',
    }),
  )
  const text = await response.text()
  const payload = text.startsWith('{')
    ? text
    : (/^data: (?<json>.+)$/mv.exec(text)?.groups?.json ?? '{}')
  return answerSchema.parse(JSON.parse(payload))
}

const call = async (
  accessToken: string,
  method: string,
  params: Record<string, unknown> = {},
): Promise<Record<string, unknown>> => {
  const { result = {} } = await exchange(accessToken, method, params)
  return result
}

const readLiveStatus = async (
  accessToken: string,
): Promise<Record<string, unknown>> =>
  call(accessToken, 'tools/call', { arguments: {}, name: 'get_live_status' })

// An answer of the binding that breaks as it is read: a fault no gateway
// causes.
const toFaultyResponse = (): Response =>
  Object.defineProperty(new Response(), 'ok', {
    get: (): boolean => {
      throw new TypeError('A fault of the connector')
    },
  })

describe('the connector on its runtime', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('should challenge a request that carries no token, pointing at its metadata', async () => {
    const response = await worker.default.fetch(
      new Request(`${ORIGIN}/mcp`, { body: '{}', method: 'POST' }),
    )

    expect(response.status).toBe(401)
    expect(response.headers.get('WWW-Authenticate')).toContain(
      'resource_metadata=',
    )
  })

  it('should describe itself as the clients of Claude expect', async () => {
    const server = await worker.default.fetch(
      new Request(`${ORIGIN}/.well-known/oauth-authorization-server`),
    )
    const resource = await worker.default.fetch(
      new Request(`${ORIGIN}/.well-known/oauth-protected-resource/mcp`),
    )

    await expect(server.json()).resolves.toMatchObject({
      client_id_metadata_document_supported: true,
      code_challenge_methods_supported: ['S256'],
      registration_endpoint: `${ORIGIN}/register`,
    })
    await expect(resource.json()).resolves.toMatchObject({
      resource: env.MCP_RESOURCE,
      resource_name: 'Enphase',
    })
  })

  it('should let the allowed account in and serve it its one tool, a read', async () => {
    const { accessToken } = await connect()

    const { tools } = await call(accessToken, 'tools/list')

    // Not a partial match, which lets through a hint nobody named.
    expect(z.array(hintedToolSchema).parse(tools)).toStrictEqual([
      {
        annotations: { openWorldHint: true, readOnlyHint: true },
        name: 'get_live_status',
      },
    ])
  })

  // What no tool's description can say is told once, where a client reads
  // it first. It names each tool the server lists: a tool renamed or added
  // without it turns this red.
  it('should tell a client what it is over, naming each of its tools', async () => {
    const { accessToken } = await connect()

    const { instructions } = z
      .object({ instructions: z.string() })
      .parse(
        await call(accessToken, 'initialize', {
          capabilities: {},
          clientInfo: { name: 'a client', version: '1.0.0' },
          protocolVersion: '2025-06-18',
        }),
      )
    const { tools } = await call(accessToken, 'tools/list')
    const names = z
      .array(z.object({ name: z.string() }))
      .parse(tools)
      .map(({ name }) => name)

    expect(names).toHaveLength(1)
    expect(names.filter((name) => !instructions.includes(name))).toStrictEqual(
      [],
    )
  })

  // What a caller reads of a tool is all it knows before it calls: the
  // tool takes nothing, and each figure it answers says what it is, one
  // added without a word turning this red.
  it('should take no input and say what each figure it answers is', async () => {
    const { accessToken } = await connect()

    const { tools } = await call(accessToken, 'tools/list')
    const [tool] = z.array(listedToolSchema).parse(tools)
    const nodes = toNodes(listedNodeSchema.parse(tool?.outputSchema))
    const figures = nodes.filter(
      ([, { properties }]) => properties === undefined,
    )

    expect(tool?.inputSchema.properties).toStrictEqual({})
    expect(figures.map(([path]) => path)).toStrictEqual([
      'battery.chargingWatts',
      'battery.dischargingWatts',
      'battery.percent',
      'battery.storedWattHours',
      'gatewayTokenDaysLeft',
      'grid.exportingWatts',
      'grid.importingWatts',
      'home.consumingWatts',
      'solar.producingWatts',
    ])
    expect(
      figures.filter(([, { description = '' }]) => description.trim() === ''),
    ).toStrictEqual([])
  })

  // A client may check an answer against the tool it listed before the
  // last deployment: a schema closed on its fields, at any level, would
  // then refuse an answer that gained one, and the widgets behind that
  // client with it.
  it('should announce an answer that may gain a field, at every level', async () => {
    const { accessToken } = await connect()

    const { tools } = await call(accessToken, 'tools/list')
    const [tool] = z.array(listedToolSchema).parse(tools)
    const answer = listedNodeSchema.parse(tool?.outputSchema)
    const groups = [
      ['', answer] as const,
      ...toNodes(answer).filter(
        ([, { properties }]) => properties !== undefined,
      ),
    ]

    // Not a partial match, which takes `false` for `{}`.
    expect(
      groups.map(([path, { additionalProperties }]) => [
        path,
        additionalProperties,
      ]),
    ).toStrictEqual([
      ['', {}],
      ['battery', {}],
      ['grid', {}],
      ['home', {}],
      ['solar', {}],
    ])
  })

  // The stand-in's second read sends a little more to the grid than its
  // first: the answer is the read the stamp moved on.
  it('should read the gateway through its binding with plain reads, and log nothing', async () => {
    const { accessToken, gateway } = await connect({
      figures: [{}, { gridMilliwatts: -321_600 }],
    })
    const errors = vi.spyOn(console, 'error').mockReturnValue()

    const { content, isError, structuredContent } =
      await readLiveStatus(accessToken)
    // The days the token of the suites holds go by the clock of the day
    // the suite runs.
    const days: { readonly gatewayTokenDaysLeft: unknown } = {
      gatewayTokenDaysLeft: expect.any(Number),
    }

    expect(structuredContent).toStrictEqual({
      battery: {
        chargingWatts: 600,
        dischargingWatts: 0,
        percent: 64,
        storedWattHours: 3200,
      },
      ...days,
      grid: { exportingWatts: 322, importingWatts: 0 },
      home: { consumingWatts: 579 },
      solar: { producingWatts: 1500 },
    })
    expect(content).toStrictEqual([
      { text: JSON.stringify(structuredContent), type: 'text' },
    ])
    expect(isError).toBeUndefined()
    expect(gateway.requests).toStrictEqual([
      {
        accept: 'application/json',
        authorization: `Bearer ${TEST_GATEWAY_TOKEN}`,
        method: 'GET',
        url: LIVE_DATA_URL,
      },
      {
        accept: 'application/json',
        authorization: `Bearer ${TEST_GATEWAY_TOKEN}`,
        method: 'GET',
        url: LIVE_DATA_URL,
      },
    ])
    expect(errors).not.toHaveBeenCalled()
  })

  it.each([
    [
      'that the gateway is out of reach, not that the system is gone',
      { isOutOfReach: true },
      'The Enphase gateway is out of reach for now: the tunnel to it is down, or the gateway is. Nothing is lost: try again later',
    ],
    [
      'whose move it is when the gateway refuses the token',
      { hasEndedToken: true },
      "The Enphase gateway refused the connector's token: it has ended or was replaced. The owner of the connector has to give it a new one, in the GATEWAY_TOKEN secret",
    ],
    [
      'where an answer it cannot read failed it',
      { isDrifted: true },
      'The Enphase gateway gave an answer the connector cannot read (/ivp/livedata/status: meters.soc, meters.storage)',
    ],
  ])(
    'should say %s, as an error and not a crash, and log it',
    async (_label, scenario, text) => {
      const { accessToken } = await connect(scenario)
      const errors = vi.spyOn(console, 'error').mockReturnValue()

      await expect(readLiveStatus(accessToken)).resolves.toStrictEqual({
        content: [{ text, type: 'text' }],
        isError: true,
      })
      expect(errors.mock.calls).toStrictEqual([
        [
          'The gateway was not read:',
          expect.objectContaining({ message: text }),
        ],
      ])
    },
  )

  // What is not the gateway's doing is the connector's: its words are not
  // a caller's to read.
  it('should tell a fault of its own as a fault and no more', async () => {
    const { accessToken } = await connect()
    vi.spyOn(env.GATEWAY, 'fetch').mockResolvedValue(toFaultyResponse())
    vi.spyOn(console, 'error').mockReturnValue()

    await expect(readLiveStatus(accessToken)).resolves.toStrictEqual({
      content: [
        {
          text: 'The connector failed to read the Enphase gateway',
          type: 'text',
        },
      ],
      isError: true,
    })
  })

  it('should turn any other GitHub account away, no grant stored', async () => {
    stageBinding()
    stageGithub(1)
    const session: Session = { cookies: new Map() }

    const back = toLocation(await signIn(session, await register(session)))
    const { keys } = await env.OAUTH_KV.list({ prefix: 'grant:1:' })

    expect(back.searchParams.get('error')).toBe('access_denied')
    expect(back.searchParams.has('code')).toBe(false)
    expect(keys).toHaveLength(0)
  })

  it('should store its grants under the account it lets in', async () => {
    await connect()

    const { keys } = await env.OAUTH_KV.list({ prefix: 'grant:4242:' })

    expect(keys.length).toBeGreaterThan(0)
  })

  it('should tell the client when GitHub does not complete the sign-in', async () => {
    stageBinding()
    stageGithub(4242, true)
    const session: Session = { cookies: new Map() }

    const back = toLocation(await signIn(session, await register(session)))

    expect(back.origin + back.pathname).toBe(CLIENT_REDIRECT)
    expect(back.searchParams.get('error')).toBe('server_error')
    expect(back.searchParams.has('code')).toBe(false)
  })

  it('should ask for consent again at every sign-in, in the same browser too', async () => {
    const { clientId, session } = await connect()
    const authorize = new URLSearchParams({
      client_id: clientId,
      code_challenge: await toCodeChallenge(VERIFIER),
      code_challenge_method: 'S256',
      redirect_uri: CLIENT_REDIRECT,
      resource: env.MCP_RESOURCE,
      response_type: 'code',
    })

    const page = await send(session, `/authorize?${authorize.toString()}`)

    expect(page.status).toBe(200)
    await expect(page.text()).resolves.toContain('name="handle"')
  })

  it.each([
    ['no body', {}],
    [
      'a body that is no form',
      { body: '{}', headers: { 'Content-Type': 'application/json' } },
    ],
  ])(
    'should refuse a consent posted with %s, not fail on it',
    async (_label, init) => {
      const response = await send({ cookies: new Map() }, '/authorize', {
        ...init,
        method: 'POST',
      })

      expect(response.status).toBe(400)
    },
  )

  it('should send a refused consent back to the client', async () => {
    const session: Session = { cookies: new Map() }
    const authorize = new URLSearchParams({
      client_id: await register(session),
      code_challenge: await toCodeChallenge(VERIFIER),
      code_challenge_method: 'S256',
      redirect_uri: CLIENT_REDIRECT,
      resource: env.MCP_RESOURCE,
      response_type: 'code',
    })
    const page = await send(session, `/authorize?${authorize.toString()}`)
    const handle = /name="handle" type="hidden" value="(?<handle>[^"]+)"/v.exec(
      await page.text(),
    )?.groups?.handle

    const denied = await send(session, '/authorize', {
      body: new URLSearchParams({ decision: 'deny', handle: handle ?? '' }),
      method: 'POST',
    })

    expect(toLocation(denied).searchParams.get('error')).toBe('access_denied')
  })
})
