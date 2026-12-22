import assert from 'node:assert/strict'
import test from 'node:test'
import { SQT1_EVENTS } from '../src/data/events.js'
import { PROJECTS as PORTFOLIOS } from '../src/data/projects.js'
import { makeDocx } from '../src/lib/docx.js'
import { countWords, PAGE, paginate, splitSlides, toBlocks } from '../src/lib/paginate.js'

const measure = (text) => text.length * 8
test('every presentation event has a builder', () => {
  SQT1_EVENTS.filter((event) => event.kind === 'project').forEach((event) => {
    const spec = PORTFOLIOS[event.id]
    assert.ok(spec?.name && spec.line && spec.tabs.length >= 2 && spec.confirm.length >= 5, event.id)
    assert.equal(spec.tabs.at(-1)[0], 'check')
    assert.equal(spec.tabs.some(([id]) => id === 'build'), Boolean(spec.sections), event.id)
    assert.equal(spec.tabs.some(([id]) => id === 'log'), Boolean(spec.log), event.id)
    const keys = (spec.sections || []).map(([key]) => key)
    assert.equal(new Set(keys).size, keys.length)
    ;[...keys, ...spec.tabs.map(([id]) => id)].forEach((key) => assert.match(key, /^[a-z0-9-]{1,40}$/))
    // Tools save under their own names, so a document section can't share one.
    keys.forEach((key) => assert.ok(!spec.tabs.some(([id]) => id === key), `${event.id} ${key}`))
  })
})
test('slide sections add up to the official limit', () => {
  ['health-career-display', 'medical-innovation'].forEach((id) => {
    const spec = PORTFOLIOS[id]
    assert.equal(spec.sections.reduce((sum, [, , , extra]) => sum + (extra.max || 0), 0), spec.limit)
  })
})
test('pages hold 23 lines, keep every word, and never strand a heading', () => {
  const words = Array.from({ length: 900 }, (_, i) => `word${i}`).join(' ')
  const blocks = toBlocks(`# Start\n${words}\n- a bullet\n[photo: Health fair]\n# End\nLast words`)
  const pages = paginate(blocks, measure)
  pages.forEach((page) => {
    assert.ok(page.reduce((sum, line) => sum + (line.tall || 1), 0) <= PAGE.lines)
    assert.notEqual(page.at(-1).kind, 'heading')
  })
  const text = pages.flat().map((line) => line.text).join(' ')
  assert.equal(countWords(text), countWords(`Start ${words} a bullet Health fair End Last words`))
  assert.ok(pages.flat().every((line) => line.kind === 'photo' || measure(line.text) <= PAGE.width))
})
test('a very long link is cut instead of running off the page', () => {
  const pages = paginate(toBlocks(`See https://example.org/${'x'.repeat(300)} now`), measure)
  assert.ok(pages.flat().every((line) => measure(line.text) <= PAGE.width))
  assert.equal(pages.flat().map((line) => line.text).join('').replace(/\s/g, '').length, `Seehttps://example.org/${'x'.repeat(300)}now`.length)
})
test('slides split on ---', () => assert.deepEqual(splitSlides('one\n---\ntwo\n\n---\n'), ['one', 'two']))
test('the Word file is a valid zip', () => {
  const bytes = makeDocx({ title: ['A & B <c>'], header: 'Lee, CA', sections: [{ blocks: toBlocks('# Hi\nText') }] })
  assert.equal(new TextDecoder().decode(bytes.slice(0, 2)), 'PK')
  assert.ok(new TextDecoder().decode(bytes).includes('A &amp; B &lt;c&gt;'))
})
const { checkPortfolio, fillIn, hasText } = await import('../src/lib/portfolioCheck.js')
const log = [{ happened: '2026-12-05', title: 'Health fair', hours: '3.0', people: 120 }, { happened: '2026-11-01', title: 'Planning', hours: 1, people: 0 }]
test('the activity list comes from the log, oldest first', () => {
  const text = fillIn('Intro\n[activities]\nEnd', log)
  assert.match(text, /^Intro\n- .*Planning \(1 hour\)\n- .*Health fair \(3 hours, 120 people\)\nEnd$/)
})
test('page, slide, and word limits are checked', () => {
  const long = Array.from({ length: 5000 }, () => 'word').join(' ')
  const failing = (id, sections) => checkPortfolio(PORTFOLIOS[id], sections, log, measure).items.filter((item) => !item.ok).map((item) => item.text)
  assert.ok(failing('community-awareness', { activities: { body: long } })[0].startsWith('1') )
  assert.ok(failing('medical-innovation', { future: { body: `${'a '.repeat(20)}\n---\nb\n---\nc` } }).some((text) => text.includes('3 slides, 2 allowed')))
  assert.ok(failing('research-poster', { abstract: { body: long } }).some((text) => text.includes('5000 of 250 words')))
  assert.ok(failing('researched-persuasive-writing', { body: { body: long } }).some((text) => /Your paper: \d+ of 2 pages/.test(text)))
})
test('a title page needs every field, and an empty workspace fails nothing but the writing', () => {
  const section = PORTFOLIOS['mrc-partnership'].sections[0]
  assert.equal(hasText(section, ''), false)
  assert.equal(hasText(section, JSON.stringify(Object.fromEntries(section[3].fields.map((field) => [field, 'x'])))), true)
  const empty = checkPortfolio(PORTFOLIOS['community-awareness'], {}, [], measure)
  assert.equal(empty.done, 0)
  assert.equal(empty.items[0].ok, true)
})
