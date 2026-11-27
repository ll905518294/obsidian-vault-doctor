import { createRequire } from 'node:module'
import { mkdirSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const outDir = join(here, 'output')
mkdirSync(outDir, { recursive: true })

// playwright 解析顺序：PLAYWRIGHT_PKG → PLAYWRIGHT_SKILL_DIR → 本仓库 → 常见技能安装目录
function loadPlaywright() {
  const home = process.env.USERPROFILE || process.env.HOME || ''
  const bases = []
  if (process.env.PLAYWRIGHT_PKG) bases.push(process.env.PLAYWRIGHT_PKG)
  if (process.env.PLAYWRIGHT_SKILL_DIR) bases.push(join(process.env.PLAYWRIGHT_SKILL_DIR, 'package.json'))
  bases.push(join(here, 'package.json'))
  if (home) {
    for (const root of ['.codex/skills', '.claude/skills', '.agents/skills']) {
      for (const name of ['guizang-social-card-skill', 'guizang-social-card-skill-windows']) {
        bases.push(join(home, ...root.split('/'), name, 'package.json'))
      }
    }
  }
  const tried = []
  for (const base of bases) {
    if (!base) continue
    for (const pkg of ['playwright', 'playwright-core']) {
      try {
        return createRequire(base)(pkg)
      } catch (err) {
        tried.push(`${base} → ${pkg}: ${err.code || err.message}`)
      }
    }
  }
  throw new Error(
    '找不到 playwright。请安装到本仓库 node_modules，或设 PLAYWRIGHT_SKILL_DIR 指向含 node_modules/playwright 的目录，' +
    '或设 PLAYWRIGHT_PKG 直接指向该目录下的 package.json。\n尝试过：\n' + tried.join('\n')
  )
}

// 浏览器解析顺序：EDGE_PATH → BROWSER_PATH → Edge 常见安装位置 → PATH
function findEdge() {
  const candidates = []
  if (process.env.EDGE_PATH) candidates.push(process.env.EDGE_PATH)
  if (process.env.BROWSER_PATH) candidates.push(process.env.BROWSER_PATH)
  const relative = join('Microsoft', 'Edge', 'Application', 'msedge.exe')
  for (const key of ['PROGRAMFILES', 'PROGRAMFILES(X86)', 'LOCALAPPDATA']) {
    const base = process.env[key]
    if (base) candidates.push(join(base, relative))
  }
  for (const dir of (process.env.PATH || '').split(';')) {
    if (dir) candidates.push(join(dir, 'msedge.exe'))
  }
  return candidates.find((candidate) => existsSync(candidate)) || null
}

const { chromium } = loadPlaywright()
const edge = findEdge()
if (!edge) console.warn('未找到 Edge，改用 playwright 自带的 chromium')

const browser = await chromium.launch({
  ...(edge ? { executablePath: edge } : {}),
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})

try {
  const page = await browser.newPage({
    viewport: { width: 2200, height: 1600 },
    deviceScaleFactor: 1,
  })
  await page.route('**/*', (route) => {
    const url = route.request().url()
    if (url.startsWith('file:') || url.startsWith('data:')) return route.continue()
    return route.abort()
  })
  await page.goto(pathToFileURL(join(here, 'index.html')).href, { waitUntil: 'load' })
  await page.evaluate(async () => {
    await document.fonts.ready
    if (window.lucide?.createIcons) window.lucide.createIcons()
  })
  await page.waitForTimeout(800)

  const posters = await page.locator('section.poster').all()
  const problems = []
  for (const poster of posters) {
    const id = await poster.getAttribute('id')
    const cls = (await poster.getAttribute('class')) || ''
    const board = ['xhs', 'square', 'wide'].find((name) => cls.split(/\s+/).includes(name))
    const box = await poster.boundingBox()
    if (!box) continue
    await poster.screenshot({ path: join(outDir, `${id}.png`) })
    const want = board === 'xhs' ? [1080, 1440] : board === 'square' ? [1080, 1080] : [2100, 900]
    const got = [Math.round(box.width), Math.round(box.height)]
    if (got[0] !== want[0] || got[1] !== want[1]) problems.push(`${id}: ${got.join('x')} != ${want.join('x')}`)
    console.log(`${id}.png  ${got.join('x')}`)
  }
  if (problems.length) {
    console.error(problems.join('\n'))
    process.exitCode = 1
  }
} finally {
  await browser.close()
}
