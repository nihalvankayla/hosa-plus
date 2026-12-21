// Round-two practice for an event, from src/data/skills/<event-id>.js.
// Each activity: { id, name, steps, minutes } plus optional
//   prompts: [{ q, a, say }]  random problems with a hidden answer; `say` is read aloud
//   keep: true                a checklist worked on over weeks, so checks are saved
//   weeks                     for project stages: weeks before competition to finish by
// Presentation events also export `rubrics` ([section, [[name, what judges look for]]])
// and `drafts` ({ id, label, hint, words or minutes }).
const modules = import.meta.glob(['./skills/*.js', '!./skills/shared.js', '!./skills/project.js'])

export async function loadSkills(eventId) {
  const load = modules[`./skills/${eventId}.js`]
  if (!load) return { activities: [] }
  const { default: activities, rubrics, drafts } = await load()
  // Stage names repeat between events, so keep each event's progress separate.
  return { activities: rubrics ? activities.map((item) => ({ ...item, id: `${eventId}-${item.id}` })) : activities, rubrics, drafts }
}
