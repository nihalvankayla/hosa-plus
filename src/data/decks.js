// Loads an event's cards from src/data/decks/<event-id>.js.
// Card formats in those files:
//   ['Term', 'Definition']
//   ['Question?', 'Answer', ['wrong', 'wrong', 'wrong'], 'Why']
//   Spelling decks: ['correct spelling', 'meaning', ['misspelling', 'misspelling', 'misspelling']]
const modules = import.meta.glob('./decks/*.js')

export async function loadDeck(event) {
  const load = modules[`./decks/${event.id}.js`]
  if (!load) throw new Error(`No study deck for ${event.id}`)
  return orderDeck(buildDeck(event.id, await load()), event.plan)
}

export function buildDeck(eventId, module) {
  const isSpelling = module.kind === 'spelling'
  return Object.entries(module.default).flatMap(([topic, entries]) =>
    entries.map(([term, definition, wrong, why]) => ({
      // Progress is saved under this id, so rewording a term starts that card over.
      id: `${eventId}:${slug(term)}`,
      topic,
      term,
      definition,
      wrong,
      why,
      kind: isSpelling ? 'spelling' : wrong ? 'question' : 'term',
    })),
  )
}

// Mixes topics so new cards arrive in proportion to the official test. Topics outside the
// written test, such as equipment identification, come in at a slower pace.
export function orderDeck(cards, plan) {
  const weights = new Map(plan)
  const seen = {}
  return cards
    .map((card) => {
      seen[card.topic] = (seen[card.topic] || 0) + 1
      return { card, rank: seen[card.topic] / (plan ? weights.get(card.topic) || 8 : 1) }
    })
    .sort((a, b) => a.rank - b.rank)
    .map(({ card }) => card)
}

function slug(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80)
}
