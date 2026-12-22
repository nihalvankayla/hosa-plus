// Small pieces every project tool uses.
export function SaveNote({ state }) {
  return <p className={state.error ? 'st-error' : 'st-muted wr-saved'} role="status">{state.error || state.text || 'Saves by itself'}</p>
}

// How much of a time limit is used.
export function TimeBar({ seconds, limit, label }) {
  const over = seconds > limit
  const show = (value) => (limit < 100 ? `${value} sec` : `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`)
  return (
    <div className={`pb-time${over ? ' over' : ''}`} role="img" aria-label={`${label}: ${show(seconds)} of ${show(limit)}`}>
      <div><strong>{show(seconds)}</strong><span>of {show(limit)}{over ? `, ${show(seconds - limit)} too long` : ` ${label}`}</span></div>
      <div className="pb-track"><i style={{ width: `${Math.min(100, (seconds / limit) * 100)}%` }} /></div>
    </div>
  )
}

export function MoveButtons({ index, count, onMove, onRemove, name }) {
  return (
    <div className="pb-move">
      <button type="button" aria-label={`Move ${name} up`} disabled={!index} onClick={() => onMove(index, index - 1)}>↑</button>
      <button type="button" aria-label={`Move ${name} down`} disabled={index === count - 1} onClick={() => onMove(index, index + 1)}>↓</button>
      <button type="button" aria-label={`Delete ${name}`} onClick={() => onRemove(index)}>✕</button>
    </div>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function listTools(list, save) {
  return {
    set: (index, part) => save(list.map((item, at) => (at === index ? { ...item, ...part } : item))),
    add: (item) => save([...list, { id: crypto.randomUUID().slice(0, 8), ...item }]),
    remove: (index) => save(list.filter((_, at) => at !== index)),
    move: (from, to) => { const next = [...list]; next.splice(to, 0, ...next.splice(from, 1)); save(next) },
  }
}
