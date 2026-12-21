// What an event involves: team size, rounds, topic, and test outline.
export default function EventInfo({ event, title = 'Your event' }) {
  const team = event.team === true ? 'Team event' : event.team ? `Team of ${event.team}` : 'Individual event'
  return (
    <section className="st-panel">
      <h3>{title}</h3>
      {event.topic && <p className="st-answer"><strong>This year&apos;s topic:</strong> {event.topic}</p>}
      <ul className="st-facts">
        <li><strong>{team}</strong></li>
        {event.rounds?.map((round, index) => <li key={round}><strong>{event.rounds.length > 1 ? `Round ${index + 1}:` : 'How it works:'}</strong> {round}</li>)}
        {!event.rounds && <li><strong>Round one:</strong> 50-question test in {event.minutes} minutes{event.team ? '. Your scores are averaged.' : '.'}</li>}
        {event.round2?.text && <li><strong>Round two:</strong> {event.round2.text}</li>}
        {event.tip && <li>{event.tip}</li>}
      </ul>
      {event.plan && (
        <>
          <p className="st-muted">What&apos;s on the test. Your cards and practice tests follow this mix.</p>
          <div className="st-weights">
            {event.plan.map(([topic, percent]) => (
              <div key={topic}><span>{topic}</span><div className="st-bar"><span style={{ width: `${percent}%` }} /></div><strong>{percent}%</strong></div>
            ))}
          </div>
        </>
      )}
      <p className="st-muted"><a href={event.guide} target="_blank" rel="noreferrer">Read the official 2026-27 guidelines (PDF)</a>. State and regional rules can differ, so ask your advisor.</p>
    </section>
  )
}
