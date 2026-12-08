// Builds the app against a local stand-in for the Supabase REST API (same URL shapes and filters PostgREST uses) and checks what the
// build writes: sitemap.xml, robots.txt, per-page static HTML and build-info.json. Also checks the failure path.
// Run: node scripts/qa-seo-build.mjs
import { createServer } from 'node:http'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
const run = promisify(execFile)
import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'

let pass = 0, fail = 0
const ok = (n, c, x = '') => { c ? pass++ : fail++; console.log(c ? '  ok  ' : '  FAIL', n, c ? '' : `-> ${x}`) }
const KEY = 'sb_publishable_test_key_123'

const article = (slug, extra = {}) => ({ slug, title: `Title of ${slug}`, summary: `Summary of ${slug} that is a sentence.`, updated_at: '2026-10-02T10:00:00Z', published_at: '2026-10-01T00:00:00Z', language: 'en', status: 'published', ...extra })
const DB = {
  system_settings: [{ key: 'seo', value: { canonicalBase: 'https://safehaven.example/', allowIndexing: true, siteName: 'Calming Corner', googleVerification: 'abcdefgh1234', orgName: 'Calming Corner' } }],
  seo_overrides: [
    { path: '/learn/hidden-by-admin', noindex: true }, { path: '/learn/copy-of-main', canonical_path: '/learn/main-article' },
    { path: '/faq', title: 'Custom "FAQ" title <b>bold</b>', description: 'Custom description', translations: {} },
  ],
  articles: [article('main-article', { category_id: 'c1', body: '## Hello\n\nBody text <script>x</script> [link](/faq).' }), article('copy-of-main'), article('hidden-by-admin'), article('draft-article', { status: 'draft' }), article('../../evil'), article('UPPER'), article('a/b'), article('ur-article', { language: 'ur' })],
  cms_pages: [{ slug: 'privacy-policy', title: 'Privacy Policy', updated_at: '2026-10-01T00:00:00Z', status: 'published' }, { slug: 'terms-of-use', title: 'Terms', status: 'draft' }],
  breathing_exercises: [{ slug: 'box-breathing', title: 'Box breathing', summary: 'Four equal counts.', updated_at: '2026-09-01T00:00:00Z', status: 'published' }, { slug: 'secret', title: 'Unreviewed', summary: 'x', status: 'review' }],
  grounding_exercises: [], wellbeing_exercises: [],
  article_categories: [{ id: 'c1', slug: 'sleep', name: 'Sleep' }, { id: 'c2', slug: 'unused-topic', name: 'Unused' }],
  resource_categories: [{ id: 'rc1', slug: 'crisis-support', name: 'Crisis support' }],
  resources: [
    { id: 'r1aaaa', title: 'Crisis Line', description: 'A <b>helpline</b> & more.', kind: 'helpline', country_code: 'PK', category_id: 'rc1', status: 'published', updated_at: '2026-10-03T00:00:00Z' },
    { id: 'r2bbbb', title: 'Calm App', description: null, kind: 'app', country_code: null, category_id: null, status: 'published' },
    { id: 'r3cccc', title: 'Secret draft resource', description: 'x', kind: 'website', country_code: null, category_id: null, status: 'draft' },
  ],
  faqs: [{ id: 'f1aaaa', question: 'Is this an emergency service?', answer: 'No.\nUse Get help now.', status: 'published' }, { id: 'f2bbbb', question: 'Hidden draft question?', answer: 'x', status: 'draft' }],
  emergency_resources: [{ country_code: 'PK', published: true }, { country_code: 'GB', published: false }],
}
let mode = 'ok', seenKey = null
const server = createServer((req, res) => {
  const u = new URL(req.url, 'http://x'); seenKey = req.headers.apikey
  if (mode === 'down') { res.writeHead(500); return res.end('boom') }
  const m = u.pathname.match(/^\/rest\/v1\/(\w+)$/)
  if (!m || !DB[m[1]] || req.headers.apikey !== KEY) { res.writeHead(404); return res.end('[]') }
  let rows = DB[m[1]]
  for (const [k, v] of u.searchParams) { if (['select', 'limit', 'order'].includes(k)) continue; const [op, val] = [v.slice(0, v.indexOf('.')), v.slice(v.indexOf('.') + 1)]; if (op === 'eq') rows = rows.filter(r => String(r[k]) === val) }
  if (m[1] === 'articles') rows = rows.map(r => ({ category_id: null, body: 'b', ...r }))
  res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(rows))
})
await new Promise(r => server.listen(0, '127.0.0.1', r))
const url = `http://127.0.0.1:${server.address().port}`
// Async on purpose: the local stand-in database lives in this process and must keep answering while the build runs.
const build = async (out, env) => {
  rmSync(out, { recursive: true, force: true })
  return run('npx', ['vite', 'build', '--outDir', out, '--emptyOutDir', '--logLevel', 'warn'], { env: { ...process.env, ...env }, encoding: 'utf8' })
}
const read = (out, f) => readFileSync(join(out, f), 'utf8')

console.log('\nBuild with a reachable database')
{
  const out = '/tmp/claude-0/seo-build-ok'
  await build(out, { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: KEY })
  const sm = read(out, 'sitemap.xml'), locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(x => x[1])
  ok('public key was sent as apikey', seenKey === KEY)
  ok('sitemap lists the published article with lastmod', locs.includes('https://safehaven.example/learn/main-article') && /<lastmod>2026-10-02<\/lastmod>/.test(sm))
  ok('draft and in-review items are absent', !sm.includes('draft-article') && !sm.includes('secret') && !sm.includes('terms-of-use'))
  ok('hostile or malformed slugs are absent', !sm.includes('evil') && !sm.includes('UPPER') && !sm.includes('a/b'))
  ok('admin-noindexed article is absent', !sm.includes('hidden-by-admin'))
  ok('canonical copy is listed once, under the canonical address', !sm.includes('copy-of-main') && locs.filter(l => l.endsWith('/learn/main-article')).length === 1)
  ok('policy page and published calm tool are listed', locs.includes('https://safehaven.example/p/privacy-policy') && locs.includes('https://safehaven.example/calm/breathing/box-breathing'))
  ok('no private route and no search page', !locs.some(l => /\/(admin|dashboard|journal|mood|sign-in|sign-up|search|chat|safeguarding|professional-help\/p)/.test(l)))
  ok('no duplicate addresses; all absolute https', new Set(locs).size === locs.length && locs.every(l => l.startsWith('https://safehaven.example')))
  ok('trailing slash in the setting did not double up', !sm.includes('example//'))
  const robots = read(out, 'robots.txt')
  ok('robots.txt points at the sitemap and blocks private areas', robots.includes('Sitemap: https://safehaven.example/sitemap.xml') && robots.includes('Disallow: /admin') && !/Disallow: \/learn|Disallow: \/get-help/.test(robots))
  ok('static page for the article has its own head', (() => { const h = read(out, 'learn/main-article/index.html'); return h.includes('<title data-seo>Title of main-article | Calming Corner</title>') && h.includes('rel="canonical" href="https://safehaven.example/learn/main-article"') && h.includes('"@type":"Article"') && h.includes('google-site-verification') })())
  ok('exactly one title and one description in each static page', ['learn/main-article', 'get-help', 'faq'].every(p => { const h = read(out, `${p}/index.html`); return (h.match(/<title/g) ?? []).length === 1 && (h.match(/name="description"/g) ?? []).length === 1 })
  )
  ok('admin override is applied and HTML-escaped in the static page', (() => { const h = read(out, 'faq/index.html'); return h.includes('Custom &quot;FAQ&quot; title &lt;b&gt;bold&lt;/b&gt;') && !h.includes('<b>bold') })())
  ok('Urdu article is marked with the Urdu locale', read(out, 'learn/ur-article/index.html').includes('content="ur_PK"'))
  ok('home page head was injected into index.html with WebSite + Organization', (() => { const h = read(out, 'index.html'); return h.includes('"@type":"WebSite"') && h.includes('"@type":"Organization"') && (h.match(/<title/g) ?? []).length === 1 })())
  ok('no draft/hostile/noindex page was written', !existsSync(join(out, 'learn/draft-article')) && !existsSync(join(out, 'learn/hidden-by-admin')) && !existsSync(join(out, 'learn/copy-of-main')) && !existsSync('/tmp/claude-0/evil'))
  ok('nothing was written outside the output folder', !readdirSync('/tmp/claude-0').includes('evil'))
  ok('every resource, question, topic and country has its own address in the sitemap', ['/resources/crisis-line', '/resources/calm-app', '/resources/topic/crisis-support', '/learn/topic/sleep', '/faq/is-this-an-emergency-service', '/get-help/pakistan'].every(x => locs.includes('https://safehaven.example' + x)))
  ok('drafts, empty topics and countries without published numbers get no address', !sm.includes('secret-draft') && !sm.includes('hidden-draft') && !sm.includes('unused-topic') && !sm.includes('united-kingdom'))
  ok('each of those has a static page with its own head and body', ['resources/crisis-line', 'resources/topic/crisis-support', 'learn/topic/sleep', 'faq/is-this-an-emergency-service', 'get-help/pakistan'].every(p => { const h = read(out, `${p}/index.html`); return h.includes('rel="canonical"') && h.includes('<main data-prerender') && h.includes('<h1>') && (h.match(/<title/g) ?? []).length === 1 }))
  ok('resource text is escaped in the static page', (() => { const h = read(out, 'resources/crisis-line/index.html'); return !h.includes('<b>helpline') && h.includes('&lt;b&gt;helpline') })())
  ok('article body is in the static page, script is escaped, internal link kept', (() => { const h = read(out, 'learn/main-article/index.html'); return h.includes('<h3>Hello</h3>') && !h.includes('<script>x') && h.includes('<a href="/faq">link</a>') })())
  ok('FAQ page carries FAQPage structured data', read(out, 'faq/is-this-an-emergency-service/index.html').includes('"@type":"FAQPage"'))
  ok('country page has no phone numbers copied in', !/\d{4,}/.test(read(out, 'get-help/pakistan/index.html').replace(/<head>[\s\S]*<\/head>/, '').replace(/<script[\s\S]*?<\/script>/g, '')))
  ok('the app mount point and script are still present', (() => { const h = read(out, 'resources/crisis-line/index.html'); return h.includes('<div id="root"><main') && /<script type="module"[^>]*src="\/assets\//.test(h) })())
  const bi = JSON.parse(read(out, 'build-info.json'))
  ok('build-info records the database source and counts', bi.seo.dataSource === 'database' && bi.seo.sitemapWritten && bi.seo.sitemapUrls === locs.length && bi.seo.prerenderedPages > 10 && bi.seo.pagesByKind.resource === 2 && bi.seo.pagesByKind.faq === 1, JSON.stringify(bi.seo))
  const sw = read(out, 'sw.js')
  const precached = [...sw.matchAll(/url:"([^"]+)"/g)].map(m => m[1])
  ok('service worker precaches only the app shell and assets (no static page copies, sitemap, robots or build info)', precached.length > 5 && precached.every(u => u === 'index.html' || !/(^|\/)index\.html$|sitemap|robots|build-info/.test(u)) && !precached.some(u => /^(learn|resources|faq|get-help)\//.test(u)))
}

console.log('\nBuild when the database is unreachable')
{
  mode = 'down'; const out = '/tmp/claude-0/seo-build-down'
  let err = null; try { await build(out, { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: KEY, SEO_SITE_URL: 'https://safehaven.example' }) } catch (e) { err = e }
  ok('the build still succeeds', !err, err?.message)
  const bi = JSON.parse(read(out, 'build-info.json'))
  ok('falls back to the built-in page list and records why', bi.seo.dataSource === 'built-in' && /HTTP 500/.test(bi.seo.error ?? ''), JSON.stringify(bi.seo))
  ok('sitemap still produced from SEO_SITE_URL with built-in pages only', existsSync(join(out, 'sitemap.xml')) && !read(out, 'sitemap.xml').includes('/learn/main-article'))
  mode = 'ok'
}

console.log('\nBuild with indexing switched off')
{
  DB.system_settings[0].value.allowIndexing = false; const out = '/tmp/claude-0/seo-build-off'
  await build(out, { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: KEY })
  ok('no sitemap, robots.txt disallows everything', !existsSync(join(out, 'sitemap.xml')) && read(out, 'robots.txt').includes('Disallow: /') && !read(out, 'robots.txt').includes('Sitemap'))
  ok('no static page copies are produced', !existsSync(join(out, 'get-help')))
  ok('the app shell itself carries noindex,nofollow (and one title)', (() => { const h = read(out, 'index.html'); return h.includes('name="robots" content="noindex,nofollow"') && (h.match(/<title/g) ?? []).length === 1 })())
  DB.system_settings[0].value.allowIndexing = true
}

console.log('\nBuild with no canonical base anywhere')
{
  DB.system_settings[0].value.canonicalBase = ''; const out = '/tmp/claude-0/seo-build-nobase'
  await build(out, { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: KEY })
  ok('no sitemap (cannot make absolute URLs) and the reason is recorded', !existsSync(join(out, 'sitemap.xml')) && /Canonical base/.test(JSON.parse(read(out, 'build-info.json')).seo.sitemapSkippedReason ?? ''))
  ok('no canonical links or structured data are invented', !read(out, 'get-help/index.html').includes('rel="canonical"') && !read(out, 'get-help/index.html').includes('ld+json'))
}
server.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0)
