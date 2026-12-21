// Openings and closings that judges score in most patient-care skills.
export const HELLO = ['Wash your hands or use hand rub.', 'Greet the patient and introduce yourself.', 'Identify the patient.', 'Explain what you are going to do.']
export const DONE = ['Remove gloves safely and wash your hands or use hand rub.', 'Speak clearly and kindly to the patient the whole time.']
export const LAB_START = ['Closed-toe shoes on. Put on eye protection and gloves.']
export const LAB_END = ['Throw away tips and tubes in the correct waste.', 'Wipe down the work area with disinfectant.', 'Remove PPE and wash your hands.']
export const SCENE = ['Say that the scene is safe.', 'Open the first aid kit and put on gloves and eye protection.', 'Check responsiveness and breathing.', 'Introduce yourself and ask permission to help.']
export const CALL_911 = "Call 911: give your name, location, phone number, what happened, and the number and condition of patients. Hang up only when the dispatcher says to."

export const EPIPEN = {
  id: 'epipen', name: 'Epinephrine auto-injector', minutes: 12,
  steps: [...SCENE, 'Ask what happened and look for medical ID jewelry.', 'Send someone to call 911.', "Get the patient's auto-injector and check the medication name and expiration date.", 'Read the label for how long to hold it.', 'Hold it in your fist and remove the safety cap.', 'Hold the leg still. Press the tip firmly into the outer thigh, about halfway between hip and knee.', 'Hold it in place for the time on the label.', 'Pull it straight out without touching the used end.', 'Rub the area for 10 seconds.', 'Say the time of the injection out loud.', 'Watch for any change in the patient.', 'Hand off to EMS with the time given, and dispose of the injector safely.', ...DONE],
}
export const NALOXONE = {
  id: 'naloxone', name: 'Naloxone nasal spray', minutes: 12,
  steps: [...SCENE.slice(0, 3), 'Send someone to call 911.', 'Say the overdose signs you see: very drowsy, gurgling or choking sounds, tiny pupils, blue skin, lips, or nails.', 'Peel open the package and check the name and expiration date.', 'Hold it with your thumb on the plunger and two fingers on the nozzle.', 'Put the tip in one nostril until your fingers touch the nose.', 'Press the plunger firmly.', 'Keep checking responsiveness and breathing. Give a second dose if there is no response.', 'Report to EMS, including the time given.', ...DONE],
}
