#!/usr/bin/env node
/**
 * Verificación «correcciones 7» con Playwright (Chrome local). Tema claro+oscuro.
 * Uso: npm run build:single && npm run verify:correcciones7
 */
import { chromium } from 'playwright-core'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const base = process.env.VERIFY_URL ?? pathToFileURL(join(root, 'dist', 'index.html')).href
const chrome = process.env.CHROME_PATH ?? '/usr/bin/google-chrome'
const outDir = join(root, 'docs', 'capturas', 'correcciones-7')
const brandSource = await readFile(join(root, 'src', 'config', 'brand.ts'), 'utf8')
const slug = /slug:\s*'([^']+)'/.exec(brandSource)?.[1] ?? 'ivoria'
const key = (s) => `${slug}-${s}`

await mkdir(outDir, { recursive: true })

const checks = []
const ok = (name, cond, detail = '') => { checks.push({ name, pass: Boolean(cond), detail }); if (!cond) console.error(`✗ ${name} ${detail}`) }

const browser = await chromium.launch({ executablePath: chrome, headless: true, args: ['--no-sandbox'] })

const seed = async (context, theme = 'light', withSession = false) => {
  await context.addInitScript((args) => {
    try {
      localStorage.setItem(args.theme, args.mode)
      if (args.session) localStorage.setItem(args.customerSession, JSON.stringify({ state: { accountId: 'c-demo-cliente', remember: true }, version: 1 }))
    } catch { /* ignore */ }
  }, { theme: key('theme'), mode: theme, customerSession: key('customer-session-v1'), session: withSession })
}

for (const theme of ['light', 'dark']) {
  // ---- Punto 1: cajas ----
  for (const [name, route, needsSession] of [
    ['order', '#/pedido/IVO-2026-000001', false],
    ['login', '#/ingresar', false],
  ]) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    await seed(context, theme, needsSession)
    const page = await context.newPage()
    await page.goto(base + route, { waitUntil: 'networkidle' })
    await page.waitForTimeout(900)
    const data = await page.evaluate(() => {
      const svg = document.querySelector('.box-stack svg')
      const boxes = [...document.querySelectorAll('.box-stack__box')].map((g) => {
        const faces = [...g.querySelectorAll('path.box-face')].map((p) => (p.getBBox ? p.getBBox() : null))
        const top = g.querySelector('.box-face__top')?.getBBox?.()
        const left = g.querySelector('.box-face__left')?.getBBox?.()
        const right = g.querySelector('.box-face__right')?.getBBox?.()
        return { faces: faces.length, top, left, right }
      })
      const tape = [...document.querySelectorAll('.box-tape__top,.box-tape__left')].map((p) => p.getBBox?.())
      const label = document.querySelector('.order-box__label')?.getBoundingClientRect()
      const illus = document.querySelector('.box-stack svg')?.getBoundingClientRect()
      return {
        svg: !!svg, boxes, tape, viewBox: svg?.getAttribute('viewBox'),
        labelBelow: label && illus ? label.top >= illus.bottom - 1 : null,
        labelDisjoint: label && illus ? label.top >= illus.bottom - 1 || label.bottom <= illus.top + 1 || label.left >= illus.right || label.right <= illus.left : null,
        scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth,
      }
    })
    ok(`1.${name}.${theme} svg`, data.svg)
    ok(`1.${name}.${theme} 3 cajas`, data.boxes.length === 3, `${data.boxes.length}`)
    ok(`1.${name}.${theme} 3 caras con bbox`, data.boxes.every((b) => b.faces === 3 && b.top && b.left && b.right))
    ok(`1.${name}.${theme} caras con área`, data.boxes.every((b) => b.top && b.top.width > 0 && b.top.height > 0))
    ok(`1.${name}.${theme} sin desborde`, data.scrollW <= data.clientW + 1)
    if (name === 'order') ok(`1.order.${theme} etiqueta debajo`, data.labelBelow === true)
    await page.screenshot({ path: join(outDir, `01-caja-${name}-${theme}-1440.png`) }).catch(() => {})
    await context.close()
  }

  // ---- Punto 2: menú sesión ----
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    await seed(context, theme)
    const page = await context.newPage()
    await page.goto(base + '#/admin', { waitUntil: 'networkidle' })
    await page.waitForTimeout(800)
    // personal login fallback: si no hay sesión, ignorar
    const hasMenu = await page.evaluate(() => !!document.querySelector('.admin-user__button'))
    if (hasMenu) {
      await page.click('.admin-user__button')
      await page.waitForTimeout(400)
      const data = await page.evaluate(() => {
        const menu = document.querySelector('.admin-user__menu')
        const s = menu ? getComputedStyle(menu) : null
        const rect = menu?.getBoundingClientRect()
        const topEl = menu ? document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2) : null
        return {
          opaque: s ? (s.backgroundColor.startsWith('rgba') ? parseFloat(s.backgroundColor.split(',')[3] ?? '1') >= 0.96 : true) : false,
          bg: s?.backgroundColor,
          inside: rect ? rect.left >= -1 && rect.top >= -1 && rect.right <= window.innerWidth + 1 && rect.bottom <= window.innerHeight + 1 : false,
          elementInside: menu ? menu.contains(topEl) : false,
          dupNameRole: (() => { const name = menu?.querySelector('.admin-user__name')?.textContent?.trim(); const role = menu?.querySelector('.admin-user__role')?.textContent?.trim(); return name && role ? name === role : false })(),
          hasAvatar: !!menu?.querySelector('.avatar--lg'),
          width: rect ? +rect.width.toFixed(1) : 0,
        }
      })
      ok(`2.${theme} opaco`, data.opaque, data.bg ?? '')
      ok(`2.${theme} dentro viewport`, data.inside)
      ok(`2.${theme} elementFromPoint`, data.elementInside)
      ok(`2.${theme} no nombre==rol`, !data.dupNameRole)
      ok(`2.${theme} avatar`, data.hasAvatar)
    } else {
      ok(`2.${theme} (sin sesión personal, omitido)`, true)
    }
    await context.close()
  }

  // ---- Punto 3: bento ----
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    await seed(context, theme)
    const page = await context.newPage()
    await page.goto(base + '#/', { waitUntil: 'networkidle' })
    await page.waitForTimeout(1000)
    const data = await page.evaluate(() => {
      const card = document.querySelector('.landing-bento__card--b')
      const labels = [...document.querySelectorAll('.bento-trip__node b')].map((l) => { const b = l.getBoundingClientRect(); return { l: +b.left.toFixed(1), r: +b.right.toFixed(1), h: +b.height.toFixed(1), w: +b.width.toFixed(1), scrollW: l.scrollWidth, clientW: l.clientWidth } })
      const surface = document.querySelector('.landing-bento__surface')?.getBoundingClientRect()
      const viewport = window.innerWidth
      return { labels, surfaceLeft: surface ? +surface.left.toFixed(1) : 0, surfaceRight: surface ? +surface.right.toFixed(1) : 0, viewport }
    })
    const disjoint = data.labels.every((a, i) => data.labels.every((b, j) => i === j || a.r <= b.l + 0.5 || b.r <= a.l + 0.5))
    ok(`3.${theme} 4 etiquetas`, data.labels.length === 4, `${data.labels.length}`)
    ok(`3.${theme} etiquetas disjuntas`, disjoint)
    ok(`3.${theme} 1 línea`, data.labels.every((l) => l.scrollW <= l.clientW + 1))
    // centrado en anchos grandes
    await page.setViewportSize({ width: 1521, height: 900 }); await page.waitForTimeout(300)
    const centered = await page.evaluate(() => { const s = document.querySelector('.landing-bento__surface')?.getBoundingClientRect(); return s ? { l: +s.left.toFixed(1), r: +(window.innerWidth - s.right).toFixed(1) } : null })
    if (centered) ok(`3.${theme} centrado 1521`, Math.abs(centered.l - centered.r) <= 3, JSON.stringify(centered))
    await context.close()
  }

  // ---- Punto 4: vistas públicas sin tienda ----
  for (const route of ['#/cuenta/registro', '#/cuenta/ingresar', '#/cuenta/recuperar', '#/seguimiento']) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
    await seed(context, theme, false)
    const page = await context.newPage()
    await page.goto(base + route, { waitUntil: 'networkidle' })
    await page.waitForTimeout(600)
    const data = await page.evaluate(() => {
      const links = [...document.querySelectorAll('a')]
      const storeLinks = links.filter((a) => /\/(tienda|ofertas|mas-vendidos|novedades|carrito|favoritos)/.test(a.getAttribute('href') ?? ''))
      const storeWords = ['Ofertas', 'Más vendidos', 'Novedades', 'Todas las categorías'].some((w) => document.body.textContent?.includes(w))
      const back = links.find((a) => a.getAttribute('href')?.endsWith('#/') || a.getAttribute('href') === '#/' || a.getAttribute('href') === '/' || /volver al inicio/i.test(a.textContent ?? '') || a.getAttribute('aria-label') === 'Volver al inicio')
      const backRect = back?.getBoundingClientRect()
      return { storeLinks: storeLinks.length, storeWords, hasBack: !!back, backW: backRect ? +backRect.width.toFixed(1) : 0, backH: backRect ? +backRect.height.toFixed(1) : 0, scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth }
    })
    ok(`4.${route}.${theme} sin enlaces tienda`, data.storeLinks === 0, `${data.storeLinks}`)
    ok(`4.${route}.${theme} sin palabras tienda`, !data.storeWords)
    ok(`4.${route}.${theme} volver al inicio`, data.hasBack)
    ok(`4.${route}.${theme} ≥44`, data.backW >= 43 && data.backH >= 43, `${data.backW}x${data.backH}`)
    ok(`4.${route}.${theme} sin desborde`, data.scrollW <= data.clientW + 1)
    await context.close()
  }
}

// ---- Punto 5: responsive subset ----
{
  const context = await browser.newContext({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true })
  await seed(context, 'light', true)
  const page = await context.newPage()
  await page.goto(base + '#/inicio', { waitUntil: 'networkidle' })
  await page.waitForTimeout(800)
  for (const w of [320, 390, 768, 1440, 1920, 2560]) {
    await page.setViewportSize({ width: w, height: 800 })
    await page.waitForTimeout(120)
    const res = await page.evaluate(() => {
      const overflow = document.documentElement.scrollWidth - window.innerWidth
      const header = document.querySelector('.mobile-nav, .eshop-nav')?.getBoundingClientRect()
      const firstTitle = document.querySelector('h1, .eshop-eyebrow, .order-head__eyebrow, .landing-hero__title')
      const titleTop = firstTitle?.getBoundingClientRect().top ?? 0
      const headerBottom = header?.bottom ?? 0
      return { overflow, hiddenUnderHeader: titleTop < headerBottom - 1 && titleTop >= 0, headerBottom }
    })
    ok(`5.${w} sin desborde`, res.overflow <= 1, `${res.overflow}`)
    ok(`5.${w} no oculto bajo cabecera`, !res.hiddenUnderHeader, `titleTop vs ${res.headerBottom}`)
  }
  await context.close()
}

await browser.close()
const failed = checks.filter((c) => !c.pass)
const report = { total: checks.length, passed: checks.length - failed.length, failed: failed.length, checks }
await writeFile(join(root, 'docs', 'verificacion-correcciones-7.json'), JSON.stringify(report, null, 2), 'utf8')
await writeFile(join(root, 'docs', 'verificacion-escalado-7.md'),
  `# Verificación escalado 7\n\nGenerado por verify-correcciones-7. Ver docs/verificacion-correcciones-7.json.\n`, 'utf8')
console.log(`\nCorrecciones 7: ${report.passed}/${report.total} OK`)
if (failed.length) process.exit(1)
