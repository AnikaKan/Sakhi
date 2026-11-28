// Sakhi Lite in a real Chromium against the production build (npm run build && npx vite preview --port 4176).
// Part A: tap path, layout at 360 px in en / hi / te, touch targets, tools, storage.
// Part B: SIMULATED speech engines (fake-speech.cjs) for the spoken problem: checks the app's handling,
//         not real speech recognition accuracy.
// Part C: offline: after one online visit the app opens and a session runs with no network.
const { chromium } = require('playwright')
const { INJECT } = require('./fake-speech.cjs')
const SP = process.env.SHOTS_DIR || require('os').tmpdir()
const BASE = process.env.BASE || 'http://localhost:4176/'
const problems = []
const log = []
const ok = (c, m) => {
  log.push(`${c ? 'PASS' : 'FAIL'}  ${m}`)
  if (!c) problems.push(m)
}
require('fs').mkdirSync(`${SP}/shots`, { recursive: true })

;(async () => {
  const b = await chromium.launch()
  const overflowOf = (p) => p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)
  const smallTargets = (p) =>
    p.evaluate(() =>
      [...document.querySelectorAll('main button, main a, nav a, header button, footer button, .border-t button')]
        .filter((e) => e.offsetParent !== null)
        .map((e) => [e.textContent.trim().slice(0, 24), Math.round(e.getBoundingClientRect().height)])
        .filter(([, h]) => h < 44),
    )

  // ── A. Tap path
  {
    const ctx = await b.newContext({ viewport: { width: 360, height: 780 } })
    const p = await ctx.newPage()
    p.on('pageerror', (e) => problems.push('A pageerror ' + e.message))
    const tid = (t) => p.getByTestId(t)
    await p.goto(BASE)
    await p.waitForSelector('[data-testid=lite-home]')
    ok((await p.evaluate(() => location.hash)) === '#/home', 'Opens on the coordinator’s groups (no learner onboarding)')
    ok((await p.locator('[data-testid^=group-G]').count()) === 3, 'Three fictional groups listed')
    ok((await p.locator('nav[aria-label=Primary] a').count()) === 3, 'Three tabs: Groups · Ask · Tools')
    ok(!(await overflowOf(p)), 'Home: no horizontal overflow at 360 px (en)')
    ok((await smallTargets(p)).length === 0, `Home: every control ≥ 44 px (${JSON.stringify(await smallTargets(p))})`)
    await p.screenshot({ path: `${SP}/shots/LITE-1-home.png`, fullPage: true })

    await tid('start-G1').click()
    await p.waitForSelector('[data-testid=step-attendance]')
    await p.screenshot({ path: `${SP}/shots/LITE-2-attendance.png` })
    await tid('att-DL-02').click()
    await tid('att-DL-07').click()
    await tid('att-DL-08').click()
    await tid('session-next').click() // check-in
    await tid('session-next').click() // listen
    await p.waitForSelector('[data-testid=step-listen]')
    ok(!(await overflowOf(p)), 'Listen step: no overflow at 360 px')
    await tid('listen-reveal').click()
    await p.screenshot({ path: `${SP}/shots/LITE-3-listen.png`, fullPage: true })
    await tid('session-next').click()
    await p.waitForSelector('[data-testid=step-practise]')
    await tid('who-DL-08').click()
    await p.locator('[data-outcome=correct]').first().click()
    ok((await tid('practise-saved').innerText()).includes('Rani'), 'Practice answer saved for the Didi who answered')
    await p.screenshot({ path: `${SP}/shots/LITE-4-practise.png`, fullPage: true })
    ok((await smallTargets(p)).length === 0, `Practise: every control ≥ 44 px (${JSON.stringify(await smallTargets(p))})`)
    await tid('session-next').click()
    await p.waitForSelector('[data-testid=step-problem]')
    await tid('problem-tap-stock').click()
    ok((await tid('problem-draft').isVisible()), 'Problem actions are labelled as drafts pending The/Nudge approval')
    await p.screenshot({ path: `${SP}/shots/LITE-5-problem.png`, fullPage: true })
    await tid('session-next').click()
    await tid('ch-give').click()
    await tid('session-next').click()
    await p.waitForSelector('[data-testid=ask-panel]')
    await tid('ask-who-DL-07').click()
    await tid('ask-q-loanDecision').click()
    ok((await tid('ask-answer').innerText()).includes('can’t decide this for you'), 'Session Ask step: "Should I take a loan?" gets the no-decision answer')
    ok(await tid('ask-followup').isVisible(), 'Session Ask step: loan decision is flagged for coordinator follow-up')
    await p.screenshot({ path: `${SP}/shots/LITE-8-ask-session.png`, fullPage: true })
    await tid('session-next').click()
    await p.waitForSelector('[data-testid=step-summary]')
    ok((await tid('summary-questions').innerText()).includes('Loans: deciding'), 'Summary lists the question topic')
    ok((await tid('summary-practice').innerText()).includes('1 of 1 right'), 'Summary shows per-Didi results')
    await p.screenshot({ path: `${SP}/shots/LITE-6-summary.png`, fullPage: true })
    await tid('session-finish').click()
    await tid('session-home').click()
    ok((await tid('group-G1').innerText()).includes('Next topic: Everyday costs'), 'Group moves to the next topic after a finished session')

    // Stored data: problem types only, no transcripts, nothing outside the app's own keys.
    const stored = await p.evaluate(() => Object.keys(localStorage).sort())
    ok(stored.every((k) => k.startsWith('hisaab.')), `Only the app’s own storage keys (${stored.length})`)

    // Hindi and Telugu layouts
    const BN_HOME = 'আপনার দলগুলো', TA_HOME = 'உங்கள் குழுக்கள்'
    for (const [code, native, word, g, d] of [['hi', 'हिन्दी', 'आपके समूह', 'G2', 'DL-03'], ['te', 'తెలుగు', 'మీ గ్రూపులు', 'G3', 'DL-04'], ['bn', 'বাংলা', BN_HOME, 'G1', 'DL-02'], ['ta', 'தமிழ்', TA_HOME, 'G2', 'DL-03']]) {
      await p.evaluate(() => localStorage.removeItem('hisaab.lite.sessions.v1'))
      await p.reload()
      await p.waitForSelector('[data-testid=lite-home]')
      await tid('lang-button').click()
      await p.getByRole('dialog').getByText(native).click()
      await p.waitForTimeout(150)
      ok((await tid('lite-home').innerText()).includes(word), `Home in ${code}`)
      ok(!(await overflowOf(p)), `Home: no overflow at 360 px (${code})`)
      await tid(`start-${g}`).click()
      await tid(`att-${d}`).click()
      await tid('session-next').click()
      await tid('session-next').click()
      ok(!(await overflowOf(p)), `Listen step: no overflow at 360 px (${code})`)
      await tid('session-next').click()
      ok(!(await overflowOf(p)), `Practise step: no overflow at 360 px (${code})`)
      await p.screenshot({ path: `${SP}/shots/LITE-7-practise-${code}.png`, fullPage: true })
      await tid('session-next').click()
      ok(!(await overflowOf(p)), `Problem step: no overflow at 360 px (${code})`)
      if (code === 'bn' || code === 'ta') {
        await p.screenshot({ path: `${SP}/shots/LITE-10-problem-${code}.png`, fullPage: true })
        ok(!/[A-Za-z]{4,}/.test((await tid('step-problem').innerText()).replace(/The\/Nudge|Sakhi/g, '')), `Problem step is translated (${code})`)
      }
      await p.goto(BASE + '#/home')
      await p.waitForSelector('[data-testid=lite-home]')
    }

    // Ask tab: unmatched typed question with no AI key on the server → coordinator follows up
    await tid('nav-ask').click()
    await p.waitForSelector('[data-testid=ask-panel]')
    ok(!(await overflowOf(p)), 'Ask tab: no overflow at 360 px (te)')
    await tid('lang-button').click()
    await p.getByRole('dialog').getByText('English').click()
    await tid('ask-input').fill('Tell me how to grow my shop next year')
    await tid('ask-send').click()
    await p.waitForSelector('[data-testid=ask-reply]')
    ok((await tid('ask-reply').getAttribute('data-topic')) === 'unanswered', 'Ask tab: no AI key → "your coordinator will follow up" (no invented answer)')
    await tid('ask-another').click()
    await tid('ask-q-loanTotal').click()
    ok((await tid('calc-result').getAttribute('data-total')) === '12000', 'Loan calculator: ₹10,000 at ₹2 per ₹100 per month for 10 months = ₹12,000')
    ok(!(await overflowOf(p)), 'Ask answer + calculator: no overflow at 360 px')
    ok((await smallTargets(p)).length === 0, `Ask: every control ≥ 44 px (${JSON.stringify(await smallTargets(p))})`)
    await p.screenshot({ path: `${SP}/shots/LITE-9-ask-calc.png`, fullPage: true })
    const qs = await p.evaluate(() => localStorage.getItem('hisaab.lite.questions.v1'))
    ok(!qs.includes('grow my shop'), 'Ask: her question text is not stored')

    // Tools tab still runs the Business calculations
    await tid('nav-tools').click()
    await tid('tool-price').click()
    await tid('bh-item-vegBasket').click()
    for (const [n, conf] of [['300', 1], ['50', 1], ['450', 1]]) {
      for (const c of n) await tid(`bh-key-${c}`).click()
      if (conf) await tid('bh-amount-confirm').click()
    }
    ok((await tid('bh-price-result').getAttribute('data-remaining')) === '100', 'Tools → Check My Price still works (₹450 − ₹300 − ₹50 = ₹100)')
    await ctx.close()
  }

  // ── D. Coordinator: a session with any Didis, and recording on a Didi's page
  {
    const ctx = await b.newContext({ viewport: { width: 360, height: 780 } })
    const p = await ctx.newPage()
    p.on('pageerror', (e) => problems.push('D pageerror ' + e.message))
    const tid = (t) => p.getByTestId(t)
    await p.goto(BASE + '#/home')
    await tid('own-new-button').click()
    await tid('own-pick-DL-02').click()
    await tid('own-pick-DL-09').click()
    ok(!(await overflowOf(p)), 'New session: no overflow at 360 px')
    ok((await smallTargets(p)).length === 0, `New session: every control ≥ 44 px (${JSON.stringify(await smallTargets(p))})`)
    await p.screenshot({ path: `${SP}/shots/LITE-11-new-session.png`, fullPage: true })
    await tid('own-start').click()
    await p.waitForSelector('[data-testid=lite-session]')
    ok((await tid('lite-session').getAttribute('data-step')) === 'checkin', 'Own session starts after attendance (Didis already picked)')
    ok((await p.locator('header h1').innerText()).includes('2 Didis'), 'Own session header shows how many Didis')
    await p.goto(BASE + '#/didi/DL-07')
    await tid('mark-revenue_vs_profit-understood').click()
    await tid('add-problem').click()
    await tid('add-problem-credit').click()
    await tid('give-challenge').click()
    await tid('give-rvp.main').click()
    await tid('note-cat-languageDifficulty').click()
    await tid('note-text').fill('Answers faster when asked in Telugu')
    await tid('note-save').click()
    ok((await tid('note-msg').getAttribute('data-kind')) === 'saved', 'Didi page: note saved')
    await p.reload()
    await p.waitForSelector('[data-testid=didi-screen]')
    ok((await tid('topic-row-revenue_vs_profit').getAttribute('data-mark')) === 'understood' && (await tid('didi-problems').innerText()).includes('Customers pay later') && (await tid('didi-challenge').getAttribute('data-status')) === 'assigned' && (await tid('didi-notes').innerText()).includes('Answers faster'), 'Didi page: mark, problem, challenge and note are still there after reload')
    ok(!(await overflowOf(p)), 'Didi page: no overflow at 360 px (en)')
    ok((await smallTargets(p)).length === 0, `Didi page: every control ≥ 44 px (${JSON.stringify(await smallTargets(p))})`)
    await p.screenshot({ path: `${SP}/shots/LITE-12-didi-edit.png`, fullPage: true })
    for (const native of ['తెలుగు', 'தமிழ்']) {
      await tid('lang-button').click()
      await p.getByRole('dialog').getByText(native).click()
      ok(!(await overflowOf(p)), `Didi page: no overflow at 360 px (${native})`)
    }
    await ctx.close()
  }

  // ── E. Add a Didi
  {
    const ctx = await b.newContext({ viewport: { width: 360, height: 780 } })
    const p = await ctx.newPage()
    p.on('pageerror', (e) => problems.push('E pageerror ' + e.message))
    const tid = (t) => p.getByTestId(t)
    await p.goto(BASE + '#/home')
    await tid('add-didi-G3').click()
    ok(!(await overflowOf(p)), 'Add Didi: no overflow at 360 px')
    ok((await smallTargets(p)).length === 0, `Add Didi: every control ≥ 44 px (${JSON.stringify(await smallTargets(p))})`)
    await tid('add-name').fill('Lata')
    await tid('add-lang-bn').click()
    await p.screenshot({ path: `${SP}/shots/LITE-13-add-didi.png`, fullPage: true })
    await tid('add-save').click()
    await p.waitForSelector('[data-testid=didi-screen]')
    const newId = await tid('didi-screen').getAttribute('data-learner')
    await p.goto(BASE + '#/home')
    await p.reload()
    await p.waitForSelector('[data-testid=lite-home]')
    ok((await tid('group-G3').innerText()).includes('Lata') && (await tid('group-G3').innerText()).includes('4'), `Added Didi (${newId}) is in her group after a reload`)
    await tid('lite-reset').click()
    await tid('lite-reset-yes').click()
    ok(!(await tid('group-G3').innerText()).includes('Lata'), 'Reset demo data removes added Didis (after confirmation)')
    await ctx.close()
  }

  // ── F. Tablet and computer layouts
  for (const [name, w, h] of [['tablet', 820, 1180], ['computer', 1366, 860]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } })
    const p = await ctx.newPage()
    p.on('pageerror', (e) => problems.push(`F ${name} pageerror ` + e.message))
    const tid = (t) => p.getByTestId(t)
    await p.goto(BASE + '#/home')
    await p.waitForSelector('[data-testid=lite-home]')
    ok(await tid('nav-home-top').isVisible() && !(await tid('nav-home').isVisible()), `${name}: tabs move into the header`)
    const cols = await p.evaluate(() => new Set([...document.querySelectorAll('[data-testid^=group-G]')].map((e) => Math.round(e.getBoundingClientRect().top))).size)
    ok(cols < 3, `${name}: groups sit side by side (${3 - cols + 1} per row)`)
    for (const route of ['#/home', '#/didi/DL-02', '#/ask', '#/tools', '#/new-session', '#/add-didi/G1']) {
      await p.goto(BASE + route)
      await p.waitForTimeout(150)
      ok(!(await overflowOf(p)), `${name}: no horizontal overflow on ${route}`)
    }
    await p.goto(BASE + '#/session/G2')
    await tid('att-DL-03').click()
    await tid('session-next').click()
    await tid('session-next').click()
    const width = await p.evaluate(() => document.querySelector('[data-testid=lite-session]').getBoundingClientRect().width)
    ok(width <= 720, `${name}: guided steps stay a readable column (${Math.round(width)} px)`)
    await p.screenshot({ path: `${SP}/shots/LITE-14-${name}-listen.png` })
    await ctx.close()
  }

  // ── B. Simulated speech: a spoken problem
  {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } })
    await ctx.addInitScript(INJECT)
    const p = await ctx.newPage()
    p.on('pageerror', (e) => problems.push('B pageerror ' + e.message))
    const tid = (t) => p.getByTestId(t)
    await p.goto(BASE + '#/session/G3')
    await tid('att-DL-04').click()
    for (let i = 0; i < 3; i++) await tid('session-next').click()
    // A practice question answered by voice (simulated engine): confirmed, then counted
    const right = (await p.locator('[data-outcome=correct]').first().innerText()).replace(/[^\d]/g, '')
    await p.evaluate((x) => (window.__stt = { kind: 'result', transcript: x }), right)
    await tid('practise-voice-mic').click()
    await p.waitForSelector('[data-testid=practise-voice-heard]')
    await tid('practise-voice-use').click()
    ok((await tid('practise-feedback').getAttribute('data-outcome')) === 'correct', `Practice question answered by voice ("${right}")`)
    await tid('session-next').click()
    await p.waitForSelector('[data-testid=step-problem]')
    await p.evaluate(() => (window.__stt = { kind: 'result', transcript: 'Customers take on credit and pay me later' }))
    await tid('lite-mic').click()
    await p.waitForSelector('[data-testid=problem-match]')
    ok((await tid('problem-match').getAttribute('data-candidates')) === 'credit', 'Spoken problem is matched to "customers pay later"')
    await tid('problem-confirm').click()
    const saved = await p.evaluate(() => localStorage.getItem('hisaab.lite.sessions.v1'))
    ok(saved.includes('"problemId":"credit"') && !saved.includes('pay me later'), 'Only the problem type is stored, not her words')
    // Tap-to-hear reads any words aloud, in a real browser
    await tid('hear-toggle').click()
    const before = await p.evaluate(() => window.__spoken.length)
    await tid('problem-count').click()
    const said = await p.evaluate((n) => window.__spoken.slice(n).map((u) => u.text).join(' | '), before)
    ok(/Problems so far/.test(said), `Tap-to-hear reads the tapped words ("${said.slice(0, 40)}")`)
    await tid('hear-toggle').click()
    // Bengali: the microphone listens in bn-IN and a Bengali description is matched
    await p.getByTestId('problem-add').click()
    await tid('lang-button').click()
    await p.getByRole('dialog').getByText('বাংলা').click()
    await p.evaluate(() => (window.__stt = { kind: 'result', transcript: 'খদ্দেররা ধারে নেয়, পরে টাকা দেয় না' }))
    await tid('lite-mic').click()
    await p.waitForSelector('[data-testid=problem-match]')
    ok((await p.evaluate(() => window.__sttStarts.at(-1))) === 'bn-IN', 'Bengali: speech recognition is started in bn-IN')
    ok((await tid('problem-match').getAttribute('data-candidates')) === 'credit', `Bengali spoken problem matched to customer credit (${await tid('problem-match').getAttribute('data-candidates')})`)
    await ctx.close()
  }

  // ── C. Offline after one online visit
  {
    const ctx = await b.newContext({ viewport: { width: 360, height: 780 } })
    const p = await ctx.newPage()
    p.on('pageerror', (e) => problems.push('C pageerror ' + e.message))
    await p.goto(BASE)
    await p.waitForSelector('[data-testid=lite-home]')
    await p.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller !== null, null, { timeout: 15000 }).catch(() => {})
    await p.reload()
    await p.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 }).catch(() => {})
    await ctx.setOffline(true)
    await p.reload()
    const loaded = await p.waitForSelector('[data-testid=lite-home]', { timeout: 10000 }).then(() => true, () => false)
    ok(loaded, 'Offline: the app opens with no network after one online visit')
    if (loaded) {
      ok(await p.getByTestId('offline-banner').isVisible(), 'Offline: a clear offline notice is shown')
      await p.getByTestId('start-G1').click()
      await p.getByTestId('att-DL-02').click()
      for (let i = 0; i < 3; i++) await p.getByTestId('session-next').click()
      await p.locator('[data-outcome=correct]').first().click()
      ok(await p.getByTestId('practise-feedback').isVisible(), 'Offline: a session runs with tap answers')
      await p.goto(BASE + '#/ask')
      await p.getByTestId('ask-q-loanWarning').click()
      ok(await p.getByTestId('ask-answer').isVisible(), 'Offline: approved Ask answers work')
    }
    await ctx.close()
  }

  await b.close()
  console.log(log.join('\n'))
  console.log(problems.length ? `PROBLEMS:\n${problems.join('\n')}` : `SAKHI LITE: ALL ${log.filter((l) => l.startsWith('PASS')).length} CHECKS PASSED`)
})()
