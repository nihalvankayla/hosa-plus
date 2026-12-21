import { useCallback, useEffect, useState } from 'react'
import { addPosts, changePost, deletePost, EVENT_TYPES, loadPosts, sortEvents, sortNotes } from '../../lib/chapter.js'
import { dueLabel } from '../../lib/planner.js'
import { dayKey } from '../../lib/studyEngine.js'

// Notes and dates written before the board was shared were kept only on the officer's device.
const OLD = { note: 'hosa-plus-officer-notes', event: 'hosa-plus-officer-events' }
const COPIED = 'hosa-plus-officer-copied'

export default function Board({ kind }) {
  const [posts, setPosts] = useState(null)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ title: '', body: '', date: '', type: 'meeting', share: false })
  const [saving, setSaving] = useState(false)
  const [old, setOld] = useState(() => readOld(kind))
  const today = dayKey()
  const isEvent = kind === 'event'

  const load = useCallback(() => loadPosts().then((found) => { setPosts(found); setError('') })
    .catch((problem) => { console.error(problem); setError('The board did not load. Check your connection and try again.') }), [])
  useEffect(() => { load() }, [load])

  async function act(action) {
    setSaving(true)
    try {
      await action()
      await load()
      return true
    } catch (problem) {
      console.error(problem)
      setError('That did not save. Check your connection and try again.')
      return false
    } finally {
      setSaving(false)
    }
  }

  async function submit(event) {
    event.preventDefault()
    const post = isEvent
      ? { kind, title: form.title.trim(), body: form.body.trim(), event_date: form.date, event_type: form.type, for_students: form.share }
      : { kind, title: '', body: form.body.trim(), for_students: form.share }
    if (!(isEvent ? post.title && post.event_date : post.body)) return
    if (await act(() => addPosts([post]))) setForm({ title: '', body: '', date: '', type: 'meeting', share: false })
  }

  async function copyOld() {
    if (await act(() => addPosts(old))) {
      const done = readList(COPIED)
      localStorage.setItem(COPIED, JSON.stringify([...done, kind]))
      setOld([])
    }
  }

  function remove(post) {
    if (window.confirm(`Delete this ${isEvent ? 'date' : 'note'} for everyone?`)) act(() => deletePost(post.id))
  }

  const set = (field) => (event) => setForm({ ...form, [field]: event.target.type === 'checkbox' ? event.target.checked : event.target.value })
  const shown = posts && (isEvent ? sortEvents(posts) : sortNotes(posts))
  const upcoming = isEvent && shown ? shown.filter((post) => post.event_date >= today) : shown
  const past = isEvent && shown ? shown.filter((post) => post.event_date < today).reverse() : []
  const item = (post) => <Post key={post.id} post={post} today={today} busy={saving} onChange={(change) => act(() => changePost(post.id, change))} onDelete={() => remove(post)} />

  return (
    <>
      {error && <p className="st-error" role="alert">{error} <button type="button" className="st-link" onClick={load}>Reload</button></p>}
      {old.length > 0 && (
        <section className="st-panel">
          <p>You have {old.length} older {isEvent ? (old.length === 1 ? 'date' : 'dates') : (old.length === 1 ? 'note' : 'notes')} saved only on this device.</p>
          <button type="button" className="btn btn-o" onClick={copyOld} disabled={saving}>Share with other officers</button>
        </section>
      )}
      <div className="st-grid two">
        <section className="st-panel">
          <h3>{isEvent ? 'Coming up' : 'Notes'}</h3>
          {!shown && !error && <p className="st-muted">Loading...</p>}
          {upcoming && !upcoming.length && <p className="st-muted">{isEvent ? 'Nothing coming up yet.' : 'No notes yet.'}</p>}
          {upcoming && <ul className="bd-list">{upcoming.map(item)}</ul>}
          {past.length > 0 && <details className="pj-guide"><summary>Past dates ({past.length})</summary><div><ul className="bd-list">{past.map(item)}</ul></div></details>}
        </section>
        <form className="st-panel" onSubmit={submit}>
          <h3>{isEvent ? 'Add a date' : 'Write a note'}</h3>
          {isEvent && (
            <>
              <label className="st-label" htmlFor="post-title">Title</label>
              <input id="post-title" className="st-input" maxLength={120} required value={form.title} onChange={set('title')} />
              <label className="st-label" htmlFor="post-date">Date</label>
              <input id="post-date" className="st-input" type="date" required value={form.date} onChange={set('date')} />
              <label className="st-label" htmlFor="post-type">Type</label>
              <select id="post-type" className="st-input" value={form.type} onChange={set('type')}>{Object.entries(EVENT_TYPES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
            </>
          )}
          <label className="st-label" htmlFor="post-body">{isEvent ? 'Details (optional)' : 'Note'}</label>
          <textarea id="post-body" className="st-input" rows={4} maxLength={3000} required={!isEvent} value={form.body} onChange={set('body')} />
          <label className="bd-share"><input type="checkbox" checked={form.share} onChange={set('share')} /> <span>Show to students</span></label>
          <p className="st-muted">{form.share ? 'Anyone with a HOSA+ account will see this. Leave out phone numbers, addresses, and private details.' : 'Only officers will see this.'}</p>
          <button type="submit" className="btn btn-p" disabled={saving}>{saving ? 'Saving...' : isEvent ? 'Add date' : 'Post note'}</button>
        </form>
      </div>
    </>
  )
}

function Post({ post, today, busy, onChange, onDelete }) {
  return (
    <li>
      {post.event_date && <small>{EVENT_TYPES[post.event_type] || 'Date'} · {dueLabel(post.event_date, today)}</small>}
      {post.title && <strong>{post.title}</strong>}
      {post.body && <p>{post.body}</p>}
      <small>{post.pinned && 'Pinned · '}{post.author_name} · {post.for_students ? 'Students can see this' : 'Officers only'}</small>
      <div>
        {post.kind === 'note' && <button type="button" className="st-link" disabled={busy} onClick={() => onChange({ pinned: !post.pinned })}>{post.pinned ? 'Unpin' : 'Pin'}</button>}
        <button type="button" className="st-link" disabled={busy} onClick={() => onChange({ for_students: !post.for_students })}>{post.for_students ? 'Hide from students' : 'Show to students'}</button>
        <button type="button" className="st-link" disabled={busy} onClick={onDelete}>Delete</button>
      </div>
    </li>
  )
}

function readList(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

function readOld(kind) {
  if (readList(COPIED).includes(kind)) return []
  return readList(OLD[kind]).map((item) => (kind === 'event'
    ? { kind, title: String(item.title || 'Untitled').slice(0, 120), body: String(item.description || '').slice(0, 3000), event_date: item.date, event_type: EVENT_TYPES[item.type] ? item.type : 'meeting', for_students: false }
    : { kind, title: '', body: String(item.text || '').slice(0, 3000), for_students: false }
  )).filter((post) => (kind === 'event' ? post.event_date : post.body))
}
