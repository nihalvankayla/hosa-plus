import { useStudy } from '../../contexts/StudyContext.jsx'

export default function RuleCheck({ event, spec, check, onOpen }) {
  const { stats, saveChecks } = useStudy()
  const id = `rules:${event.id}`
  const done = stats.checks[id]?.done || []
  const toggle = (index) => saveChecks(id, done.includes(index) ? done.filter((item) => item !== index) : [...done, index])
  const problems = check?.items.filter((item) => !item.ok) || []
  const right = check?.items.filter((item) => item.ok) || []
  return (
    <div className="st-grid two">
      <section className="st-panel">
        <h3>Confirm these yourself</h3>
        <p className="st-muted">{done.length} of {spec.confirm.length} confirmed. Check one only after you have looked, not because you plan to.</p>
        <ul className="st-check">{spec.confirm.map((text, index) => <li key={text}><label><input type="checkbox" checked={done.includes(index)} onChange={() => toggle(index)} /><span>{text}</span></label></li>)}</ul>
        <p className="st-muted">A summary of the 2026-27 rules, not a replacement. <a className="st-link" href={event.guide} target="_blank" rel="noreferrer">Read the official guidelines</a> before you upload.</p>
      </section>
      <section className="st-panel">
        <h3>Checked by the app</h3>
        {!check && <p className="st-muted">This part turns on once your project loads.</p>}
        {check && (problems.length ? <p className="st-muted">{problems.length} left to fix.</p> : <p className="wr-clear">Everything the app can check looks good.</p>)}
        <ul className="wr-auto">
          {problems.map((item) => <li key={item.text} className="bad"><b aria-label="Not done">!</b>{item.key ? <button type="button" className="st-link" onClick={() => onOpen(item.key)}>{item.text}</button> : <span>{item.text}</span>}</li>)}
          {right.map((item) => <li key={item.text}><b aria-label="Done">✓</b><span>{item.text}</span></li>)}
        </ul>
      </section>
    </div>
  )
}
