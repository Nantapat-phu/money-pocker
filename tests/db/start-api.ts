// A small stand-in for a Supabase project, so the signed-in pages can be tested without one:
// PostgREST on a local database, and just enough of the sign-in service to go through "Google".
import { spawn } from 'node:child_process'
import { createHash, createHmac, randomUUID } from 'node:crypto'
import { createServer, type IncomingMessage } from 'node:http'
import pg from 'pg'
import { addressOf, createDatabase } from './setup.ts'

const NAME = 'money_pocker_e2e'
const PORT = 54399
const API_PORT = 54398
const SECRET = 'a-secret-that-only-signs-tokens-in-tests'
const ADMIN = 'local-test-secret'
const YEAR = 365 * 86_400

await createDatabase(NAME)
const db = new pg.Pool({ connectionString: addressOf(NAME) })
await db.query(`do $$ begin
  if to_regrole('authenticator') is null then create role authenticator login noinherit password 'authenticator'; end if;
end $$; grant anon, authenticated, service_role to authenticator;`)

const api = spawn(process.env.POSTGREST ?? 'postgrest', {
  stdio: 'ignore',
  env: {
    ...process.env,
    PGRST_DB_URI: addressOf(NAME).replace(/\/\/[^@]*@/, '//authenticator:authenticator@'),
    PGRST_DB_SCHEMAS: 'public',
    PGRST_DB_ANON_ROLE: 'anon',
    PGRST_JWT_SECRET: SECRET,
    PGRST_SERVER_PORT: String(API_PORT),
    PGRST_LOG_LEVEL: 'crit',
  },
})
api.on('exit', (code) => process.exit(code ?? 1))
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => api.kill())

const encode = (value: object | Buffer) => (Buffer.isBuffer(value) ? value : Buffer.from(JSON.stringify(value))).toString('base64url')
const sign = (text: string) => encode(createHmac('sha256', SECRET).update(text).digest())
/** The server is nobody, as with Supabase's own secret key. */
function tokenFor(id: string | null, role = 'authenticated') {
  const now = Math.floor(Date.now() / 1000)
  const content = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ ...(id && { sub: id }), role, aud: 'authenticated', iat: now, exp: now + YEAR })}`
  return `${content}.${sign(content)}`
}
function idIn(token = '') {
  const [head, body, signature] = token.split('.')
  return body && sign(`${head}.${body}`) === signature ? (JSON.parse(Buffer.from(body, 'base64url').toString()).sub as string) : null
}
async function userOf(id: string | null) {
  const { rows } = await db.query('select id, email, raw_user_meta_data as user_metadata from auth.users where id = $1', [id])
  return rows[0] ? { ...rows[0], aud: 'authenticated', role: 'authenticated', app_metadata: { provider: 'google' } } : null
}
async function bodyOf(request: IncomingMessage) {
  const parts: Buffer[] = []
  for await (const part of request) parts.push(part)
  return Buffer.concat(parts)
}

/** The photos, by path. Who may reach which one is tested on the database itself. */
const photos = new Map<string, Buffer>()
function storage(method: string, path: string, body: Buffer, token = ''): { status: number; body: object | Buffer } {
  const isMine = (name: string) => token === ADMIN || name.startsWith(`${idIn(token)}/`)
  const json = () => JSON.parse(body.toString()) as { prefix: string; prefixes: string[] }
  const all = [...photos.keys()].filter(isMine)
  if (path === 'list/avatars') return { status: 200, body: all.filter((name) => name.startsWith(json().prefix)).map((name) => ({ name: name.split('/')[1] })) }
  if (method === 'DELETE') return { status: 200, body: json().prefixes.filter((name) => all.includes(name) && photos.delete(name)).map((name) => ({ name })) }
  const name = path.replace('avatars/', '')
  if (method === 'POST' && isMine(name)) photos.set(name, body)
  const photo = isMine(name) && photos.get(name)
  if (!photo) return { status: 400, body: { message: 'Object not found' } }
  return { status: 200, body: method === 'POST' ? { Key: path, Id: name } : photo }
}

createServer(async (request, response) => {
  const url = new URL(request.url!, `http://localhost:${PORT}`)
  const token = request.headers.authorization?.replace('Bearer ', '')
  const answer = (status: number, body?: object) => {
    response.writeHead(status, { 'content-type': 'application/json' }).end(body && JSON.stringify(body))
  }
  const body = await bodyOf(request)

  if (url.pathname.startsWith('/rest/v1/')) {
    // the public key travels as a token too, and PostgREST knows only the tokens of users
    const { authorization, ...headers } = request.headers as Record<string, string>
    const result = await fetch(`http://localhost:${API_PORT}${url.pathname.slice('/rest/v1'.length)}${url.search}`, {
      method: request.method,
      headers: { ...headers, ...(idIn(token) && { authorization: authorization! }), ...(token === ADMIN && { authorization: `Bearer ${tokenFor(null, 'service_role')}` }) },
      body: body.length ? body : undefined,
    })
    response.writeHead(result.status, { 'content-type': result.headers.get('content-type') ?? 'application/json' })
    return response.end(Buffer.from(await result.arrayBuffer()))
  }
  if (url.pathname === '/google') {
    // Google's own page, where the visitor always says yes. A browser stays the same person, as it does at Google.
    const known = /google=([\w-]+)/.exec(request.headers.cookie ?? '')?.[1]
    const id = known ?? randomUUID()
    if (!known) await db.query('insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)', [id, `${id.slice(0, 8)}@example.com`, { full_name: 'Pocker' }])
    const form = `<form method="post" action="${url.searchParams.get('redirect_uri')}"><input name="id_token" value="${id} ${url.searchParams.get('nonce')}"></form><script>document.forms[0].submit()</script>`
    return response.writeHead(200, { 'content-type': 'text/html', 'set-cookie': `google=${id}; Path=/` }).end(form)
  }
  if (url.pathname.startsWith('/storage/v1/object/')) {
    const result = storage(request.method!, url.pathname.slice('/storage/v1/object/'.length), body, token)
    return Buffer.isBuffer(result.body) ? response.writeHead(result.status, { 'content-type': 'image/jpeg' }).end(result.body) : answer(result.status, result.body)
  }
  if (url.pathname.startsWith('/auth/v1/admin/users/') && token === ADMIN) {
    const id = url.pathname.split('/').at(-1)!
    const user = await userOf(id)
    if (request.method === 'DELETE') await db.query('delete from auth.users where id = $1', [id])
    return user ? answer(200, user) : answer(404, { error: 'no such user' })
  }
  switch (url.pathname.replace('/auth/v1/', '')) {
    case 'token': {
      const { id_token, nonce, refresh_token } = JSON.parse(body.toString()) as Record<string, string>
      const [id, hash] = (id_token ?? refresh_token)!.split(' ')
      const isFor = !id_token || hash === createHash('sha256').update(nonce ?? '').digest('hex')
      const user = isFor ? await userOf(id!) : null
      if (!user) return answer(400, { error: 'invalid_grant' })
      return answer(200, { access_token: tokenFor(user.id), refresh_token: user.id, token_type: 'bearer', expires_in: YEAR, user })
    }
    case 'user': {
      const user = await userOf(idIn(token))
      return user ? answer(200, user) : answer(401, { error: 'not signed in' })
    }
    case 'logout':
      return answer(204)
    default:
      return answer(404)
  }
}).listen(PORT)
