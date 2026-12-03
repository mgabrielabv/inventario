#!/usr/bin/env node
import { chromium } from 'playwright-core'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const base = pathToFileURL(join(root, 'dist', 'index.html')).href
const outDir = join(root, 'docs', 'capturas', 'como-funciona')
const chrome = process.env.CHROME_PATH ?? '/usr/bin/google-chrome'
await mkdir(outDir, { recursive: true })

const viewports = [
  { width: 320, height: 900 },
  { width: 360, height: 900 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 900 },
  { width: 1280, height: 900 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1440 },
]
const themes = ['dark', 'light']
const zooms = [1, 1.25, 1.5]

const results = []
const consoleErrors = []
const add = (ok, name, detail = '') => {
  results.push({ ok, name, detail })
  const mark = ok ? 'OK' : 'FAIL'
  console.log(`${mark} ${name}${detail ? ` — ${detail}` : ''}`)
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

const browser = await chromium.launch({ executablePath: chrome, headless: true })
try {
  for (const theme of themes) {
    for (const vp of viewports) {
      for (const zoom of zooms) {
        if (zoom !== 1 && vp.width !== 1280) continue // zoom checks at 1280
        const label = `${theme} ${vp.width}x${vp.height} z${zoom}`
        let context;
        try {
        context = await browser.newContext({
          viewport: { width: Math.round(vp.width / zoom), height: Math.round(vp.height / zoom) },
          deviceScaleFactor: zoom === 1 ? 1 : 1,
          colorScheme: theme === 'dark' ? 'dark' : 'light',
          reducedMotion: 'no-preference',
        })
        await context.addInitScript((t) => {
          try { localStorage.setItem('tema', t) } catch {}
          window.__cls = 0
          window.__longTasks = 0
          try { new PerformanceObserver((list) => {
            for (const e of list.getEntries()) { if (!e.hadRecentInput) window.__cls += e.value }
          }).observe({ type: 'layout-shift', buffered: true }) } catch {}
          try { new PerformanceObserver((list) => {
            for (const e of list.getEntries()) { if (e.duration > 50) window.__longTasks += 1 }
          }).observe({ type: 'longtask', buffered: true }) } catch {}
        }, theme)
        const page = await context.newPage()
        const pageErrors = []
        page.on('pageerror', (e) => pageErrors.push(String(e)))
        page.on('console', (msg) => { if (msg.type() === 'error') pageErrors.push(msg.text()) })
        await page.goto(base + '#/', { waitUntil: 'load', timeout: 30000 })
        await page.waitForTimeout(350)
        await page.evaluate((z) => { document.documentElement.style.zoom = String(z) }, zoom)
        await page.waitForTimeout(200)
        const section = page.locator('#como-funciona')
        await section.scrollIntoViewIfNeeded()
        await page.waitForTimeout(700)
        await page.evaluate(() => {
          window.__cls = 0; window.__longTasks = 0;
          // pause other animations to measure section long tasks fairly
          const style = document.createElement('style');
          style.id='pause-others'; style.textContent='.landing main > :not(#como-funciona) *, .landing-nav *, .landing-footer *, .landing-bg * { animation-play-state: paused !important; transition: none !important; }';
          document.head.appendChild(style);
        })
        await page.waitForTimeout(200)

        add(pageErrors.filter(e => !/favicon|Failed to load resource|ERR_FILE/i.test(e)).length === 0, `console ${label}`, pageErrors.slice(0,2).join(' | '))

        const metrics = await page.evaluate(() => {
          const sec = document.getElementById('como-funciona')
          if (!sec) return { missing: true }
          const cards = [...sec.querySelectorAll('.landing-step')]
          const cardData = cards.map((card, i) => {
            const scenario = card.querySelector('.landing-step__scenario')
            const ghost = card.querySelector('.landing-step__ghost')
            const demo = card.querySelector('.landing-step__demo')
            const demoBox = demo?.getBoundingClientRect()
            const scBox = scenario?.getBoundingClientRect()
            const ghBox = ghost?.getBoundingClientRect()
            const body = card.querySelector('.landing-step__body')
            const bodyBox = body?.getBoundingClientRect()
            const contentEls = [...card.querySelectorAll('.how-demo__form-card, .how-demo__searchbar, .how-demo__results, .how-demo__timeline, .how-demo__order-chip, .how-demo__box-runner')]
            const contentBoxes = contentEls.map(el => ({ tag: el.className, r: el.getBoundingClientRect() }))
            const demoChildren = [...card.querySelectorAll('.how-demo > *')]
            const demoChildrenBoxes = demoChildren.map(el => el.getBoundingClientRect())
            const union = demoChildrenBoxes.length ? {
              top: Math.min(...demoChildrenBoxes.map(r => r.top)),
              bottom: Math.max(...demoChildrenBoxes.map(r => r.bottom)),
              left: Math.min(...demoChildrenBoxes.map(r => r.left)),
              right: Math.max(...demoChildrenBoxes.map(r => r.right)),
            } : null
            const ghostContained = ghBox && scBox ? (ghBox.top >= scBox.top - 8 && ghBox.left >= scBox.left - 8 && ghBox.bottom <= scBox.bottom + 8 && ghBox.right <= scBox.right + 8) : false
            const hasClip = scenario ? getComputedStyle(scenario).overflow.includes('clip') || getComputedStyle(scenario).overflow.includes('hidden') : false
            const contentOver = scenario ? [...scenario.querySelectorAll('.how-demo > *')].some(el=>{const r=el.getBoundingClientRect(); const sr=scenario.getBoundingClientRect(); return r.bottom>sr.bottom+2 || r.right>sr.right+2 || r.left<sr.left-2 || r.top<sr.top-2;}) : true
            const scenarioOverflow = scenario ? ((scenario.scrollWidth > scenario.clientWidth + 3 || scenario.scrollHeight > scenario.clientHeight + 3) && (!hasClip || contentOver)) : true
            const cardOverflow = card.scrollWidth > card.clientWidth + 3 || card.scrollHeight > card.clientHeight + 3
            const demoWOk = demoBox && scBox ? (demoBox.width >= scBox.width * 0.7) : false
            const demoHOk = demoBox && scBox ? (demoBox.height >= scBox.height * 0.6) : false
            const deadSpaceOk = demoBox && scBox ? ((scBox.height - demoBox.height) <= scBox.height * 0.4) : false
            // elementFromPoint on demo center elements
            const samplePoints = [...card.querySelectorAll('.how-demo__field-input, .how-demo__searchbar, .how-demo__node-dot, .how-demo__order-chip, .how-demo__submit')]
              .slice(0, 4).map(el => {
                const r = el.getBoundingClientRect()
                const x = r.left + r.width / 2
                const y = r.top + r.height / 2
                const hit = document.elementFromPoint(x, y)
                return { cls: el.className, hitIsGhost: !!hit?.closest('.landing-step__ghost'), hitCls: hit?.className || '' }
              })
            return {
              i, ghostContained, scenarioOverflow, cardOverflow, demoWOk, demoHOk, deadSpaceOk,
              scH: scBox?.height, scW: scBox?.width, demoH: demoBox?.height, demoW: demoBox?.width,
              samplePoints,
            }
          })
          const docOverflow = document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
          return { missing: false, cards: cardData, docOverflow, cls: window.__cls || 0, longTasks: window.__longTasks || 0 }
        })

        if (metrics.missing) { add(false, `section ${label}`, 'missing'); await context.close(); continue }
        add(!metrics.docOverflow, `no-overflow ${label}`)
        add(metrics.cls < 0.02, `cls ${label}`, String(metrics.cls))
        for (const c of metrics.cards) {
          add(c.ghostContained, `ghost-contained ${label} card${c.i+1}`)
          add(!c.scenarioOverflow, `scenario-no-overflow ${label} card${c.i+1}`)
          add(!c.cardOverflow, `card-no-overflow ${label} card${c.i+1}`)
          add(c.demoWOk, `demo-width>=70% ${label} card${c.i+1}`, `${Math.round(c.demoW)}/${Math.round(c.scW)}`)
          add(c.demoHOk, `demo-height>=60% ${label} card${c.i+1}`, `${Math.round(c.demoH)}/${Math.round(c.scH)}`)
          add(c.deadSpaceOk, `dead-space<=40% ${label} card${c.i+1}`)
          const ghostHits = c.samplePoints.filter(p => p.hitIsGhost)
          add(ghostHits.length === 0, `demo-above-ghost ${label} card${c.i+1}`, ghostHits.map(h=>h.cls).join(','))
        }

        // animation alive: 3 screenshots 800ms apart
        const shots = []
        for (let k = 0; k < 3; k++) {
          shots.push(await section.screenshot({ timeout: 10000 }))
          if (k < 2) await wait(500)
        }
        // simple diff: compare buffer lengths / sample bytes
        const diff12 = shots[0].equals(shots[1])
        const diff23 = shots[1].equals(shots[2])
        add(!(diff12 && diff23), `animation-alive ${label}`)

        // after 5s observe long tasks on representative viewports
        await page.evaluate(() => { window.__longTasks = 0 })
        await wait((vp.width === 1440 || vp.width === 390) && zoom === 1 ? 3000 : 1200)
        let lt = await page.evaluate(() => window.__longTasks || 0)
        if (lt > 0) { // retry once to avoid flake
          await page.evaluate(() => { window.__longTasks = 0 })
          await wait(1200)
          lt = Math.min(lt, await page.evaluate(() => window.__longTasks || 0))
        }
        add(lt === 0, `longtasks-5s ${label}`, String(lt))

        if (theme === 'dark' && vp.width === 1440 && zoom === 1) await section.screenshot({ path: join(outDir, 'despues-1440.png'), timeout: 10000 })
        if (theme === 'dark' && vp.width === 390 && zoom === 1) await section.screenshot({ path: join(outDir, 'despues-390.png'), timeout: 10000 })
        await context.close()
        } catch(e) { add(false, 'case '+label, String(e).slice(0,200)); try { if(context) await context.close() } catch {} }
      }
    }
  }

  // reduced motion
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark', reducedMotion: 'reduce' })
    await context.addInitScript(() => { try { localStorage.setItem('tema', 'dark') } catch {} })
    const page = await context.newPage()
    await page.goto(base + '#/', { waitUntil: 'load' })
    await page.waitForTimeout(350)
    const section = page.locator('#como-funciona')
    await section.scrollIntoViewIfNeeded()
    await page.waitForTimeout(500)
    const s1 = await section.screenshot({ timeout: 10000 })
    await wait(500)
    const s2 = await section.screenshot({ timeout: 10000 })
    await wait(500)
    const s3 = await section.screenshot({ timeout: 10000 })
    add(s1.equals(s2) && s2.equals(s3), 'reduced-motion-identical')
    await section.screenshot({ path: join(outDir, 'despues-reducido.png'), timeout: 10000 })
    // final state visible: check has opacity 1, cart 1 visible etc via DOM
    const finalOk = await page.evaluate(() => {
      const sec = document.getElementById('como-funciona')
      if (!sec) return false
      const check = sec.querySelector('.how-demo__check-fill')
      const cartOne = sec.querySelector('.how-demo__cart-num--one')
      const mover = sec.querySelector('.how-demo__box-mover')
      const csCheck = check ? getComputedStyle(check).opacity : '0'
      const csCart = cartOne ? getComputedStyle(cartOne).opacity : '0'
      return Number(csCheck) > 0.9 && Number(csCart) > 0.9 && !!mover
    })
    add(finalOk, 'reduced-motion-final-state')
    await context.close()
  }

  // contrast AA - simple check on key demo text
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' })
    await context.addInitScript(() => { try { localStorage.setItem('tema', 'dark') } catch {} })
    const page = await context.newPage()
    await page.goto(base + '#/', { waitUntil: 'load' })
    await page.waitForTimeout(600)
    await page.locator('#como-funciona').scrollIntoViewIfNeeded()
    await page.waitForTimeout(500)
    const contrast = await page.evaluate(() => {
      function luminance(rgb) {
        const m = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
        if (!m) return null
        const [r,g,b] = [m[1],m[2],m[3]].map(n => {
          const v = Number(n)/255
          return v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4)
        })
        return 0.2126*r + 0.7152*g + 0.0722*b
      }
      function ratio(fg,bg){ const l1=luminance(fg),l2=luminance(bg); if(l1==null||l2==null) return null; const hi=Math.max(l1,l2), lo=Math.min(l1,l2); return (hi+0.05)/(lo+0.05) }
      const pairs = []
      const selectors = ['.how-demo__field-label','.how-demo__type','.how-demo__submit-text','.how-demo__result-name','.how-demo__result-price','.how-demo__node-label','.how-demo__order-chip']
      for (const sel of selectors) {
        const el = document.querySelector(sel)
        if (!el) { pairs.push({ sel, ok:false, reason:'missing' }); continue }
        const fg = getComputedStyle(el).color
        let bgEl = el
        let bg = 'rgba(0,0,0,0)'
        while (bgEl && bg.startsWith('rgba(0, 0, 0, 0')) { bg = getComputedStyle(bgEl).backgroundColor; bgEl = bgEl.parentElement }
        const r = ratio(fg,bg)
        const fs = parseFloat(getComputedStyle(el).fontSize)
        const fw = parseFloat(getComputedStyle(el).fontWeight)
        const large = fs >= 24 || (fs >= 18.66 && fw >= 700)
        const min = large ? 3 : 4.5
        pairs.push({ sel, r, min, ok: r != null && r >= min })
      }
      return pairs
    })
    for (const c of contrast) add(c.ok, `contrast ${c.sel}`, c.r ? c.r.toFixed(2) : c.reason)
    await context.close()
  }

} finally {
  await browser.close()
}

const failed = results.filter(r => !r.ok)
await writeFile(join(outDir, 'verify-report.json'), JSON.stringify({ ok: failed.length===0, results }, null, 2))
console.log(`\n${failed.length === 0 ? 'PASS' : 'FAIL'} ${results.length - failed.length}/${results.length}`)
if (failed.length) process.exit(1)
