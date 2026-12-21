// Round-two practice for an event, from src/data/skills/<event-id>.js.
// Each activity: { id, name, steps, minutes } plus optional
//   prompts: [{ q, a, say }]  random problems with a hidden answer; `say` is read aloud
//   keep: true                a checklist worked on over weeks, so checks are saved
const modules = import.meta.glob(['./skills/*.js', '!./skills/shared.js'])

export async function loadSkills(eventId) {
  const load = modules[`./skills/${eventId}.js`]
  return load ? (await load()).default : []
}
