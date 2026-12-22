const NURSING = ['clinical-nursing', 'nursing-assisting']
const RESCUE = ['cpr-first-aid', 'emergency-medical-technician']
// Event Lab trainers: [id, name, description, icon, events it's made for]. Every trainer is open
// to everyone. The screens are in src/pages/EventLab.jsx.
export const TRAINERS = [
  ['codeblue', 'Code Blue', 'Answer fast to keep the heart beating', '♥', 'all'],
  ['linkup', 'Link Up', 'Sort 16 terms into 4 hidden groups', '⧉', 'all'],
  ['bench', 'Biotech Bench', 'Read gels and dial micropipettes', '⚗', ['biotechnology', 'clinical-laboratory-science', 'forensic-science']],
  ['math', 'Endless Math', 'New dosage and lab problems every time', '∑', ['medical-math', 'pharmacology', 'pharmacy-science', 'biotechnology', 'clinical-laboratory-science', ...NURSING]],
  ['cpr', 'CPR Rhythm Trainer', 'Your phone feels your compressions', '⚡', [...RESCUE, 'sports-medicine', ...NURSING]],
  ['vitals', 'Vitals Trainer', 'Hear a blood pressure and read the gauge', '◴', [...NURSING, 'emergency-medical-technician', 'sports-medicine', 'occupational-therapy', 'phlebotomy']],
  ['words', 'Word Forge', 'Build and decode medical words', '⌘', ['medical-terminology', 'medical-spelling', 'medical-reading', 'dental-terminology', 'pathophysiology', 'human-growth-development', 'surgical-technologist']],
  ['evidence', 'Evidence Room', 'Solve three murder cases', '⌕', ['forensic-science']],
  ['spatter', 'Spatter Angles', 'Calculate the angle of impact', '◭', ['forensic-science']],
  ['debate', 'Debate Floor', 'Coin toss, six speeches, argument map', '⚔', ['biomedical-debate', 'medical-law-ethics', 'health-policy-writing', 'researched-persuasive-writing']],
  ['problem', 'Problem Room', 'Secret problem, 15 minutes to solve it', '✉', ['creative-problem-solving', 'medical-innovation']],
  ['draw', 'Order of Draw', 'Fill tubes in the right order', '▮', ['phlebotomy', 'clinical-laboratory-science', 'clinical-nursing']],
  ['triage', 'Triage Rush', '15 seconds to tag each patient', '⚑', [...RESCUE]],
  ['angles', 'Joint Angles', 'Read joints like a goniometer', '∠', ['sports-medicine', 'occupational-therapy']],
  ['spelldown', 'Spelldown', 'Hear it, spell it, two minutes a word', '✎', ['medical-spelling', 'medical-terminology']],
  ['pictures', 'Picture ID', 'Name real equipment from photos', '▣', ['clinical-laboratory-science', 'pharmacy-science', 'surgical-technologist', 'veterinary-science', 'biomedical-equipment', 'biotechnology']],
]
export const trainersFor = (eventId) => TRAINERS.filter(([, , , , events]) => events !== 'all' && events.includes(eventId))
