// Building blocks for judges' sheets. A sheet is { id, name, minutes, kind, items }.
//   kind 'skill':  items are [step, points]; the judge gives all or none. 70% is passing.
//   kind 'rubric': items are [name, points, what earns full points]; the judge picks a level.
// Points come from the 2026-27 HOSA rating sheets. The wording is our own summary.
export const skill = (id, name, minutes, items) => ({ id, name, minutes, kind: 'skill', items })
export const rubric = (id, name, minutes, items) => ({ id, name, minutes, kind: 'rubric', items })
export const two = (...steps) => steps.map((step) => [step, 2])
export const one = (...steps) => steps.map((step) => [step, 1])

const VOICE = ['Voice', 5, 'Easy to hear, with changes in pace, pitch, and volume']
const STAGE = ['Stage presence', 5, 'Confident posture, eye contact, and natural gestures']
const DICTION = ['Diction and grammar', 5, 'Clear words, correct terms, no "um" or "like"']
const TEAM = ['Team participation', 5, 'Everyone takes an equal, active part']
export const DELIVERY_SOLO = [VOICE, STAGE, DICTION]
export const DELIVERY = [...DELIVERY_SOLO, TEAM]

/* ── CPR and first aid ── */
export const START = two('Say the scene is safe and whether you follow Red Cross or AHA.', 'Open the first aid kit and put on PPE.')
export const HELP = two('Say the scene is safe.', 'Open the first aid kit and put on gloves and eye protection.', 'Check responsiveness and breathing.', 'Introduce yourself and ask permission to help.')
export const SHOUT = [['Answer Rescuer 1\'s call for help.', 1]]
export const EMS = two('Call 911: give your name, location, and phone number.', 'Tell them what happened, how many patients, and their condition.', 'Hang up only when the dispatcher says to.')
export const HANDS = two('Heel of one hand on the lower half of the breastbone.', 'Other hand on top.', 'Arms straight, shoulders over hands.', 'Rate of 100 to 120 a minute: 30 in 15 to 18 seconds.', 'At least 2 inches deep.', 'Count out loud.', 'Let the chest rise fully each time.')
export const COMPRESS = [...two('Kneel at the patient\'s side.', 'Move bulky clothing out of the way.', 'Patient is face up on a firm, flat surface.'), ...HANDS]
export const SEAL = two('Mask placed using the bridge of the nose as a guide.', 'Thumb and finger seal the top edge.', 'Other thumb seals the bottom edge.', 'Fingers lift the jaw to open the airway.', 'Press all around the edge to seal.', 'Two breaths, 1 second each, chest rises.')
export const EC = two('Mask on, bridge of the nose as the guide.', 'Thumb and finger make a "C" on the mask.', 'Three fingers make an "E" and lift the jaw.')
export const REPORT = [['Give EMS a full, clear report.', 4]]
export const CLEANUP = two('Remove gloves without touching the outside.', 'Put PPE in the biohazard container.', 'Use hand rub.')
export const TALK = two('Speak clearly and kindly to the patient and others.')
