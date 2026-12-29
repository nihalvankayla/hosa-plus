import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { GUIDES } from '../../data/starters.js'
import { call, chapterError } from '../../lib/chapterApi.js'
import { makeDocx } from '../../lib/docx.js'
import { countWords, PAGE, splitSlides, toBlocks } from '../../lib/paginate.js'
import { fillIn, hasText, options, readTitle } from '../../lib/portfolioCheck.js'
import { Guide } from './Starter.jsx'

const NAMES = { pages: 'pages', slides: 'slides', poster: 'poster' }

export default function Portfolio({ event, spec, space, check, reload }) {
  const [params, setParams] = useSearchParams()
  const openKey = spec.sections.some(([key]) => key === params.get('s')) ? params.get('s') : null
  const section = spec.sections.find(([key]) => key === openKey)
  const setOpen = useCallback((key) => setParams(key ? { tab: 'build', s: key } : { tab: 'build' }), [setParams])

  if (section) return <Editor key={openKey} section={section} spec={spec} space={space} count={check.counts[openKey]} event={event} onClose={async () => { await reload(); setOpen(null) }} reload={reload} />
  return (
    <>
      <div className="wr-sections">
        {spec.sections.map((item) => {
          const [key, name, hint] = item
          const saved = space.sections[key]
          const problem = check.items.find((found) => found.key === key && !found.ok)
          const written = hasText(item, saved?.body)
          return (
            <button type="button" key={key} className={problem ? (written ? 'over' : '') : 'done'} onClick={() => setOpen(key)}>
              <strong>{name}</strong><span>{written && problem ? problem.text : hint}</span>
              <em>{saved?.busy ? `${saved.busy} is editing` : problem && !written ? (saved?.body ? 'Started' : 'Not started') : saved?.by ? `Saved by ${saved.by}` : 'Done'}</em>
            </button>
          )
        })}
      </div>
      {spec.format === 'pages' && <Pages event={event} spec={spec} space={space} check={check} />}
      {spec.format === 'poster' && <Poster space={space} />}
      {spec.format === 'slides' && <Slides spec={spec} space={space} total={check.pages} />}
      <Export event={event} spec={spec} space={space} />
    </>
  )
}

/* ── Editing one section. A teammate can't edit it at the same time. ── */
function Editor({ section, spec, space, event, onClose, reload }) {
  const [key, name, hint] = section
  const { kind, max, fields, pages } = options(section)
  const [body, setBody] = useState(null)
  const [state, setState] = useState({ text: 'Opening...' })
  const [theirs, setTheirs] = useState(null) // a newer version a teammate saved
  const work = useRef({ text: '', saved: '', timer: null, saving: Promise.resolve(), alive: true })

  const open = useCallback(async () => {
    try {
      const found = await call('project_open_section', { section: key })
      if (!work.current.alive) return
      const mine = work.current
      // Someone else changed this while we were away.
      if (mine.opened && found !== mine.saved && mine.text !== mine.saved) setTheirs(found)
      else { mine.text = found; setBody(found) }
      mine.saved = found
      mine.opened = true
      setState({ text: '' })
    } catch (error) {
      console.error(error)
      setState({ error: chapterError(error), closed: true })
    }
  }, [key])

  const save = useCallback((finished = false) => {
    const mine = work.current
    clearTimeout(mine.timer)
    if (!mine.opened) return Promise.resolve()
    mine.saving = mine.saving.then(async () => {
      const text = mine.text
      try {
        await call('project_save_section', { section: key, content: text, finished })
        mine.saved = text
        if (mine.alive) setState({ text: 'Saved' })
        return true
      } catch (error) {
        console.error(error)
        if (mine.alive && error.message === 'busy') await open()
        else if (mine.alive) setState({ error: `${chapterError(error)} Your words are still here.` })
        return false
      }
    })
    return mine.saving
  }, [key, open])

  useEffect(() => {
    const mine = work.current
    mine.alive = true
    // Deferred so React's development double-run doesn't open it twice.
    const start = setTimeout(open, 0)
    // Keeps the section reserved while it's on screen.
    const hold = setInterval(() => { if (document.visibilityState === 'visible') save() }, 100_000)
    const away = () => { if (document.visibilityState === 'hidden' && mine.text !== mine.saved) save() }
    document.addEventListener('visibilitychange', away)
    return () => {
      mine.alive = false
      clearTimeout(start)
      clearInterval(hold)
      document.removeEventListener('visibilitychange', away)
      if (mine.opened) save(true)
    }
  }, [open, save])

  function change(text) {
    work.current.text = text
    setBody(text)
    setState({ text: 'Saving...' })
    clearTimeout(work.current.timer)
    work.current.timer = setTimeout(save, 1500)
  }
  async function close() {
    if (work.current.opened && !(await save(true)) && !window.confirm('This could not be saved. Leave anyway?')) return
    work.current.opened = false
    await onClose()
  }
  const box = useRef(null)
  function insert(line) {
    const at = box.current?.selectionStart ?? body.length
    const [start, end] = [body.slice(0, at), body.slice(at)]
    change(`${start}${start && !start.endsWith('\n') ? '\n' : ''}${line}\n${end}`)
  }

  const filled = kind === 'title' && body !== null ? { [fields[0]]: event.name, ...readTitle(body) } : {}
  const words = body ? countWords(body) : 0
  const count = body === null ? '' : spec.format === 'poster' ? `${words} of ${max} words` : spec.format === 'slides' && max ? `${splitSlides(body).length} of ${max} slides · ${words} words` : `${words} words`
  const over = body !== null && max && ((spec.format === 'poster' && words > max) || (spec.format === 'slides' && splitSlides(body).length > max))

  return (
    <section className="st-panel wr-editor">
      <div className="st-session-top"><h2>{name}</h2><button type="button" className="btn btn-o" onClick={close}>Done</button></div>
      <p className="st-muted">{hint}</p>
      {theirs !== null && (
        <div className="wr-conflict" role="alert">
          <strong>A teammate changed this section while you were away.</strong>
          <blockquote>{theirs || '(They cleared it.)'}</blockquote>
          <div className="st-actions"><button type="button" className="btn btn-p" onClick={() => { setTheirs(null); change(theirs) }}>Use theirs</button><button type="button" className="btn btn-o" onClick={() => { setTheirs(null); change(work.current.text) }}>Keep mine</button></div>
        </div>
      )}
      {body === null && !state.closed && <p className="st-muted" role="status">{state.text}</p>}
      {state.closed && body === null && <><p className="st-error" role="alert">{state.error}</p>{space.sections[key]?.body && <blockquote className="wr-read">{kind === 'title' ? Object.entries(readTitle(space.sections[key].body)).map(([field, value]) => `${field}: ${value}`).join('\n') : space.sections[key].body}</blockquote>}<button type="button" className="btn btn-p" onClick={() => { reload(); setState({ text: 'Opening...' }); open() }}>Try again</button></>}
      {body !== null && kind === 'title' && fields.map((field) => <label className="st-label" key={field}>{field}<input className="st-input" maxLength={300} value={filled[field] || ''} onChange={(e) => change(JSON.stringify({ ...filled, [field]: e.target.value }))} /></label>)}
      {body !== null && kind === 'outside' && <label className="st-label">How many pages?<input type="number" className="st-input" min="0" max="16" value={body} placeholder={String(pages)} onChange={(e) => change(e.target.value)} /></label>}
      {body !== null && !['title', 'outside'].includes(kind) && (
        <>
          <Guide guide={GUIDES[event.id]?.[key]} open={!body} />
          <div className="wr-tools">
            <button type="button" onClick={() => insert('# ')}>Heading</button>
            <button type="button" onClick={() => insert('- ')}>Bullet</button>
            {spec.format === 'slides' && <button type="button" onClick={() => insert('---')}>New slide</button>}
            {spec.format === 'pages' && kind !== 'refs' && <button type="button" onClick={() => insert('[photo: what it shows and the date]')}>Photo space</button>}
            {kind === 'log' && <button type="button" onClick={() => insert('[activities]')}>Activity list ({space.log.length})</button>}
          </div>
          <textarea ref={box} className="st-input pj-draft" aria-label={name} rows={16} maxLength={40000} value={body} onChange={(e) => change(e.target.value)} />
        </>
      )}
      {body !== null && <p className={over || state.error ? 'st-error' : 'st-muted'} role="status">{kind !== 'title' && kind !== 'outside' && count}{over ? ' Trim this to fit.' : ''} {state.error || state.text}</p>}
      <p className="st-muted">HOSA requires your own work, so nothing here writes for you. The preview and page count update when you press Done.</p>
    </section>
  )
}

const headerOf = (event, space) => {
  const title = readTitle(space.sections.title?.body)
  return [title['Last names for the page header'] || title['Last name for the page header'] || 'Last names', event.name].join(', ')
}
const titleLines = (event, spec, space) => {
  const section = spec.sections.find((item) => options(item).kind === 'title')
  if (!section) return null
  const saved = readTitle(space.sections.title?.body)
  return options(section).fields.filter((field) => !field.startsWith('Last name')).map((field, index) => saved[field] || (index ? `[${field}]` : event.name))
}

/* ── What judges will see, page by page ── */
function Pages({ event, spec, space, check }) {
  const header = headerOf(event, space)
  const title = titleLines(event, spec, space)
  const outside = spec.sections.reduce((sum, item) => sum + (options(item).kind === 'outside' ? Number(space.sections[item[0]]?.body) || 0 : 0), 0)
  const left = spec.limit - check.pages
  const X = 96
  const row = (line, index, lines) => {
    const y = 96 + lines.slice(0, index).reduce((sum, item) => sum + (item.tall || 1), 0) * PAGE.lineHeight + 26
    if (line.kind === 'photo') return <g key={index}><rect x={X} y={y - 14} width={PAGE.width} height={(line.tall - 1) * PAGE.lineHeight} rx="6" fill="#eef3f7" stroke="#a9bccb" strokeDasharray="8 6" /><text x={X + PAGE.width / 2} y={y + 150} textAnchor="middle" fill="#40596b">Photo: {line.text}</text></g>
    const shift = line.kind === 'bullet' ? PAGE.indent : line.kind === 'text' && line.first ? PAGE.indent : 0
    return <text key={index} x={X + shift} y={y} fontWeight={line.kind === 'heading' ? 700 : 400}>{line.kind === 'bullet' && line.first && <tspan x={X + 24}>•</tspan>}<tspan x={X + shift}>{line.text}</tspan></text>
  }
  const sheet = (lines, number) => (
    <figure key={number}>
      <svg viewBox="0 0 816 1056" className="wr-page" role="img" aria-label={`Page ${number}`} fontFamily="Arial, Helvetica, sans-serif" fontSize="16">
        <text x={X} y="62">{header}</text><text x={816 - X} y="62" textAnchor="end">{number}</text>
        {lines.map(row)}
      </svg>
      <figcaption>Page {number}</figcaption>
    </figure>
  )
  return (
    <section className="st-panel">
      <div className="st-session-top"><h3>What judges will see</h3><strong className={left < 0 ? 'wr-over' : ''}>{check.pages} of {spec.limit} pages</strong></div>
      <p className="st-muted">{left < 0 ? `You're ${-left} over. Judges take points for extra pages.` : `${left} left.`} Counts the title page{outside ? `, ${outside} pages of forms,` : ''} and photo spaces, but not references.</p>
      <div className="wr-pages">
        <figure><svg viewBox="0 0 816 1056" className="wr-page" role="img" aria-label="Title page" fontFamily="Arial, Helvetica, sans-serif" fontSize="16">{title.map((line, index) => <text key={index} x="408" y={360 + index * PAGE.lineHeight} textAnchor="middle" fontWeight={index ? 400 : 700}>{line.slice(0, 78)}</text>)}</svg><figcaption>Title page</figcaption></figure>
        {check.layout.map((lines, index) => sheet(lines, index + 1))}
        {check.references.layout.map((lines, index) => sheet(lines, check.layout.length + index + 1))}
      </div>
    </section>
  )
}

// True to scale: 36 point text on a 48 inch poster, so anything cut off here won't fit in print.
function Poster({ space }) {
  const text = (key) => space.sections[key]?.body || ''
  const part = (key, name, small) => <div className={small ? 'small' : ''}><h4>{name}</h4>{text(key) ? toBlocks(text(key)).map((block, index) => <p key={index}>{block.kind === 'bullet' && '• '}{block.text}</p>) : <p className="empty">Not written yet</p>}</div>
  const [heading, ...names] = (text('heading') || 'Your title goes here').split('\n').filter(Boolean)
  return (
    <section className="st-panel">
      <h3>Your poster at true scale</h3>
      <p className="st-muted">This is a 48 x 36 inch poster with 36 point text. If words are cut off here, shorten them or use smaller text, but never below 24 point. Design the real one in Canva, Google Slides, or PowerPoint.</p>
      <div className="wr-poster"><div>
        <header><strong>{heading}</strong><span>{names.join(' · ') || 'Names, division, chapter number, school, state'}</span></header>
        <main><div>{part('abstract', 'Abstract')}{part('methods', 'Methods')}</div><div>{part('results', 'Results')}<div className="image">Chart or photo</div><div className="image">Chart or photo</div></div><div>{part('conclusions', 'Conclusions')}<div className="image short">Photo</div>{part('references', 'References', true)}{part('thanks', 'Acknowledgements', true)}</div></main>
      </div></div>
      <p className="st-muted">Make your charts in the Survey charts tab. Posters need 2 to 5 images.</p>
    </section>
  )
}

function Slides({ spec, space, total }) {
  const slides = spec.sections.filter((item) => options(item).kind !== 'title').flatMap(([key, name]) => splitSlides(space.sections[key]?.body || '').map((text, index) => ({ key: key + index, name, text })))
  return (
    <section className="st-panel">
      <div className="st-session-top"><h3>Your slides</h3><strong className={total > spec.limit ? 'wr-over' : ''}>{total} of {spec.limit} slides</strong></div>
      <p className="st-muted">Counts the title slide but not references. Get the words right here, then design it in Canva, Google Slides, or PowerPoint.</p>
      <div className="wr-slides">
        <article className="title"><strong>{space.sections.title ? Object.values(readTitle(space.sections.title.body)).filter(Boolean)[0] : 'Title slide'}</strong></article>
        {slides.map(({ key, name, text }) => <article key={key} className={countWords(text) > 70 ? 'long' : ''}><strong>{name}</strong>{toBlocks(text).map((block, index) => <p key={index}>{block.kind === 'bullet' && '• '}{block.text}</p>)}{countWords(text) > 70 && <em>{countWords(text)} words. Hard to read on a slide.</em>}</article>)}
      </div>
    </section>
  )
}

function Export({ event, spec, space }) {
  function download() {
    const written = spec.sections.filter((item) => !['title', 'outside'].includes(options(item).kind) && space.sections[item[0]]?.body?.trim())
    const bytes = makeDocx({
      title: titleLines(event, spec, space),
      header: headerOf(event, space),
      sections: written.map((item) => ({ newPage: options(item).kind === 'refs', blocks: [...(options(item).plain ? [] : [{ kind: 'heading', text: item[1] }]), ...toBlocks(fillIn(space.sections[item[0]].body, space.log).replace(/^\s*-{3,}\s*$/gm, ''))] })),
    })
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }))
    Object.assign(document.createElement('a'), { href: url, download: `${event.name} ${NAMES[spec.format]}.docx` }).click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <section className="st-panel">
      <h3>Download your {NAMES[spec.format]}</h3>
      <p className="st-muted">{spec.format === 'pages' ? 'You get a Word file with the format HOSA asks for: Arial 12, double-spaced, 1 inch margins, your names and event at the top left, and page numbers at the top right. Open it in Word or Google Docs, add your photos, then save it as one PDF.' : 'You get a Word file with all of your text, ready to copy into your design. It opens in Word or Google Docs.'}</p>
      <button type="button" className="btn btn-p" onClick={download}>Download Word file</button>
    </section>
  )
}
