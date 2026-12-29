import { fromBank, mix } from './desk.js'

const OK = 'Allowed'
const BAD = 'Violation'
export const PRIVACY = [
  ['A nurse tells the next shift about each patient in a closed report room.', OK, 'Sharing information to treat a patient is allowed.'],
  ['An aide posts a photo of an unusual X-ray. No name shows, but the caption gives the date and the town.', BAD, 'Dates and small locations can identify someone. Removing the name isn’t enough.'],
  ['A clerk opens her neighbor’s chart to see why the ambulance came.', BAD, 'You may only open records you need for your job. Systems log every look.'],
  ['A receptionist calls out, “Maria Lopez?” in the waiting room.', OK, 'Calling a name is an incidental disclosure. Saying why she’s there would not be.'],
  ['A clinic faxes records to a specialist who is treating the patient.', OK, 'Treatment doesn’t need a separate authorization. Check the fax number first.'],
  ['A doctor steps away and leaves a chart open on a hallway computer.', BAD, 'The Security Rule requires safeguards such as locking the screen.'],
  ['A lab reports a new tuberculosis case to the health department.', OK, 'Public health reports required by law are allowed.'],
  ['A clinic tells a patient’s boss that she’s pregnant because the boss called to ask.', BAD, 'Employers need the patient’s written authorization.'],
  ['The billing office sends the insurer only the codes needed to pay the claim.', OK, 'Payment is allowed, and sending only what’s needed follows the minimum necessary rule.'],
  ['Two students talk about a patient by name in a crowded elevator.', BAD, 'Anyone could hear. Talk about patients only in private and only for care.'],
  ['A nurse reports bruises that suggest child abuse to child protective services.', OK, 'Health workers are mandated reporters. Privacy rules don’t block the report.'],
  ['A technician lends his password to a coworker so she can chart faster.', BAD, 'Every person needs their own login, so the record shows who did what.'],
  ['A patient asks for a copy of her own records, and the clinic gives it to her within 30 days.', OK, 'Patients have a right to see and copy their records.'],
  ['Old prescription labels go into the regular trash.', BAD, 'Labels hold names and drugs. They must be shredded or destroyed.'],
  ['A sales company buys a list of patients with diabetes. No patients signed anything.', BAD, 'Selling or marketing with patient information needs written authorization.'],
  ['A hospital shares files with a billing company after both sign a business associate agreement.', OK, 'Companies that handle patient information must sign the agreement and protect the data.'],
]
export const CLAIMS = [
  ['A nurse raises a syringe and says, “Hold still or I’ll jab you right now.” She never touches the patient.', 'Assault', ['Battery', 'Libel', 'Negligence'], 'Assault is a threat that makes someone fear being touched. Battery is the touch.'],
  ['A surgeon removes a healthy appendix during a different operation, without consent.', 'Battery', ['Assault', 'Slander', 'Abandonment'], 'Touching or operating without consent is battery, even if it does no harm.'],
  ['An aide ties a competent patient to a chair so he can’t leave.', 'False imprisonment', ['Assault', 'Invasion of privacy', 'Abandonment'], 'Holding someone against their will without a legal reason is false imprisonment.'],
  ['A receptionist tells a full waiting room that a doctor is a drug addict. It’s false.', 'Slander', ['Libel', 'Battery', 'Fraud'], 'Slander is spoken, and libel is written. Both are defamation.'],
  ['A worker posts a false online review saying a therapist hurts patients.', 'Libel', ['Slander', 'Assault', 'Malfeasance'], 'Written or published lies are libel. Think L for literature.'],
  ['A doctor stops treating a patient in the middle of cancer care with no notice.', 'Abandonment', ['Battery', 'Breach of warranty', 'Slander'], 'A provider must give notice and time to find other care.'],
  ['A sponge is found inside a patient after surgery.', 'Res ipsa loquitur', ['Respondeat superior', 'Stare decisis', 'Quid pro quo'], '“The thing speaks for itself.” This doesn’t happen unless someone was careless.'],
  ['A clinic is sued because its employee gave the wrong vaccine while working.', 'Respondeat superior', ['Res ipsa loquitur', 'Good Samaritan law', 'Contributory negligence'], '“Let the master answer.” Employers are responsible for what employees do on the job.'],
  ['A nurse sees a patient’s oxygen drop and does nothing.', 'Nonfeasance', ['Malfeasance', 'Misfeasance', 'Slander'], 'Nonfeasance is failing to act. Misfeasance is doing a legal act badly. Malfeasance is doing something illegal or wrong.'],
  ['A nurse gives a correct shot but hits a nerve because of poor technique.', 'Misfeasance', ['Malfeasance', 'Nonfeasance', 'Libel'], 'The act was proper, but it was done poorly.'],
  ['A medical assistant performs a surgery that only a doctor may do.', 'Malfeasance', ['Misfeasance', 'Nonfeasance', 'Slander'], 'The act itself was unlawful for that person.'],
  ['A clinic bills Medicare for visits that never happened.', 'Fraud', ['Abuse', 'Libel', 'Battery'], 'Fraud is lying on purpose for money. The False Claims Act covers it.'],
  ['A patient ignores the discharge orders, and the court lowers the award because he was 30% at fault.', 'Comparative negligence', ['Contributory negligence', 'Res ipsa loquitur', 'Assumption of risk'], 'Comparative negligence splits the blame. Under contributory negligence, a patient at fault may get nothing.'],
  ['A doctor misses a fracture, but the patient isn’t harmed in any way and sues.', 'Damages', ['Duty', 'Dereliction', 'Diagnosis'], 'Negligence needs all four Ds: duty, dereliction, direct cause, and damages.', 'Which of the four Ds is missing?'],
]
export const LAWS = [
  ['An uninsured woman in labor arrives at an emergency department.', 'EMTALA', ['HIPAA', 'The Stark Law', 'FMLA'], 'Emergency departments must screen and stabilize everyone, whatever they can pay.', 'Which law protects her?'],
  ['A doctor refers Medicare patients to a lab his wife owns.', 'The Stark Law', ['EMTALA', 'GINA', 'CLIA'], 'The Stark Law bars doctors from referring to businesses their family profits from.', 'Which law does this break?'],
  ['A drug company pays a doctor $500 for every patient he puts on its drug.', 'The Anti-Kickback Statute', ['CLIA', 'EMTALA', 'The ADA'], 'It is a crime to pay for referrals in federal health programs.', 'Which law does this break?'],
  ['A boss fires someone because a genetic test shows a risk of Huntington disease.', 'GINA', ['HIPAA', 'OSHA', 'COBRA'], 'The Genetic Information Nondiscrimination Act covers jobs and health insurance.', 'Which law does this break?'],
  ['A worker needs 10 weeks off to care for his father with cancer.', 'FMLA', ['COBRA', 'EMTALA', 'ERISA'], 'The Family and Medical Leave Act gives eligible workers up to 12 weeks of unpaid leave.', 'Which law helps him?'],
  ['A hospital must offer free hepatitis B shots to workers who handle blood.', 'OSHA', ['CLIA', 'FDA', 'GINA'], 'OSHA’s Bloodborne Pathogens Standard requires it.', 'Whose rule is this?'],
  ['A patient writes that she doesn’t want a ventilator if she’s dying and can’t speak.', 'Living will', ['Durable power of attorney for health care', 'Last will and testament', 'Informed consent'], 'A living will states your wishes. A durable power of attorney names a person to decide.', 'Which document is this?'],
  ['A man names his sister to make medical choices if he can’t.', 'Durable power of attorney for health care', ['Living will', 'DNR order', 'Subpoena'], 'The person named is called a health care agent or proxy.', 'Which document is this?'],
  ['An unconscious crash victim needs surgery to live, and no family can be reached.', 'Implied consent', ['Expressed consent', 'Informed refusal', 'No consent, so wait'], 'In an emergency, the law assumes a reasonable person would say yes.', 'What allows the surgery?'],
  ['A 16-year-old lives alone, pays her bills, and has a court order.', 'Emancipated minor', ['Ward of the court', 'Incompetent adult', 'Mandated reporter'], 'An emancipated minor can consent to her own care.', 'What is she called?'],
  ['A court orders a clinic to bring a patient’s records to trial.', 'Subpoena duces tecum', ['Deposition', 'Arbitration', 'Summons'], '“Bring with you.” It asks for documents. A regular subpoena asks for a person.', 'What is the order called?'],
  ['A patient sues nine years after an injury he knew about right away. The judge throws it out.', 'Statute of limitations', ['Statute of frauds', 'Good Samaritan law', 'Res judicata'], 'Every state sets a deadline for lawsuits.', 'Why?'],
  ['An off-duty nurse gives CPR at a mall, does it carefully, and is sued.', 'Good Samaritan law', ['Respondeat superior', 'EMTALA', 'Stark Law'], 'It protects people who give careful emergency help without pay. Gross negligence isn’t protected.', 'What protects her?'],
]
export const ETHICS = [
  ['A competent adult refuses a blood transfusion for religious reasons, and the team respects it.', 'Autonomy', ['Justice', 'Beneficence', 'Fidelity'], 'Autonomy is a person’s right to decide about their own body.'],
  ['A nurse double-checks a high-risk drug dose before giving it.', 'Nonmaleficence', ['Justice', 'Veracity', 'Autonomy'], 'Nonmaleficence means do no harm.'],
  ['A volunteer clinic treats people who can’t afford care because it helps them.', 'Beneficence', ['Veracity', 'Nonmaleficence', 'Fidelity'], 'Beneficence means doing good.'],
  ['A transplant committee ranks patients by medical need, not wealth.', 'Justice', ['Autonomy', 'Fidelity', 'Veracity'], 'Justice is fairness in how care and resources are shared.'],
  ['A doctor tells a patient about her own mistake in the operating room.', 'Veracity', ['Justice', 'Autonomy', 'Beneficence'], 'Veracity means telling the truth.'],
  ['A nurse promised to come back with pain medicine in ten minutes, and he does.', 'Fidelity', ['Autonomy', 'Justice', 'Veracity'], 'Fidelity means keeping promises.'],
  ['A family begs the doctor not to tell their competent father his diagnosis. He asks directly.', 'Tell him the truth with kindness', ['Say everything is fine', 'Ask the family to decide', 'Avoid his room'], 'A competent patient has a right to his own information.', 'What should the doctor do?'],
  ['A patient tells her therapist she plans to kill her former partner and names him.', 'Warn the possible victim and the police', ['Keep it private', 'Wait for the next session', 'Ask her to promise not to'], 'The Tarasoff ruling led many states to require or allow a warning when a real person is in danger.', 'What should the therapist do?'],
]
export const makeRulingSet = (rand = Math.random) => mix(rand, [
  ...privacy(rand), ...fromBank(rand, 'Name the claim', 'What is this called in court?', CLAIMS, 3), ...fromBank(rand, 'Know the law', '', LAWS, 2), ...fromBank(rand, 'Ethics call', 'Which ethical principle is this?', ETHICS, 2),
])
const PRIVACY_ROWS = PRIVACY.map(([scene, answer, why]) => [scene, answer, [answer === OK ? BAD : OK], why])
const privacy = (rand) => fromBank(rand, 'Privacy call', 'Is this allowed under HIPAA?', PRIVACY_ROWS, 3).map((item) => ({ ...item, options: [OK, BAD] }))
