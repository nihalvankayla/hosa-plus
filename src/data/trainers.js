// Event Lab trainers: [id, name, description, icon, events it's for]. Only list an event when
// its test or skills really include this. The screens are in src/pages/EventLab.jsx.
export const TRAINERS = [
  ['bench', 'Biotech Bench', 'Read gels and dial micropipettes', '⚗', ['biotechnology', 'clinical-laboratory-science', 'forensic-science']],
  ['math', 'Endless Math', 'New dosage and lab problems every time', '∑', ['medical-math', 'pharmacology', 'pharmacy-science', 'biotechnology', 'clinical-laboratory-science']],
  ['cpr', 'CPR Rhythm Trainer', 'Your phone feels your compressions', '⚡', ['cpr-first-aid', 'emergency-medical-technician']],
  ['vitals', 'Vitals Trainer', 'Hear a blood pressure and read the gauge', '◴', ['nursing-assisting', 'clinical-nursing', 'emergency-medical-technician', 'occupational-therapy']],
  ['words', 'Word Forge', 'Build and decode medical words', '⌘', ['medical-terminology', 'medical-spelling']],
  ['evidence', 'Evidence Room', 'Solve three murder cases', '⌕', ['forensic-science']],
  ['spatter', 'Spatter Angles', 'Calculate the angle of impact', '◭', ['forensic-science']],
  ['debate', 'Debate Floor', 'Coin toss, six speeches, argument map', '⚔', ['biomedical-debate']],
  ['problem', 'Problem Room', 'Secret problem, 15 minutes to solve it', '✉', ['creative-problem-solving']],
  ['draw', 'Order of Draw', 'Fill tubes in the right order', '▮', ['phlebotomy']],
  ['triage', 'Triage Rush', '15 seconds to tag each patient', '⚑', ['emergency-medical-technician']],
  ['angles', 'Joint Angles', 'Read joints like a goniometer', '∠', ['sports-medicine']],
  ['spelldown', 'Spelldown', 'Hear it, spell it, two minutes a word', '✎', ['medical-spelling']],
  ['pictures', 'Picture ID', 'Name real equipment from photos', '▣', ['clinical-laboratory-science', 'pharmacy-science', 'surgical-technologist', 'veterinary-science', 'biomedical-equipment']],
  ['diagnosis', 'Mystery Diagnosis', 'Five clues. Name the disease in as few as you can', '?', ['pathophysiology', 'clinical-nursing', 'nursing-assisting', 'medical-terminology', 'pharmacy-science', 'emergency-medical-technician']],
]
// Two quick games that use an event's own cards.
export const GAMES = [
  ['codeblue', 'Code Blue', 'Answer fast to keep the heart beating', '♥'],
  ['linkup', 'Link Up', 'Sort 16 terms into 4 hidden groups', '⧉'],
]
export const trainersFor = (eventId) => TRAINERS.filter(([, , , , events]) => events.includes(eventId))
