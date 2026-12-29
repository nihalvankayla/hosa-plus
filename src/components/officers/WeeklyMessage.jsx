import { useEffect, useState } from 'react'
import { SQT1_EVENTS } from '../../data/events.js'
import { loadPosts } from '../../lib/chapter.js'
import { dayKey } from '../../lib/studyEngine.js'
import { weeklyMessage } from '../../lib/weeklyMessage.js'

const nameOf = (id) => SQT1_EVENTS.find((event) => event.id === id)?.name || 'Everyone'

export default function WeeklyMessage({ missions }) {
  const [posts, setPosts] = useState([])
  const [edited, setEdited] = useState(null)
  const [note, setNote] = useState('')
  useEffect(() => {
    let alive = true
    loadPosts().then((found) => alive && setPosts(found || [])).catch((error) => console.warn('Could not load chapter dates:', error))
    return () => { alive = false }
  }, [])
  const made = weeklyMessage({ missions, posts, today: dayKey(), link: `${window.location.origin}/coach`, nameOf })
  const text = edited ?? made
  return (
    <section className="st-panel">
      <h3>Message for your group chat</h3>
      <p className="st-muted">Built from your missions and the dates you share with students. Edit it, copy it, and paste it anywhere. It never includes names or scores.</p>
      <textarea className="st-input" rows={Math.min(18, text.split('\n').length + 1)} aria-label="Message for your group chat" value={text} onChange={(event) => { setEdited(event.target.value); setNote('') }} />
      <div className="st-actions">
        <button type="button" className="btn btn-p" onClick={() => navigator.clipboard.writeText(text).then(() => setNote('Copied. Paste it in your group chat.')).catch(() => setNote('Your browser blocked copying. Select the text and copy it.'))}>Copy message</button>
        {edited !== null && <button type="button" className="st-link" onClick={() => setEdited(null)}>Undo my edits</button>}
      </div>
      {note && <p className="st-muted" role="status">{note}</p>}
    </section>
  )
}
