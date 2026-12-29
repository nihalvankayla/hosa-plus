import { useState } from 'react'
import { checkCaption } from '../../lib/safeMessaging.js'

// Safe messaging is its own line on the Mental Health Promotion score sheet.
export default function CaptionCheck() {
  const [text, setText] = useState('')
  const results = checkCaption(text)
  const bad = results.filter((item) => !item.ok).length
  return (
    <section className="st-panel">
      <h3>Check a caption before you post it</h3>
      <p className="st-muted">Judges score safe messaging. Paste a caption or script to catch risky wording. Nothing you paste is saved or sent.</p>
      <textarea className="st-input" rows={4} maxLength={3000} aria-label="Caption or script to check" placeholder="Paste a caption or script" value={text} onChange={(event) => setText(event.target.value)} />
      {results.length > 0 && (
        <div role="status">
          <p className={bad ? 'pb-warn' : 'pb-good'}>{bad ? `${bad} ${bad === 1 ? 'thing' : 'things'} to fix` : 'Looks good. Have your consultant read it too.'}</p>
          <ul className="wr-auto">{results.map((item) => <li key={item.text} className={item.ok ? '' : 'bad'}><b aria-label={item.ok ? 'Good' : 'Fix'}>{item.ok ? '✓' : '!'}</b><span>{item.text}{item.why && <small> {item.why}</small>}</span></li>)}</ul>
        </div>
      )}
    </section>
  )
}
