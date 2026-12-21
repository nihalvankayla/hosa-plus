// Speech goals follow what the rubric scores: persuasive evidence, logical flow, relevance, delivery.
const DELIVERY = ['Speak clearly without filler words.', 'Look at the judges.', 'Stop when time is up. No timers or warnings are allowed, so learn how 2 minutes feels.']

export default [
  { id: 'aff-1', name: '1. First affirmative speech', minutes: 2, steps: ['State the resolution and that you support it.', 'Define "limited resources" and "long-term survival".', 'Give two or three clear reasons.', 'Back each one with evidence and say where it came from.', 'Explain your safeguards for fairness.', ...DELIVERY] },
  { id: 'neg-1', name: '2. First negative speech', minutes: 2, steps: ['State that you oppose the resolution.', 'Answer the affirmative\'s strongest point directly.', 'Challenge a definition or assumption.', 'Give evidence for your answer.', ...DELIVERY] },
  { id: 'neg-2', name: '3. Second negative speech', minutes: 2, steps: ['Present your own two or three arguments.', 'Give evidence for each.', 'Offer a better way to allocate resources.', 'Use a real example.', ...DELIVERY] },
  { id: 'aff-2', name: '4. Second affirmative speech', minutes: 2, steps: ['Answer each new negative argument.', 'Point out what they did not answer.', 'Rebuild your main argument with new evidence.', ...DELIVERY] },
  { id: 'neg-close', name: '5. Negative summary', minutes: 2, steps: ['Name the one or two issues that decide the debate.', 'Show why your side wins each.', 'Do not add new arguments.', 'End with one memorable sentence.', ...DELIVERY] },
  { id: 'aff-close', name: '6. Affirmative summary', minutes: 2, steps: ['Name the one or two issues that decide the debate.', 'Answer the negative summary.', 'Remind judges of your best evidence.', 'End with one memorable sentence.', ...DELIVERY] },
  { id: 'rebuttal', name: 'Rebuttal drill', minutes: 2, steps: ['"They said..." Restate the point fairly.', '"But..." Say why it is wrong or weak.', '"Because..." Give evidence.', '"Therefore..." Say why it matters to the debate.'], prompts: [
    { q: 'They said: "Saving the most life-years does the most good."', a: 'Ideas: predictions for one person are uncertain; it can favor the already healthy and wealthy; need and equal worth also matter.' },
    { q: 'They said: "This is discrimination against older people."', a: 'Ideas: the standard is prognosis, not age; a healthy 70-year-old can outrank a very ill 40-year-old; add an appeals process.' },
    { q: 'They said: "First come, first served is the fairest."', a: 'Ideas: it rewards people with transport, money, and information; it ignores urgency and benefit.' },
    { q: 'They said: "A lottery treats everyone equally."', a: 'Ideas: it could give the last ventilator to someone who cannot benefit; it may work best as a tiebreaker.' },
    { q: 'They said: "Doctors already do this with organ transplants."', a: 'Ideas: transplant rules also weigh urgency and other factors; organs are always scarce, but most resources are not.' },
    { q: 'They said: "Survival scores hurt disadvantaged groups."', a: 'Ideas: adjust for disadvantage; use short-term survival; review outcomes for bias.' },
  ] },
  { id: 'full-prep', name: 'Team preparation checklist', keep: true, steps: ['Read the free articles listed in the official guidelines.', 'Everyone can argue BOTH sides. You draw your side when you walk in.', 'Write three affirmative and three negative arguments with sources.', 'Write an answer to each argument.', 'Print your notes. Only paper is allowed.', 'Assign speakers. At least three people must speak.', 'Run a full timed practice debate.', 'Practice sitting quietly and respectfully while others speak.'] },
]
