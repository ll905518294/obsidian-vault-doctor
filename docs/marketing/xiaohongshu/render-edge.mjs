import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const require = createRequire('C:/Users/Administrator/.codex/skills/guizang-social-card-skill/package.json')
const { chromium } = require('playwright')

const here = dirname(fileURLToPath(import.meta.url))
const outDir = join(here, 'output')
mkdirSync(outDir, { recursive: true })

const browser = await chromium.launch({
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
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
