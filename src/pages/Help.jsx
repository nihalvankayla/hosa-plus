import { Link } from 'react-router-dom'
import { useStudy } from '../contexts/StudyContext.jsx'

const START = {
  test: [
    ['Do today\'s session', '/study?start=session', 'About 5 to 10 minutes. It picks the cards for you.'],
    ['Look at your weekly plan', '/study-plan', 'Add a week to My Planner with one click.'],
    ['Take a practice test each week', '/study?tab=practice', 'It uses the same topic mix as the real test, when HOSA publishes one.'],
  ],
  project: [
    ['Open your project plan', '/presentation', 'Check off steps. Each stage has a target date.'],
    ['Write in Drafts', '/presentation?tab=drafts', 'It shows your word count and speaking time.'],
    ['Rehearse with the timer', '/presentation?tab=rehearse', 'Then score yourself on what judges look for.'],
    ['Practice with the AI judge', '/analytics', 'Choose "Judge me" and answer its questions.'],
  ],
}

const QUESTIONS = [
  ['I picked the wrong event', 'Ask an officer. They can reset it from the Officers page, and then you choose again.'],
  ['Why do some cards come back tomorrow and others next week?', 'Cards you know wait longer each time. Cards you miss come back the next day. Spacing reviews out helps you remember them for longer.'],
  ['The AI says I\'m out of questions', 'Each student gets 5 a day, and the whole chapter shares 50. They reset in the evening or at night, depending on the time of year. Everything else keeps working.'],
  ['Can I trust the AI?', 'It is usually helpful but can be wrong. Check important facts in your textbook or the official guidelines.'],
  ['Can the AI write my paper or speech?', 'No. HOSA requires your own work. The app only gives feedback on what you wrote.'],
  ['Does it work on my phone?', 'Yes. Log in with the same account and your progress follows you. PDFs you add to AI Hub stay on the device where you added them.'],
  ['Can I put it on my home screen?', 'Yes. On iPhone, open the site in Safari, tap Share, then "Add to Home Screen". On Android, open it in Chrome, tap the three dots, then "Add to Home screen" or "Install app". You still need internet to use it.'],
  ['How do I change my name or password?', 'Tap your name at the bottom of the menu to open My account.'],
  ['I forgot my password', 'Choose "Forgot password?" on the login page. If no email arrives, tell an officer.'],
]

export default function Help() {
  const { event } = useStudy()
  return (
    <div id="v-help" className="view active st">
      <div className="ph"><div><div className="ph-eye">Help</div><h1 className="ph-title">How HOSA+ works</h1></div></div>
      <section className="st-panel">
        <h3>Start here</h3>
        <ol className="st-steps">
          {START[event.kind === 'project' ? 'project' : 'test'].map(([label, to, detail]) => <li key={to}><Link to={to}><strong>{label}.</strong></Link> {detail}</li>)}
        </ol>
        <p className="st-muted">The <a href={event.guide} target="_blank" rel="noreferrer">official {event.name} guidelines</a> always come first. If the app and the guidelines disagree, follow the guidelines and tell an officer. If a card looks wrong, use "Report a mistake" under it.</p>
      </section>
      <section className="st-panel">
        <h3>Who can see what</h3>
        <ul className="st-facts">
          <li><strong>Officers</strong> see your name, email, event, last visit, how many cards you&apos;ve studied, your percent right, and how many AI questions you&apos;ve used.</li>
          <li><strong>Officers can&apos;t see</strong> your AI chats, planner, drafts, or team tasks in the app.</li>
          <li><strong>Teammates</strong> who join with your team code see your name and the shared task list.</li>
          <li><strong>The person who runs the app</strong> looks after the database, so don&apos;t store anything very private here.</li>
          <li><strong>AI questions and drafts you ask it to review</strong> are sent to an outside AI service. Leave out names, addresses, and personal health details.</li>
        </ul>
      </section>
      <section className="st-panel">
        <h3>Common questions</h3>
        {QUESTIONS.map(([question, answer]) => <details className="pj-guide" key={question}><summary>{question}</summary><p>{answer}</p></details>)}
      </section>
    </div>
  )
}
