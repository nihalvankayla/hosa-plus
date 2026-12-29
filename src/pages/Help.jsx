import { Link } from 'react-router-dom'
import { useAccount } from '../contexts/AccountContext.jsx'
import { useStudy } from '../contexts/StudyContext.jsx'
import { toolsFor } from '../data/tools.js'

// [question, answer, page it's about]. A question about a page only shows if your event has that page.
const QUESTIONS = [
  ['I don\'t know how to start my project', 'Open your builder and pick your talk or storyboard. "Use this plan" sets up each part with a time and a hint. When you write a section, open "What makes this section strong" to see a weak and a strong example.', '/project'],
  ['I closed my test by accident', 'It\'s saved on that device. Open Testing and press Resume. If it was timed, the clock kept running, just like the real test.', '/testing'],
  ['Can I study without my phone?', 'Yes. Open the Cards tab in Study Suite or Topic Cards, choose a topic, and press "Print study sheet" or "Print a quiz". The answer key prints on its own page.'],
  ['What is my code for?', 'You have one code, and people type it to connect with you. A teammate types it to join your team. A judge types it to score you. You can get a new one any time from My Team.'],
  ['What do my teammates and I share?', 'Your project file if you have one, one to-do list, and one-tap judging. They never see your scores, your private script, or your AI chats.'],
  ['Why don\'t I see a tool my friend has?', 'You only see tools made for your event. For example, Virtual Patients is for CPR/First Aid and EMT, because those are the events that treat emergencies.'],
  ['How is my estimated score worked out?', 'From how well you know each card, your placement test, and your practice tests, weighted like the real test. The March 4 number assumes you keep studying the way you have for the past two weeks. It is an estimate, not a promise.', '/testing'],
  ['Where do my recordings go?', 'They stay on your device. We never upload them. The one exception is the optional "check my words" box, which is off unless you turn it on: your browser may send the sound to Google or Apple to turn it into text. Survey answers you paste into Data Lab aren\'t uploaded either.', '/speech'],
  ['Do virtual patients count as medical training?', 'No. They are made-up practice cases. In a real emergency, call 911 and do only what you\'re trained to do.', '/patients'],
  ['I picked the wrong event', 'Ask an officer. They can reset it from the Officers page, and then you choose again.'],
  ['Why do some cards come back tomorrow and others next week?', 'Cards you know wait longer each time. Cards you miss come back the next day. Spacing reviews out helps you remember them for longer.'],
  ['The AI says I\'m out of questions', 'Each student gets 5 a day, and the whole chapter shares 50. They reset in the evening or at night, depending on the time of year. Everything else keeps working.'],
  ['Can I trust the AI?', 'It is usually helpful but can be wrong. Check important facts in your textbook or the official guidelines.'],
  ['Can the AI write my paper or speech?', 'No. HOSA requires your own work. The app only gives feedback on what you wrote.'],
  ['Does it work on my phone?', 'Yes. Log in with the same account and your progress follows you. PDFs you add to AI Hub stay on the device where you added them.'],
  ['Can I put it on my home screen?', 'Yes. On iPhone, open the site in Safari, tap Share, then "Add to Home Screen". On Android, open it in Chrome, tap the three dots, then "Add to Home screen" or "Install app". You still need internet to use it.'],
  ['How do I change my name or password?', 'Tap your name at the bottom of the menu to open My account.'],
  ['I forgot my password', 'Ask your lead officer for a reset code. Then tap "Forgot password?" on the login page, type the code, and pick a new password. Your progress is safe, and nobody else sees your password.'],
]

export default function Help() {
  const { event } = useStudy()
  const { officer } = useAccount()
  const tools = toolsFor(event, officer).filter((tool) => !['/help'].includes(tool.path))
  return (
    <div id="v-help" className="view active st">
      <div className="ph"><div><div className="ph-eye">Help</div><h1 className="ph-title">How HOSA+ works</h1></div></div>
      <section className="st-panel">
        <h3>Your tools for {event.name}</h3>
        <p className="st-muted">Not sure where to start? My Coach always shows the most useful next step.</p>
        <ul className="hp-tools">{tools.map((tool) => <li key={tool.path}><Link to={tool.path}><strong>{tool.name}</strong><span>{tool.text}</span></Link></li>)}</ul>
        <p className="st-muted">The <a href={event.guide} target="_blank" rel="noreferrer">official {event.name} guidelines</a> always come first. If the app and the guidelines disagree, follow the guidelines and tell an officer. If a card looks wrong, use "Report a mistake" under it.</p>
      </section>
      <section className="st-panel">
        <h3>Who can see what</h3>
        <ul className="st-facts">
          <li><strong>Officers</strong> see your name, email, event, last visit, how many cards you&apos;ve studied, your percent right, how many AI questions you&apos;ve used, your estimated score, your latest mock score, how much of your project is done, and which meetings and missions you finished.</li>
          <li><strong>Officers can&apos;t see</strong> your AI chats, planner, scripts, team to-do list, or anything written in your project in the app.</li>
          <li><strong>Teammates</strong> see your name, the shared to-do list, and your team&apos;s project file.</li>
          <li><strong>Other members</strong> see your first name and last initial in Live Arena, Mock States, and Judge Mode. A partner who judges you sees only that performance.</li>
          <li><strong>The person who runs the app</strong> looks after the database, so don&apos;t store anything very private here.</li>
          <li><strong>AI questions and drafts you ask it to review</strong> are sent to an outside AI service. Leave out names, addresses, and personal health details.</li>
        </ul>
      </section>
      <section className="st-panel">
        <h3>Common questions</h3>
        {QUESTIONS.filter(([, , path]) => !path || tools.some((tool) => tool.path === path)).map(([question, answer]) => <details className="pj-guide" key={question}><summary>{question}</summary><p>{answer}</p></details>)}
      </section>
    </div>
  )
}
