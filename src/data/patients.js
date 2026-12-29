// Virtual patients. The simulator (src/lib/patientSim.js) moves vital signs every second:
// `worse` is the change per minute until everything in `needs` is done, then vitals move
// toward `goal`. `key` lists what earns points: [action, seconds allowed, points, reason].
// `skill` names the official skill or test topic each patient trains, by event.
// All patients are made up. Steps follow basic first aid and EMT-level care.

// [id, label, seconds it takes]
export const ACTIONS = {
  Assess: [['scene', 'Check scene and put on gloves', 4], ['respond', 'Check responsiveness', 3], ['breathing', 'Check breathing and pulse', 6], ['history', 'Ask what happened', 8], ['allergies', 'Ask allergies and medicines', 6], ['skin', 'Look at the skin', 3], ['listen', 'Listen to the lungs', 6], ['pupils', 'Check pupils', 4], ['monitor', 'Attach pulse, BP, and oxygen monitor', 8], ['glucose', 'Check blood sugar', 8], ['temp', 'Take temperature', 6]],
  Treat: [['upright', 'Sit them upright', 4], ['flat', 'Lay them flat', 4], ['oxygen', 'Give high-flow oxygen', 6], ['bvm', 'Breathe for them with a bag mask', 6], ['cpr', 'Start chest compressions', 3], ['aed', 'Attach and use the AED', 12], ['epi', 'Epinephrine auto-injector', 7], ['inhaler', 'Rescue inhaler', 7], ['aspirin', 'Aspirin to chew', 5], ['naloxone', 'Naloxone nasal spray', 6], ['sugar', 'Sugar by mouth', 6], ['pressure', 'Direct pressure on the wound', 5], ['tourniquet', 'Tourniquet', 9], ['cool', 'Cool with ice water', 8], ['blanket', 'Cover with a blanket', 4], ['water', 'Give a drink of water', 5]],
  Team: [['call', 'Call 911', 6], ['calm', 'Explain and reassure', 4], ['recheck', 'Reassess', 6], ['report', 'Hand off to EMS', 6]],
}

export const PATIENTS = [
  {
    id: 'bee', skill: { 'cpr-first-aid': 'Skill IX: Auto-injector', 'emergency-medical-technician': 'Skill VIII: EpiPen' }, title: 'Stung at the picnic', who: 'Sofia, 14', level: 'Starter',
    scene: 'A girl grabs her throat minutes after a bee sting. "I can\'t... breathe..." A friend holds her bag.',
    vitals: { hr: 118, sys: 98, dia: 60, rr: 28, spo2: 93, temp: 98.6, sugar: 104 }, worse: { hr: 14, sys: -22, dia: -13, rr: 5, spo2: -7 }, needs: ['epi'], goal: { hr: 96, sys: 112, dia: 70, rr: 18, spo2: 98 },
    looks: [[(v) => v.spo2 < 82, 'Limp and blue. Barely moving air.'], [(v) => v.spo2 < 89, 'Lips turning blue. Drowsy.'], [(v) => v.spo2 >= 96, 'Breathing easier. "That helped."'], [() => true, 'Hives, swollen lips, hoarse voice.']],
    find: { respond: 'Awake and terrified.', history: '"Bee sting... five minutes ago." She threw up once.', allergies: 'Allergic to bee stings. Her auto-injector is in the bag!', skin: 'Raised hives on her chest and arms. Lips are swollen.', listen: 'Wheezing on both sides.', pupils: 'Normal.' },
    key: [['epi', 75, 35, 'Epinephrine is the only drug that opens the airway AND raises blood pressure.'], ['call', 120, 15, 'She needs a hospital even if she improves. Symptoms can return.'], ['allergies', 60, 10, 'This is how you find the auto-injector.'], ['scene', 30, 5, 'Always protect yourself first.'], ['oxygen', 180, 10, 'It helps while the medicine works.'], ['recheck', 300, 10, 'A second dose may be needed after 5 to 15 minutes.'], ['report', 420, 15, 'EMS must know the time of the injection.']],
    harm: { water: 'Her throat is swelling. She could choke.', aspirin: 'Aspirin does nothing here and could make an allergic reaction worse.', inhaler: 'An inhaler alone will not fix her blood pressure. Epinephrine comes first.' },
  },
  {
    id: 'overdose', skill: { 'cpr-first-aid': 'Skill X: Naloxone', 'emergency-medical-technician': 'Skill IX: Naloxone' }, title: 'Found in the restroom', who: 'Unknown man, about 25', level: 'Starter',
    scene: 'A man is slumped against a wall. He is making a slow gurgling sound. A small bag is on the floor.',
    vitals: { hr: 58, sys: 96, dia: 60, rr: 5, spo2: 81, temp: 97.4, sugar: 98 }, worse: { hr: -9, sys: -9, dia: -6, rr: -1.6, spo2: -12 }, needs: ['naloxone'], goal: { hr: 88, sys: 114, dia: 72, rr: 14, spo2: 97 }, help: { bvm: { spo2: 26, hr: 6 } },
    looks: [[(v) => v.rr < 1.5, 'Gray. Not breathing.'], [(v) => v.rr >= 10, 'Eyes open. Confused, but breathing.'], [() => true, 'Blue lips. Will not wake up.']],
    find: { respond: 'No response to your voice. A groan when you squeeze his shoulder.', breathing: 'Slow, shallow breaths. The pulse is weak but there.', history: 'No one saw what happened.', skin: 'Cool. Lips and nails are blue.', listen: 'Very little air moving.', pupils: 'Tiny, like pinpoints.', allergies: 'No ID. No one knows.' },
    key: [['naloxone', 100, 30, 'It pushes opioids off the brain and restarts breathing.'], ['bvm', 70, 20, 'Lack of oxygen is what kills. Breathe for him while the medicine works.'], ['call', 120, 15, 'Naloxone wears off before many opioids do.'], ['scene', 30, 10, 'Watch for needles.'], ['pupils', 120, 5, 'Pinpoint pupils are a key clue.'], ['recheck', 300, 10, 'Give a second dose after 2 to 3 minutes if needed.'], ['report', 420, 10, 'Tell EMS the dose and time.']],
    harm: { cpr: 'He still has a pulse. He needs breaths, not compressions.', sugar: 'He cannot swallow. He could choke.', water: 'He cannot swallow. He could choke.', aed: 'He has a pulse, so the AED will not help.' },
  },
  {
    id: 'arrest', skill: { 'cpr-first-aid': 'Skill II: BLS with AED', 'emergency-medical-technician': 'Skill VI: Cardiac arrest and AED' }, title: 'Down on the court', who: 'Coach Daniels, 52', level: 'Standard',
    scene: 'The coach drops during warm-ups. He twitches for a few seconds, then lies still. The gym has an AED.',
    vitals: { hr: 0, sys: 0, dia: 0, rr: 0, spo2: 84, temp: 98.6, sugar: 110 }, worse: { spo2: -14 }, needs: ['cpr', 'aed'], goal: { hr: 92, sys: 104, dia: 64, rr: 12, spo2: 95 }, help: { cpr: { spo2: 11 } },
    looks: [[(v) => v.hr > 40, 'A pulse is back! He takes a breath.'], [(v) => v.spo2 < 60, 'Gray and still.'], [() => true, 'Not moving. Gasps once.']],
    find: { respond: 'No response.', breathing: 'Only a gasp. NO pulse.', history: 'A player says he complained of chest tightness.', skin: 'Pale and sweaty.', listen: 'No breath sounds.', pupils: 'Slow to react.', monitor: 'No pulse. No blood pressure.' },
    key: [['breathing', 25, 10, 'Take no more than 10 seconds. A gasp is not breathing.'], ['call', 45, 15, 'Send someone to call and bring the AED.'], ['cpr', 45, 30, 'Every minute without compressions cuts survival by 7 to 10 percent.'], ['aed', 120, 30, 'Only a shock can fix ventricular fibrillation.'], ['report', 420, 10, 'Say how long he was down and how many shocks.'], ['recheck', 300, 5, 'After pulses return, watch closely. He could arrest again.']],
    harm: { water: 'He is unconscious.', aspirin: 'He is unconscious and cannot chew.', upright: 'He must be flat on a hard floor for compressions.' },
  },
  {
    id: 'saw', skill: { 'cpr-first-aid': 'Skill IV: Severe bleeding and shock', 'emergency-medical-technician': 'Skill V: Bleeding control and shock' }, title: 'Workshop accident', who: 'Dev, 19', level: 'Starter',
    scene: 'A table saw slipped. Bright red blood pulses from his forearm onto the floor. He is pale and scared.',
    vitals: { hr: 112, sys: 112, dia: 72, rr: 22, spo2: 98, temp: 98.2, sugar: 101 }, worse: { hr: 16, sys: -26, dia: -15, rr: 4, spo2: -2 }, needs: ['tourniquet'], goal: { hr: 100, sys: 106, dia: 68, rr: 18, spo2: 98 }, help: { pressure: { sys: 11, hr: -6 } },
    looks: [[(v) => v.sys < 65, 'Eyes rolling back. Gray.'], [(v) => v.sys < 85, 'Cold, sweaty, and confused.'], [(v, done) => done.has('tourniquet'), 'Bleeding has stopped. Still pale.'], [() => true, 'Blood is spurting with each heartbeat.']],
    find: { respond: 'Awake. "Am I going to die?"', history: '"The board kicked. It got my arm."', allergies: 'No allergies. No medicines.', skin: 'Pale, cool, and sweaty.', listen: 'Clear on both sides.', breathing: 'Fast breathing. Fast, weak pulse.' },
    key: [['pressure', 25, 20, 'Your hands are the fastest tool. Press hard.'], ['tourniquet', 80, 30, 'Pressure is not enough for a spurting artery. Go 2 to 3 inches above the wound.'], ['scene', 20, 10, 'Turn off the saw and put on gloves.'], ['call', 110, 15, 'He needs surgery.'], ['flat', 160, 5, 'Lying down helps blood reach the brain.'], ['blanket', 240, 10, 'Cold blood does not clot well.'], ['report', 420, 10, 'Tell EMS the exact time the tourniquet went on.']],
    harm: { water: 'He may need surgery, so nothing by mouth.', aspirin: 'Aspirin makes bleeding worse.', upright: 'Sitting up lowers blood flow to the brain.' },
  },
  {
    id: 'locker', skill: { 'cpr-first-aid': 'First aid test: diabetic emergency', 'emergency-medical-technician': 'Skill II: Medical assessment' }, title: 'Acting strange', who: 'Andre, 17', level: 'Standard',
    scene: 'He is sweating and shouting at his locker. His friends think he is drunk. There is a pump on his belt.',
    vitals: { hr: 114, sys: 128, dia: 78, rr: 20, spo2: 98, temp: 98.1, sugar: 48 }, worse: { hr: 6, sugar: -5, rr: 1 }, needs: ['sugar'], goal: { hr: 86, sys: 120, dia: 74, rr: 16, sugar: 112 },
    looks: [[(v) => v.sugar < 32, 'He slides to the floor. No longer responding.'], [(v) => v.sugar > 75, '"What happened? Why is everyone here?"'], [() => true, 'Shaking, sweaty, and confused.']],
    find: { respond: 'Awake but confused. He can swallow and hold a cup.', history: 'He skipped lunch before a workout.', allergies: 'An insulin pump! He has type 1 diabetes.', skin: 'Cool and soaked with sweat.', pupils: 'Large, and they react.', listen: 'Clear.' },
    key: [['glucose', 70, 20, 'Any confused person needs a blood sugar check.'], ['sugar', 110, 35, '15 grams of fast sugar, while he can still swallow.'], ['allergies', 80, 10, 'The pump tells you he has diabetes.'], ['recheck', 300, 20, 'Check again in 15 minutes and repeat if it is under 70.'], ['calm', 300, 5, 'Low sugar can cause anger. It is not his fault.'], ['report', 420, 10, 'Tell the nurse and his parents.']],
    harm: { water: 'Water has no sugar.', naloxone: 'He is not breathing slowly, and his pupils are large. This is not an opioid.', epi: 'Not an allergic reaction. This strains his heart.' }, crash: (v) => v.sugar < 25, crashText: 'His blood sugar fell so low that he had a seizure.',
  },
  {
    id: 'soccer', skill: { 'cpr-first-aid': 'First aid test: asthma', 'emergency-medical-technician': 'Skill II: Medical assessment' }, title: 'Can\'t catch her breath', who: 'Maya, 15', level: 'Starter',
    scene: 'She sits hunched on the bench after sprints in the cold. "Can\'t... get... air."',
    vitals: { hr: 122, sys: 124, dia: 78, rr: 32, spo2: 91, temp: 98.4, sugar: 99 }, worse: { hr: 7, rr: 3, spo2: -5 }, needs: ['inhaler'], goal: { hr: 104, sys: 118, dia: 74, rr: 20, spo2: 97 }, help: { oxygen: { spo2: 5 }, upright: { spo2: 1 } },
    looks: [[(v) => v.spo2 < 80, 'Silent. Head nodding. Exhausted.'], [(v) => v.spo2 >= 95, 'Speaking in full sentences again.'], [() => true, 'Neck muscles pulling with every breath.']],
    find: { respond: 'Awake. Two words at a time.', history: '"Asthma... started... running."', allergies: 'Asthma. The inhaler is in her backpack. Allergic to cats.', skin: 'Pale and damp.', listen: 'Loud wheezing on both sides when she breathes out.' },
    key: [['upright', 30, 10, 'Leaning forward makes breathing easier.'], ['inhaler', 80, 35, 'It relaxes the muscles around the airways within minutes.'], ['listen', 100, 10, 'Wheezing confirms it. A silent chest is an emergency.'], ['allergies', 70, 10, 'This is how you find the inhaler.'], ['calm', 200, 10, 'Panic speeds up breathing.'], ['recheck', 300, 15, 'Call 911 if two doses do not help.'], ['report', 420, 10, 'Tell her parents and the trainer.']],
    harm: { flat: 'Lying flat makes it harder to breathe.', epi: 'Her inhaler comes first. Save epinephrine for a severe allergic reaction.', water: 'She cannot stop breathing hard long enough to swallow safely.' },
  },
  {
    id: 'mower', skill: { 'cpr-first-aid': 'First aid test: heart attack', 'emergency-medical-technician': 'Skill II: Medical assessment' }, title: 'Pressure in his chest', who: 'Robert, 58', level: 'Standard',
    scene: 'He sits on the porch steps, fist on his chest. The lawn mower is still running.',
    vitals: { hr: 104, sys: 154, dia: 94, rr: 22, spo2: 95, temp: 98.4, sugar: 138 }, worse: { hr: 5, sys: -9, dia: -5, rr: 2, spo2: -2.5 }, needs: ['aspirin', 'call'], goal: { hr: 90, sys: 138, dia: 86, rr: 18, spo2: 97 }, help: { oxygen: { spo2: 3 } },
    looks: [[(v) => v.sys < 90, 'Gray and drifting off.'], [(v, done) => done.has('aspirin') && done.has('call'), 'Still in pain, but holding steady.'], [() => true, 'Pale, sweating, and short of breath.']],
    find: { respond: 'Awake. "An elephant is on my chest."', history: 'Pressure for 30 minutes. It spreads to his left arm and jaw.', allergies: 'No allergies. Takes a blood pressure pill. No bleeding problems.', skin: 'Pale, cool, and sweaty.', listen: 'Clear on both sides.', breathing: 'Fast breathing. Regular pulse.' },
    key: [['call', 60, 30, 'Heart muscle dies every minute. He needs a hospital that can open the artery.'], ['allergies', 90, 15, 'Always ask about allergies and bleeding before aspirin.'], ['aspirin', 130, 25, 'Chewed aspirin helps stop the clot from growing.'], ['history', 90, 10, 'Pressure that spreads to the arm or jaw is a classic sign.'], ['monitor', 200, 10, 'Watch for changes. He could go into cardiac arrest.'], ['report', 420, 10, 'Tell EMS when the pain began.']],
    harm: { water: 'Nothing by mouth except the aspirin.', cpr: 'He is awake and has a pulse.', aed: 'Keep it close, but only use it if he collapses without a pulse.', epi: 'It makes his heart work even harder.' }, before: { aspirin: ['allergies', 'You gave aspirin before asking about allergies.'] },
  },
  {
    id: 'band', skill: { 'cpr-first-aid': 'Skill VIII: Heat emergency', 'emergency-medical-technician': 'Test: Environmental emergencies' }, title: 'Collapse at band camp', who: 'Tyler, 16', level: 'Standard',
    scene: '97 °F on the practice field. He stumbled out of line, then fell. "Where\'s my... the thing..."',
    vitals: { hr: 142, sys: 94, dia: 56, rr: 30, spo2: 97, temp: 105.6, sugar: 92 }, worse: { hr: 7, sys: -9, dia: -5, rr: 2, temp: 0.35 }, needs: ['cool'], goal: { hr: 104, sys: 110, dia: 68, rr: 20, temp: 101.2 },
    looks: [[(v) => v.temp > 107.2, 'He begins to have a seizure.'], [(v) => v.temp < 102.5, '"Am I at camp?" He is making sense again.'], [() => true, 'Flushed, hot, and confused.']],
    find: { respond: 'Awake but does not know the day.', history: 'Two hours of marching in the sun with almost no water.', allergies: 'None known.', skin: 'Hot and flushed. Still sweating.', listen: 'Clear.', breathing: 'Fast breathing. Racing pulse.' },
    key: [['temp', 60, 15, 'Over 104 °F with confusion means heat stroke.'], ['cool', 110, 40, 'Cold water immersion is the fastest way to save his brain. Cool first, then transport.'], ['call', 90, 20, 'Heat stroke can kill.'], ['recheck', 300, 10, 'Stop cooling at about 101 to 102 °F.'], ['report', 420, 15, 'Tell EMS his highest temperature and when cooling began.']],
    harm: { water: 'He is confused and could choke.', blanket: 'That traps heat.', aspirin: 'It does not treat heat stroke and can cause bleeding.' }, crash: (v) => v.temp > 108, crashText: 'His temperature damaged his brain and organs.',
  },
  {
    id: 'pool', skill: { 'cpr-first-aid': 'BLS test: child with a pulse who is not breathing', 'emergency-medical-technician': 'BLS test: ventilating a child' }, title: 'Pulled from the pool', who: 'Eli, 6', level: 'Standard',
    scene: 'A lifeguard lays a small boy on the deck. He is limp and wet. "He was under for maybe a minute!"',
    vitals: { hr: 74, sys: 84, dia: 50, rr: 0, spo2: 76, temp: 96.8, sugar: 96 }, worse: { hr: -14, sys: -10, dia: -7, spo2: -13 }, needs: ['bvm'], goal: { hr: 112, sys: 98, dia: 62, rr: 22, spo2: 97 }, help: { oxygen: { spo2: 1 } },
    looks: [[(v) => v.rr > 12, 'He coughs up water and starts to cry.'], [(v) => v.spo2 < 60, 'Gray and still. The pulse is fading.'], [() => true, 'Limp, blue lips, chest not moving.']],
    find: { respond: 'No response to a tap or your voice.', breathing: 'NOT breathing. There is a pulse, about 74.', history: 'He slipped off the steps. No one saw him hit his head.', skin: 'Cold, wet, and bluish.', listen: 'No air moving until you give a breath.', pupils: 'Large, and slow to react.', allergies: 'His mother says none.' },
    key: [['breathing', 30, 15, 'It tells you which problem you have: no breathing, but a pulse.'], ['bvm', 45, 40, 'Lack of oxygen is why children’s hearts stop. Give one breath every 2 to 3 seconds.'], ['call', 110, 15, 'Even if he wakes up, his lungs can get worse over the next hours.'], ['blanket', 260, 10, 'Wet children lose heat fast. Dry him first.'], ['recheck', 300, 10, 'Check the pulse about every 2 minutes. Under 60 with poor color means start compressions.'], ['report', 420, 10, 'Tell EMS how long he was underwater and when he began breathing.']],
    harm: { water: 'He is unconscious and could choke.', upright: 'He needs to be flat so you can open his airway.', cool: 'He is already cold.' },
  },
  {
    id: 'half-smile', skill: { 'cpr-first-aid': 'First aid test: stroke', 'emergency-medical-technician': 'Skill II: Medical assessment' }, title: 'Half a smile', who: 'Mrs. Lindqvist, 72', level: 'Standard',
    scene: 'She is at the kitchen table. Her coffee has spilled, and one side of her face droops. Her words come out scrambled.',
    vitals: { hr: 88, sys: 188, dia: 102, rr: 18, spo2: 95, temp: 98.4, sugar: 112 }, worse: { hr: 2, sys: 3, spo2: -2.2, rr: -1 }, needs: ['call'], goal: { hr: 84, sys: 176, dia: 96, rr: 16, spo2: 95 },
    looks: [[(v) => v.spo2 < 88, 'Drowsy. Drooling. Breathing noisily.'], [(v, done) => done.has('call'), 'Frightened, but awake. Help is on the way.'], [() => true, 'Right side of her face droops. Her right arm drifts down.']],
    find: { respond: 'Awake. She tries to answer, but the words make no sense.', breathing: 'Breathing on her own. The pulse is irregular.', history: 'Her husband says she was fine at 8:10 AM, when he went to get the paper. It is 8:40 now.', allergies: 'She takes a pill for an irregular heartbeat.', skin: 'Warm and dry.', pupils: 'Equal, and they react.', listen: 'Clear.' },
    key: [['call', 45, 35, 'Every minute, about two million brain cells die. Only a hospital can treat this.'], ['history', 90, 25, 'Doctors must know when she was last normal to choose a clot treatment.'], ['glucose', 140, 15, 'Low blood sugar can look just like a stroke.'], ['calm', 240, 5, 'She may understand you even if she can’t answer.'], ['recheck', 300, 10, 'Strokes change fast. Watch her airway.'], ['report', 420, 10, 'Lead with the time she was last normal.']],
    harm: { aspirin: 'If the stroke is from bleeding, aspirin makes it worse. Only a scan can tell.', water: 'Her throat may be weak on one side. She could choke.', sugar: 'Her blood sugar is normal, and she can’t swallow safely.', naloxone: 'Her pupils and breathing are normal. This is not an opioid.' },
  },
  {
    id: 'cabin-headache', skill: { 'cpr-first-aid': 'First aid test: poisoning', 'emergency-medical-technician': 'EMT test: toxic gas' }, title: 'Everyone has a headache', who: 'Rosa, 34', level: 'Expert',
    scene: 'A family is staying in a cabin during a power outage. A generator hums by the back door. All of them have headaches, and Rosa just fainted.',
    vitals: { hr: 116, sys: 108, dia: 68, rr: 24, spo2: 99, temp: 98.5, sugar: 101 }, worse: { hr: 11, sys: -14, dia: -9, rr: 2 }, needs: ['scene', 'oxygen'], goal: { hr: 92, sys: 116, dia: 74, rr: 18, spo2: 99 },
    looks: [[(v) => v.sys < 75, 'Barely awake. Cannot sit up.'], [(v, done) => done.has('oxygen') && done.has('scene'), 'Outside in fresh air. "My head is clearing."'], [() => true, 'Confused, sick to her stomach, and flushed.']],
    find: { scene: 'You smell exhaust. You move the whole family and the dog outside.', respond: 'She opens her eyes, but doesn’t know what day it is.', history: 'The headaches began an hour after they started the generator. The dog is sleepy too.', skin: 'Flushed. Not blue at all.', monitor: 'The pulse oximeter says 99%, but it cannot tell carbon monoxide from oxygen.', breathing: 'Fast breathing. Fast pulse.', listen: 'Clear.', pupils: 'Normal.', allergies: 'None.' },
    key: [['scene', 30, 35, 'Get everyone out first. If you stay inside, you become a patient too.'], ['oxygen', 100, 25, 'High-flow oxygen pushes carbon monoxide off the blood.'], ['history', 130, 10, 'A whole family with headaches, plus a generator, is the key clue.'], ['call', 150, 15, 'The fire department must check the air. She may need a special oxygen chamber.'], ['recheck', 300, 5, 'Check the others too, especially children and anyone pregnant.'], ['report', 420, 10, 'Say you suspect carbon monoxide, and don’t trust the 99%.']],
    harm: { aspirin: 'It hides the headache and fixes nothing.', water: 'She is confused and sick to her stomach. She could choke.', cpr: 'She has a pulse and is breathing.' },
  },
  {
    id: 'creek', skill: { 'cpr-first-aid': 'First aid test: hypothermia', 'emergency-medical-technician': 'EMT test: cold emergencies' }, title: 'Lost on the trail', who: 'Yusuf, 24', level: 'Standard',
    scene: 'You find him against a tree, soaked from a creek. It is 38 °F. He was shivering hard an hour ago. Now he isn’t.',
    vitals: { hr: 54, sys: 98, dia: 60, rr: 10, spo2: 93, temp: 89.6, sugar: 84 }, worse: { hr: -5, sys: -9, dia: -6, rr: -1, spo2: -2, temp: -0.5 }, needs: ['blanket'], goal: { hr: 72, sys: 110, dia: 70, rr: 14, spo2: 97, temp: 90.8 },
    looks: [[(v) => v.temp > 90.2, 'Shivering again. That is a good sign.'], [(v) => v.hr < 40, 'Eyes closed. Barely breathing.'], [() => true, 'Pale, mumbling, and clumsy. Not shivering.']],
    find: { scene: 'You move him out of the wind, slowly, keeping him flat.', respond: 'He opens his eyes and mumbles.', breathing: 'Slow breathing. A slow pulse that takes time to find.', history: '"Fell... creek... long time ago."', skin: 'Cold and pale, even on his belly.', temp: '89.6 °F. Shivering often stops below about 90.', pupils: 'Slow to react.', listen: 'Clear.', allergies: 'None that he can tell you.' },
    key: [['blanket', 70, 40, 'Take off wet clothes, get him off the ground, and wrap his trunk first.'], ['scene', 30, 10, 'Move him out of the wind, gently. Rough handling can trigger a deadly rhythm.'], ['call', 110, 20, 'He needs warming that you can’t do on a trail.'], ['temp', 160, 10, 'It tells you how severe it is.'], ['recheck', 300, 10, 'Check the pulse for up to 60 seconds before you decide there isn’t one.'], ['report', 420, 10, 'Tell EMS that the shivering had stopped before you arrived.']],
    harm: { water: 'He is too confused to swallow safely.', cool: 'He is already dangerously cold.', upright: 'Sitting him up quickly can drop his blood pressure.' },
  },
]
