import { useRef, useState } from 'react'
import { MAX_PDF_MB, readPdf } from '../../lib/pdfExtract.js'

const KINDS = { pdf: 'PDF', notes: 'Notes', ai: 'AI notes' }

export default function Sources({ sources, onAdd, onToggle, onRemove, onAiNotes, busy }) {
  const [reading, setReading] = useState('')
  const [error, setError] = useState('')
  const [form, setForm] = useState(null) // 'notes' | 'ai' | null
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [over, setOver] = useState(false)
  const picker = useRef(null)

  async function addFiles(files) {
    setError('')
    for (const file of files) {
      if (!/\.pdf$/i.test(file.name)) { setError(`${file.name} is not a PDF. For other files, copy the text and use "Paste notes".`); continue }
      try {
        setReading(`Opening ${file.name}...`)
        const pages = await readPdf(file, (page, total) => { if (page === total || page % 5 === 0) setReading(`Reading page ${page} of ${total}...`) })
        await onAdd({ title: file.name.replace(/\.pdf$/i, ''), kind: 'pdf', pages })
      } catch (problem) {
        console.error(problem)
        setError(problem.name === 'QuotaExceededError' ? 'This browser is out of storage space. Remove a source you no longer need.' : problem.readable ? problem.message : 'That PDF could not be read. Refresh the page and try again.')
      }
    }
    setReading('')
    if (picker.current) picker.current.value = ''
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    try {
      if (form === 'notes') await onAdd({ title: title.trim(), kind: 'notes', pages: [text.trim()] })
      else await onAiNotes(title.trim())
      setForm(null)
      setTitle('')
      setText('')
    } catch (problem) {
      setError(problem.message)
    }
  }

  return (
    <section className={`hub-panel hub-sources${over ? ' over' : ''}`} aria-label="Sources"
      onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); if (!reading) addFiles([...e.dataTransfer.files]) }}>
      <h2>Sources</h2>
      <p className="st-muted">Add your class notes or textbook PDFs and the AI will use them. Drop files here or:</p>
      <input ref={picker} type="file" accept=".pdf,application/pdf" multiple hidden onChange={(e) => addFiles([...e.target.files])} />
      <div className="hub-buttons">
        <button type="button" className="btn btn-p" onClick={() => picker.current.click()} disabled={Boolean(reading)}>Upload PDF</button>
        <button type="button" className="btn btn-o" onClick={() => setForm(form === 'notes' ? null : 'notes')}>Paste notes</button>
        <button type="button" className="btn btn-o" onClick={() => setForm(form === 'ai' ? null : 'ai')}>AI notes</button>
      </div>
      {reading && <p className="hub-status" role="status">{reading}</p>}
      {error && <p className="st-error" role="alert">{error}</p>}

      {form && (
        <form onSubmit={submit} className="hub-form">
          <label className="st-label" htmlFor="source-title">{form === 'ai' ? 'Topic for the AI to write about' : 'Title'}</label>
          <input id="source-title" className="st-input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} required />
          {form === 'notes' && (
            <>
              <label className="st-label" htmlFor="source-text">Notes</label>
              <textarea id="source-text" className="st-input" rows={6} value={text} onChange={(e) => setText(e.target.value)} required />
            </>
          )}
          {form === 'ai' && <p className="st-muted">Uses one AI question. It writes from general knowledge, not the web, so double-check key facts.</p>}
          <button type="submit" className="btn btn-p" disabled={busy || !title.trim() || (form === 'notes' && !text.trim())}>{busy ? 'Writing...' : 'Add'}</button>
        </form>
      )}

      <ul>
        {sources.map((source) => (
          <li key={source.id}>
            <label><input type="checkbox" checked={source.active} onChange={() => onToggle(source)} /><span>{source.title}</span></label>
            <small>{KINDS[source.kind]}{source.kind === 'pdf' && ` · ${source.pages.length} ${source.pages.length === 1 ? 'page' : 'pages'}`}
              <button type="button" className="st-link" onClick={() => onRemove(source)} aria-label={`Remove ${source.title}`}>Remove</button></small>
          </li>
        ))}
      </ul>
      {!sources.length && !reading && <p className="st-muted">No sources yet. The AI will use general knowledge.</p>}
      <p className="hub-fine">Files stay on this device (up to {MAX_PDF_MB} MB each). Only passages that match your question are sent to the AI, so don&apos;t add anything private.</p>
    </section>
  )
}
