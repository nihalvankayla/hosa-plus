// Checks a mental health caption against common safe-messaging advice for young people. It only
// looks for wording, so a clean result still needs the team's consultant to read it.
const FLAGS = [
  [/\b(commit(ted|s|ting)?\s+suicide)\b/i, 'Say “died by suicide.”', '“Committed” makes it sound like a crime.'],
  [/\b((un)?successful|failed)\s+(suicide|attempt)|\bsuicide\s+(success|failure)/i, 'Say “died by suicide” or “survived an attempt.”', 'No death is a success, and surviving is not a failure.'],
  [/\b(overdos(e|ed|ing)|hang(ed|ing)?\s+(him|her|them|my|your)sel(f|ves)|hung\s+(him|her|them)sel(f|ves)|slit(ting)?|razor|jump(ed|ing)?\s+(off|from)|shot\s+(him|her|them)sel(f|ves)|cut(ting)?\s+(my|your|him|her|them)sel(f|ves))\b/i, 'Leave out how someone was hurt.', 'Details about methods can put people at risk.'],
  [/\b(epidemic|skyrocket\w*|plague|out of control|hopeless|no way out|only option|easy way out)\b/i, 'Use calm, hopeful words.', 'Alarming language can make struggling people feel there is no help.'],
  [/\b(crazy|psycho\w*|insane|lunatic|nutcase|nuts|schizo|the mentally ill|junkies?|addicts?|druggies?)\b/i, 'Use words that put the person first, such as “a person living with addiction.”', 'Labels add shame, and shame keeps people from getting help.'],
  [/\b(so|a little|being|totally)\s+(bipolar|ocd|adhd|depressed|psychotic)\b/i, 'Don’t use a diagnosis as slang.', 'It makes light of a real illness.'],
  [/\b(suffer(s|ing)?\s+from|victims?\s+of)\s+(depression|anxiety|bipolar|mental)/i, 'Say “living with” instead.', 'It keeps the focus on the person, not the illness.'],
  [/\b(just\s+(be|think|stay|get|cheer|smile|relax|calm|snap)\b|good vibes only|get over it|man up|toughen up|all in your head|others have it worse|could be worse)/i, 'Don’t make it sound like a choice.', 'People can’t simply decide to feel better, and hearing that can make them stop talking.'],
  [/\b(keep (it|this) (a )?secret|don.?t tell (anyone|anybody))\b/i, 'Never ask anyone to keep a secret about safety.', 'A friend in danger needs a trusted adult.'],
  [/\b(this|that|it|these signs?)\s+means?\s+you(\s+have|.re)\b|\byou\s+(definitely|probably)\s+have\b/i, 'Don’t diagnose your viewers.', 'Say “these can be signs of,” and suggest talking with a professional.'],
]
const HELP = /\b(988|741741|crisis (line|text)|text home|trusted adult|counsel(or|ing)|therapist|doctor|school nurse|helpline|hotline|get help|reach out|talk (to|with))\b/i
const HOPE = /\b(not alone|hope|recover|get(s|ting)? better|help(s|ed)?|support|you matter|can feel|heal|okay to|ok to|small step|strength|strong)\b/i
const NUMBER = /\b\d+(\.\d+)?\s?%|\b(\d+|one|two|three)\s+(in|out of)\s+(\d+|two|three|four|five|six|ten)\b/i
const SOURCE = /\b(cdc|nami|nimh|who|samhsa|source|study|studies|survey|according|research|afsp|jed)\b/i

export function checkCaption(text) {
  const words = text.trim() ? text.trim().split(/\s+/).length : 0
  if (words < 3) return []
  const found = FLAGS.flatMap(([pattern, fix, why]) => { const match = text.match(pattern); return match ? [{ ok: false, text: `“${match[0].trim()}”: ${fix}`, why }] : [] })
  return [
    ...found,
    HELP.test(text) ? { ok: true, text: 'Tells people where to get help' } : { ok: false, text: 'Add a way to get help.', why: 'Try “Talk with a trusted adult” or “Call or text 988 any time.”' },
    HOPE.test(text) ? { ok: true, text: 'Leaves people with hope' } : { ok: false, text: 'End with something hopeful or doable.', why: 'Judges look for a campaign that’s hopeful, not only sad facts.' },
    ...(NUMBER.test(text) && !SOURCE.test(text) ? [{ ok: false, text: 'Say where your number comes from.', why: 'Name the group and the year, such as CDC, 2025.' }] : []),
    ...(words > 150 ? [{ ok: false, text: `${words} words is long for a post.`, why: 'Put the main point in the first line, since most apps hide the rest.' }] : []),
    ...(found.length ? [] : [{ ok: true, text: 'No risky wording found' }]),
  ]
}
