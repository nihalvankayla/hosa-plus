// Facts and test-plan weights come from HOSA's 2026-27 guidelines (hosa.org/guidelines).
// Check them every fall: dates, topics, reading lists, and skills change.
//
// plan: [topic, percent of the test]. Topic names must match the deck in src/data/decks.
// round2: what happens after the test; practice for it lives in src/data/skills.
const GUIDES = 'https://hosa.org/wp-content/uploads/2026/'
const SKILLS = { tab: 'Skills', text: 'Top scorers perform one or more timed skills in front of judges. You need at least 70% on the skills to place.' }

// Presentation events have no written test. `rounds` says how they are judged.
const UPLOAD = 'Uploaded before competition as one PDF and judged first.'
const project = (id, name, guide, rounds, details = {}) => ({ id, name, guide: GUIDES + guide, kind: 'project', rounds, minutes: 60, ...details })
const event = (id, name, guide, details = {}) => ({ id, name, guide: GUIDES + guide, minutes: 60, ...details })

export const SQT1_EVENTS = [
  event('behavioral-health', 'Behavioral Health', '08/BH-26-27.pdf', {
    plan: [['The Mind', 25], ['Disorders & Treatments', 25], ['Prevention & Recovery', 25], ['Wellness, Stress & Coping', 15], ['Careers & Laws', 5], ['History & Systems', 5]] }),
  event('biomedical-debate', 'Biomedical Debate', '11/BD-26-27-Revised-11.2.pdf', { team: '3-4',
    topic: 'Limited healthcare resources should be allocated to patients with the greatest likelihood of long-term survival.',
    round2: { tab: 'Debate', text: 'Top teams debate head to head. You draw your side when you walk in, so prepare both. Six speeches of 2 minutes each, and at least three members must speak. The test only decides who gets in.' } }),
  event('biomedical-equipment', 'Biomedical Equipment Technician', '09/BET-26-27-Sept09.pdf', {
    plan: [['Reasoning & Troubleshooting', 24], ['Medical Devices & Public Safety', 22], ['Healthcare Safety', 16], ['Electricity & Electronics', 14], ['Healthcare IT', 14], ['Anatomy & Physiology', 10]] }),
  event('biotechnology', 'Biotechnology', '08/BT-26-27-FINAL-.pdf', { round2: SKILLS,
    plan: [['Basic Laboratory Skills', 14], ['DNA Structure & Analysis', 14], ['PCR', 14], ['Proteins', 14], ['Microbiology & Cell Culture', 12], ['Bacterial Transformation', 10], ['Immunology', 10], ['Industry & Careers', 4], ['Biotechnology in Health', 4], ['Regulation', 4]] }),
  event('clinical-laboratory-science', 'Clinical Laboratory Science / Medical Laboratory Scientist', '08/CLS_MLS-26-27-FINAL-2-1.pdf', { round2: { ...SKILLS, text: `${SKILLS.text} One skill is naming 15 pieces of lab equipment, so study the Equipment ID cards and their spelling.` },
    plan: [['Immunology', 16], ['Hematology & Hemostasis', 14], ['Clinical Chemistry', 14], ['Microbiology', 14], ['Biological Safety', 12], ['Lab Professions', 8], ['Urinalysis', 8], ['Parasitology', 8], ['Laboratory Math', 6]] }),
  event('clinical-nursing', 'Clinical Nursing', '08/CN-26-27-FINAL-2-1.pdf', { round2: SKILLS,
    plan: [['Systems, Diseases & Disorders', 60], ['Basic Care', 20], ['Care Through the Life Span', 20]] }),
  event('cpr-first-aid', 'CPR/First Aid', '10/CPR_FA-26-27-FINAL-update.pdf', { team: '2', round2: SKILLS,
    plan: [['First Aid', 60], ['Basic Life Support', 40]] }),
  event('creative-problem-solving', 'Creative Problem Solving', '08/CPS-26-27-8.31_Final.pdf', { team: '2-6',
    round2: { tab: 'Presentation', text: 'Top teams get a secret problem, 15 minutes to prepare, and up to 10 minutes to present. Your presentation score is added to your team\'s average test score.' },
    plan: [['Critical & Effective Thinking', 26], ['Problem Solving Strategies', 24], ['Constraints & Alternatives', 20], ['Logic', 20], ['Clarifying & Generating Ideas', 10]] }),
  event('dental-terminology', 'Dental Terminology', '08/DT-26-27-.pdf', {
    plan: [['Dental Care & Specialties', 30], ['Instruments', 10], ['Pharmacology & Pain', 10], ['Emergency Care', 10], ['Restorations', 10], ['Head & Neck Anatomy', 10], ['Radiography', 10], ['Lab Materials', 10]] }),
  event('emergency-medical-technician', 'Emergency Medical Technician', '10/EMT-26-27-Update.pdf', { team: '2', round2: SKILLS,
    plan: [['Patient Assessment', 20], ['Basic Life Support', 20], ['Trauma', 16], ['Pediatrics & Childbirth', 16], ['Medical Emergencies', 14], ['Environmental Emergencies', 10], ['Special Situations', 4]] }),
  event('forensic-science', 'Forensic Science', '08/Forensic-Science-26-27.pdf', { team: true,
    round2: { tab: 'Case study', text: 'Top teams analyze a secret case and type a written conclusion in 40 minutes. It is added to your team\'s average test score. Bring a charged laptop.' },
    plan: [['Crime Scene & Death Investigation', 20], ['Toxicology & Pharmacology', 20], ['History & Careers', 10], ['Anthropology', 10], ['Entomology', 10], ['Blood & Body Fluids', 10], ['DNA Analysis', 10], ['Psychology & Psychiatry', 10]] }),
  event('health-informatics', 'Health Informatics', '08/HI-26-27-FINAL-1-2.pdf', {
    plan: [['Data Analytics', 28], ['Information Systems', 12], ['Data Governance', 12], ['Privacy & Security', 12], ['Research Study & Design', 12], ['History, Careers & Roles', 8], ['Data Integrity & Quality', 8], ['Ethics', 4], ['Emerging Technologies', 4]] }),
  event('healthcare-administration', 'Healthcare Administration', '08/HCA-26-27-FINAL-1.pdf', {
    plan: [['Global Delivery Systems', 10], ['Leadership & Management', 10], ['Organization Design', 10], ['Motivation & Conflict', 10], ['Teams & Effectiveness', 10], ['Communication', 10], ['Improving Quality', 10], ['Strategy & Mission', 10], ['Policy & Regulation', 10], ['Consumers & Ethics', 10]] }),
  event('human-growth-development', 'Human Growth & Development', '08/HGD-26-27.pdf', {
    plan: [['Childhood & Adolescence', 22], ['Government, Culture & Family', 20], ['Theories of Development', 16], ['Adulthood', 15], ['Aging, End of Life & Grief', 15], ['Prenatal & Infancy', 12]] }),
  event('medical-law-ethics', 'Medical Law & Ethics', '08/MLE-26-27.pdf', {
    plan: [['Legal Environment', 35], ['Healthcare Environment', 35], ['Bioethical Issues', 25], ['The Basics', 5]] }),
  event('medical-math', 'Medical Math', '10/MM-26-27-Updated-10.17.pdf', { minutes: 90,
    tip: 'You write in your answers, so there are no choices to pick from. Work each problem before looking at the options here. Round to the nearest whole number unless told otherwise, and always round children\'s doses down.',
    plan: [['Dosages & IV', 35], ['Measurement & Conversion', 30], ['Dilutions & Concentrations', 30], ['Math Essentials', 5]] }),
  event('medical-reading', 'Medical Reading', '08/MR-26-27.pdf', {
    tip: 'All 50 questions come from five assigned books, 10 from each. Reading the books is what wins this event. The cards here only cover background ideas.',
    round2: { tab: 'Books', text: '' } }),
  event('medical-spelling', 'Medical Spelling', '08/MS-26-27-FINAL-1.pdf', {
    round2: { tab: 'Spelldown', text: 'Top scorers spell words out loud. You get 2 minutes per word, no paper, and must say the word before and after spelling it.' } }),
  event('medical-terminology', 'Medical Terminology', '08/MT-26-27.pdf', {
    tip: 'Word parts are 45% of the test. The rest is spread evenly across the body systems.',
    plan: [['Conditions & Signs', 30], ['Body Systems', 25], ['Root Words', 17], ['Prefixes', 10], ['Suffixes', 10], ['Break It Down', 8]] }),
  event('nursing-assisting', 'Nursing Assisting', '09/NA-26-27-9.29.pdf', { round2: SKILLS,
    plan: [['Providing & Reporting Care', 30], ['Anatomy & Physiology', 20], ['Disabilities & Disorders', 20], ['Infection Control & Safety', 14], ['Communication & Culture', 10], ['Roles & Responsibilities', 6]] }),
  event('nutrition', 'Nutrition', '08/Nut-26-27.pdf', {
    plan: [['Medical Nutrition Therapy', 20], ['Carbs, Fats & Proteins', 15], ['Vitamins & Minerals', 15], ['Nutrition Through Life', 15], ['Water & Electrolytes', 10], ['Digestion & Metabolism', 10], ['Food Illness & Allergies', 10], ['Culture & Food Habits', 5]] }),
  event('occupational-therapy', 'Occupational Therapy', '09/OT-26-27-9.22.pdf', { round2: SKILLS,
    plan: [['Physical Conditions', 20], ['Wellness & Mental Health', 20], ['Across the Lifespan', 20], ['The Profession', 10], ['Models of Practice', 10], ['Activity Analysis', 10], ['Ethics & Safety', 10]] }),
  event('pathophysiology', 'Pathophysiology', '08/Patho-26-27-FINAL-1.pdf', {
    plan: [['Disease Process', 12], ['Circulatory & Lymphatic', 12], ['Digestive', 12], ['Musculoskeletal', 10], ['Nervous & Senses', 10], ['Integumentary', 8], ['Respiratory', 8], ['Endocrine', 8], ['Mental Disorders', 8], ['Reproductive', 6], ['Urinary', 6]] }),
  event('pharmacology', 'Pharmacology', '08/Pharm-26-27.pdf', {
    plan: [['Drug Names, Classes & Actions', 30], ['Drug Administration', 20], ['Basic Concepts', 15], ['Ethics & Law', 10], ['Children & Older Adults', 10], ['Dosage & Conversions', 10], ['Technology', 5]] }),
  event('pharmacy-science', 'Pharmacy Science', '10/Rx-26-27-Update.pdf', { round2: { ...SKILLS, text: `${SKILLS.text} One skill is naming 15 pieces of equipment, so study the Equipment ID cards and their spelling.` },
    plan: [['Disorders & Treatments', 46], ['Law, Ethics & Safety', 10], ['Terms & Abbreviations', 10], ['Dosage Forms & Routes', 10], ['Compounding', 10], ['Concentration & Dilution', 10], ['History & Settings', 4]] }),
  event('phlebotomy', 'Phlebotomy', '09/PHL-26-27-9.29.pdf', { round2: SKILLS,
    plan: [['Obtaining Blood Samples', 42], ['Safety, Law & Ethics', 18], ['Collection & Processing', 16], ['Organization & Communication', 16], ['Terminology & Anatomy', 8]] }),
  event('sports-medicine', 'Sports Medicine', '08/SM-26-27-FINAL.pdf', { round2: { ...SKILLS, text: `${SKILLS.text} That 70% counts only the taping and wrapping skills.` },
    plan: [['Prevention & Wellness', 30], ['Evaluation & Assessment', 18], ['Range of Motion', 12], ['Immediate & Emergency Care', 16], ['Therapeutic Intervention', 16], ['Administration & Professional Duties', 8]] }),
  event('surgical-technologist', 'Surgical Technologist', '08/ST-26-27-FINAL-1-1.pdf', { round2: { ...SKILLS, text: `${SKILLS.text} One skill is naming 15 instruments, so study those cards and their spelling.` },
    plan: [['Instruments & Supplies', 30], ['Asepsis & Sterility', 20], ['Surgical Anatomy', 20], ['The Profession', 10], ['Environment & Safety', 10], ['Hemostasis & Wounds', 10]] }),
  event('veterinary-science', 'Veterinary Science', '12/VS-26-27-Dec-9-V2.pdf', { round2: { ...SKILLS, text: `${SKILLS.text} You may also have to name equipment and dog and cat breeds, so study those cards and look at photos.` },
    plan: [['Anatomy & Physiology', 24], ['Disease & Prevention', 14], ['Emergency & First Aid', 12], ['Surgery', 12], ['Nutrients', 10], ['Clinical Practice', 10], ['Behavior', 6], ['Zoonoses', 6], ['Ethics, Law & Safety', 6]] }),
  event('world-health-disparities', 'World Health & Disparities', '08/WHD-26-27.pdf', {
    plan: [['Disparities & Diversity', 40], ['What Is Health', 20], ['Treatment & Decisions', 20], ['Reducing Disparities', 20]] }),

  project('community-awareness', 'Community Awareness', '12/CA-26-27-Dec-9.pdf', [`Portfolio of your campaign, up to 12 pages. ${UPLOAD}`, 'A 5-minute presentation with notecards only.'], { team: '2-6' }),
  project('health-policy-writing', 'Extemporaneous Writing: Health Policy', '08/EWHP-26-27-FINAL-1.pdf', ['A letter to a policymaker on a secret topic, written on your own laptop in 60 minutes.']),
  project('family-medicine-physician', 'Family Medicine Physician', '08/FMP-26-27-.pdf', ['Research, at least two interviews, and a live presentation to your peers. Upload the interview form on time or lose 15 points.', 'A 10-minute presentation to judges.']),
  project('health-career-display', 'Health Career Display', '08/Health-Career-Display-26-27.pdf', [`Outline of up to 16 slides with a photo of your board. ${UPLOAD}`, 'Top teams give a 5-minute presentation with their display.'], { team: '2' }),
  project('medical-innovation', 'Medical Innovation', '09/MI-26-27-9.25.pdf', [`Outline of up to 13 slides. ${UPLOAD}`, 'Top teams give a 5-minute presentation with their prototype and exhibit.'], { team: '2-4' }),
  project('mental-health-promotion', 'Mental Health Promotion', '10/MHP-26-27-Update-Oct-2026.pdf', [`Social media campaign with public links and a consultant form. ${UPLOAD}`, 'A 5-minute presentation of the campaign.'], { team: '2-6' }),
  project('mrc-partnership', 'MRC Partnership', '08/MRC-26-27.pdf', [`Portfolio of your work with a local Medical Reserve Corps unit, up to 16 pages. ${UPLOAD}`, 'A 5-minute presentation with notecards only.'], { team: '2-6' }),
  project('prepared-speaking', 'Prepared Speaking', '08/Prepared-Speaking-26-27.pdf', ['A speech of up to 5 minutes with notecards only and no microphone.'], { topic: 'Redefine the Standard' }),
  project('public-health', 'Public Health', '09/PH-26-27-9.5-FINAL.pdf', ['A 3-minute video trailer that makes judges want to see your full presentation.', 'Top teams give the full 10-minute presentation. Props and costumes are welcome.'], { team: '2-6', topic: 'Fact-Check Your Feed: Taking Down Health Myths Before They Spread' }),
  project('public-service-announcement', 'Public Service Announcement', '10/PSA-26-27-10.6.pdf', ['A video of 30 seconds or less, with forms and Brain Health certificates, uploaded before competition.', 'A 5-minute presentation about how you made it.'], { team: '2-6', topic: 'Maintain My Brain: Practicing the Pillars of Brain Health' }),
  project('research-poster', 'Research Poster', '08/Research-Poster-26-27.pdf', [`A research poster with data your team collected. ${UPLOAD}`, 'Top teams give a 5-minute presentation with the printed poster.'], { team: '2-4' }),
  project('researched-persuasive-writing', 'Researched Persuasive Writing & Speaking', '08/RPWS-26-27.pdf', [`A 2-page paper for or against the topic. ${UPLOAD}`, 'A speech of up to 5 minutes with notecards only.'], { topic: 'Should Pharmaceutical Companies Advertise?' }),
]

// A short description for the AI, so its help matches the student's event.
export function describeEvent(event) {
  return [
    `HOSA event: ${event.name}.`,
    event.topic && `This year's topic: "${event.topic}"`,
    event.plan && `Official test topics: ${event.plan.map(([topic, percent]) => `${topic} (${percent}%)`).join(', ')}.`,
    event.rounds && `There is no written test. How it is judged: ${event.rounds.join(' Then: ')}`,
    event.round2?.text && `Round two: ${event.round2.text}`,
  ].filter(Boolean).join(' ')
}
