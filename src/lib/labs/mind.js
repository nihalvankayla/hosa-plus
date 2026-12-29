import { fromBank, mix } from './desk.js'
import { int, pick } from './random.js'

/* Same symptoms, different clock: the DSM-5-TR separates many disorders by how long they last. */
const span = (rand, unit, min, max) => `${int(rand, min, max)} ${unit}`
export const CLOCKS = [
  { look: 'has heard voices and believed strangers are following her', options: ['Brief psychotic disorder', 'Schizophreniform disorder', 'Schizophrenia', 'Delirium'], times: [['days', 3, 25, 0], ['months', 2, 5, 1], ['months', 7, 18, 2]], why: 'Under 1 month is brief psychotic disorder, 1 to 6 months is schizophreniform disorder, and 6 months or more is schizophrenia.' },
  { look: 'has nightmares and flashbacks and avoids driving. The car crash was that long ago', options: ['Acute stress disorder', 'Posttraumatic stress disorder', 'Panic disorder', 'Specific phobia'], times: [['days', 4, 27, 0], ['months', 2, 11, 1]], why: 'From 3 days to 1 month after the trauma, it is acute stress disorder. After 1 month, it is PTSD.' },
  { look: 'has felt sad nearly every day, sleeps too much, lost interest in friends, and can’t focus. It has cost him his job', options: ['Major depressive disorder', 'Persistent depressive disorder', 'Bipolar I disorder', 'Cyclothymic disorder'], times: [['weeks', 3, 9, 0]], why: 'A major depressive episode needs five or more symptoms for at least 2 weeks.' },
  { look: 'has been a little down most days, but still works and sees friends', options: ['Persistent depressive disorder', 'Major depressive disorder', 'Cyclothymic disorder', 'Seasonal affective disorder'], times: [['years', 3, 8, 0]], why: 'A milder low mood lasting 2 years or more in adults is persistent depressive disorder.' },
  { look: 'has barely slept, spent her savings, talked nonstop, and believed she has special powers. She had to be hospitalized', options: ['Bipolar I disorder', 'Bipolar II disorder', 'Cyclothymic disorder', 'Generalized anxiety disorder'], times: [['days', 8, 20, 0]], why: 'A manic episode lasts at least a week or needs hospital care. One manic episode is enough for bipolar I.' },
  { look: 'has slept four hours a night, talked fast, and felt great, but still gets to work. Last year she was seriously depressed for a month', options: ['Bipolar II disorder', 'Bipolar I disorder', 'Cyclothymic disorder', 'Major depressive disorder'], times: [['days', 4, 6, 0]], why: 'Hypomania lasts at least 4 days and doesn’t wreck work or need a hospital. With a past major depressive episode, that is bipolar II.' },
  { look: 'has longed for his late wife every day, feels part of him died, and can’t get back to normal life', options: ['Prolonged grief disorder', 'Acute stress disorder', 'Adjustment disorder', 'Panic disorder'], times: [['months', 13, 30, 0]], why: 'In adults, intense grief that disrupts life for 12 months or more is prolonged grief disorder.' },
  { look: 'has worried most days about school, money, and health, with tense muscles and poor sleep', options: ['Generalized anxiety disorder', 'Social anxiety disorder', 'Panic disorder', 'Obsessive-compulsive disorder'], times: [['months', 7, 20, 0]], why: 'Worry about many things on most days for 6 months or more is generalized anxiety disorder.' },
]
export function makeClock(rand = Math.random, clock = pick(rand, CLOCKS)) {
  const [unit, min, max, right] = pick(rand, clock.times)
  const time = span(rand, unit, min, max)
  return { kind: 'choice', tag: 'Watch the clock', scene: clock.look.includes('that long ago') ? `A patient ${clock.look}: ${time}.` : `For the past ${time}, a patient ${clock.look}.`, q: 'What fits best?', options: mix(rand, clock.options), answer: clock.options[right], why: clock.why }
}

const D = ['Denial', 'Projection', 'Displacement', 'Rationalization', 'Regression', 'Sublimation', 'Repression', 'Reaction formation', 'Intellectualization', 'Undoing', 'Compensation', 'Identification']
const defense = (scene, name, why) => [scene, name, [1, 4, 7].map((step) => D[(D.indexOf(name) + step) % D.length]), why]
export const DEFENSES = [
  defense('A man with a drinking problem says, “I can quit anytime. I don’t have a problem.”', 'Denial', 'Denial refuses to accept a painful fact.'),
  defense('A student who is angry at everyone keeps saying his classmates are the angry ones.', 'Projection', 'Projection puts your own feelings onto someone else.'),
  defense('After her boss yells at her, a woman goes home and snaps at her brother.', 'Displacement', 'Displacement moves a feeling onto a safer target.'),
  defense('A student fails a test and says, “That teacher’s tests are unfair anyway.”', 'Rationalization', 'Rationalization gives a reason that sounds good but isn’t the real one.'),
  defense('A 7-year-old starts wetting the bed after a new baby arrives.', 'Regression', 'Regression goes back to behavior from an earlier age.'),
  defense('A teen with a hot temper joins the boxing team and trains hard.', 'Sublimation', 'Sublimation turns an unwanted urge into something useful. It’s one of the healthiest defenses.'),
  defense('An adult has no memory of a frightening attack that happened in childhood.', 'Repression', 'Repression pushes a memory out of awareness without trying. Suppression is on purpose.'),
  defense('A woman who can’t stand her coworker is extra sweet to him.', 'Reaction formation', 'Reaction formation acts out the opposite of the real feeling.'),
  defense('A man told he has cancer talks only about survival statistics.', 'Intellectualization', 'Intellectualization uses facts to avoid feelings.'),
  defense('After shouting at his wife, a man brings home flowers without mentioning it.', 'Undoing', 'Undoing tries to cancel out a bad act.'),
  defense('A student who struggles in sports works until she is first chair in band.', 'Compensation', 'Compensation makes up for a weak spot by excelling somewhere else.'),
  defense('A teen dresses and talks like the paramedic who saved him.', 'Identification', 'Identification takes on the traits of someone admired.'),
]
export const SIGNS = [
  ['A man washes his hands 60 times a day because he can’t stop thinking about germs.', 'Obsessive-compulsive disorder', ['Generalized anxiety disorder', 'Panic disorder', 'Illness anxiety disorder'], 'The thoughts are obsessions. The washing is a compulsion that eases the anxiety for a moment.'],
  ['A teen suddenly has chest pain, a pounding heart, and a fear of dying. It peaks in ten minutes, and heart tests are normal.', 'Panic disorder', ['Social anxiety disorder', 'Acute stress disorder', 'Bipolar II disorder'], 'Repeated, unexpected panic attacks plus worry about the next one make panic disorder.'],
  ['A 17-year-old has a very low body weight, exercises for hours, and is sure she looks heavy.', 'Anorexia nervosa', ['Bulimia nervosa', 'Binge-eating disorder', 'Body dysmorphic disorder'], 'Low body weight is what separates anorexia from bulimia. It has one of the highest death rates of any mental illness.'],
  ['A student at a normal weight eats huge amounts in secret, then vomits. The dentist sees worn enamel.', 'Bulimia nervosa', ['Anorexia nervosa', 'Binge-eating disorder', 'Pica'], 'Bingeing followed by purging at a normal weight points to bulimia. Stomach acid wears down teeth.'],
  ['An 8-year-old can’t sit still, interrupts, and loses things at school and at home.', 'Attention-deficit/hyperactivity disorder', ['Autism spectrum disorder', 'Oppositional defiant disorder', 'Tourette disorder'], 'ADHD signs start before age 12 and show up in two or more settings.'],
  ['A 3-year-old rarely makes eye contact, lines up toys for hours, and gets upset when the routine changes.', 'Autism spectrum disorder', ['Attention-deficit/hyperactivity disorder', 'Separation anxiety disorder', 'Conduct disorder'], 'Autism affects social communication and brings repeated behaviors or narrow interests.'],
  ['A woman fears being abandoned, has intense and unstable relationships, and hurts herself when upset.', 'Borderline personality disorder', ['Narcissistic personality disorder', 'Avoidant personality disorder', 'Schizoid personality disorder'], 'Dialectical behavior therapy (DBT) was designed for this.'],
  ['A man lies, breaks laws, and shows no guilt. He has done this since he was 14.', 'Antisocial personality disorder', ['Avoidant personality disorder', 'Paranoid personality disorder', 'Dependent personality disorder'], 'It is diagnosed only at 18 or older, with signs of conduct disorder before 15.'],
  ['A hospitalized 80-year-old becomes confused in one day. It comes and goes, and she has a urinary infection.', 'Delirium', ['Alzheimer disease', 'Major depressive disorder', 'Schizophrenia'], 'Delirium starts fast, changes through the day, and usually clears when the cause is treated. Dementia is slow.'],
  ['A man needs more alcohol to feel it and shakes when he stops.', 'Alcohol use disorder', ['Panic disorder', 'Delirium', 'Bipolar I disorder'], 'Needing more is tolerance. Shaking when you stop is withdrawal. Severe alcohol withdrawal can be deadly.'],
  ['A person can’t recall their own name after a disaster but has no head injury.', 'Dissociative amnesia', ['Delirium', 'Alzheimer disease', 'Conversion disorder'], 'Dissociation cuts off memory or identity after overwhelming stress.'],
  ['A student skips class whenever there’s a presentation because she’s sure everyone will laugh.', 'Social anxiety disorder', ['Panic disorder', 'Agoraphobia', 'Generalized anxiety disorder'], 'The fear is about being judged by other people.'],
]
export const CHOICES = [
  ['A school teaches every ninth grader how to handle stress.', 'Primary prevention', ['Secondary prevention', 'Tertiary prevention', 'Crisis care'], 'Primary prevention reaches people before a problem starts.', 'What level of prevention is this?'],
  ['A clinic screens every teen for depression with a short form.', 'Secondary prevention', ['Primary prevention', 'Tertiary prevention', 'Rehabilitation'], 'Secondary prevention finds problems early.', 'What level of prevention is this?'],
  ['A support group helps people in recovery avoid relapse.', 'Tertiary prevention', ['Primary prevention', 'Secondary prevention', 'Universal screening'], 'Tertiary prevention limits the harm from a problem that’s already there.', 'What level of prevention is this?'],
  ['A therapist helps a patient notice “I always fail” and test whether it’s true.', 'Cognitive behavioral therapy', ['Psychoanalysis', 'Electroconvulsive therapy', 'Aversion therapy'], 'CBT links thoughts, feelings, and actions.', 'Which treatment is this?'],
  ['A patient with a spider phobia looks at a photo, then a video, then a real spider.', 'Exposure therapy', ['Psychoanalysis', 'Token economy', 'Light therapy'], 'Facing a fear in small steps teaches the brain that it’s safe.', 'Which treatment is this?'],
  ['A counselor asks, “What would be better in your life if you drank less?”', 'Motivational interviewing', ['Aversion therapy', 'Exposure therapy', 'Free association'], 'It helps people find their own reasons to change.', 'Which approach is this?'],
  ['A patient takes fluoxetine for depression.', 'SSRI', ['MAOI', 'Benzodiazepine', 'Mood stabilizer'], 'SSRIs leave more serotonin between nerve cells. They take several weeks to work.', 'What type of medicine is it?'],
  ['A patient with bipolar disorder needs regular blood tests for his medicine.', 'Lithium', ['Sertraline', 'Methylphenidate', 'Lorazepam'], 'The safe range for lithium is narrow. Too much is toxic, and dehydration raises the level.', 'Which medicine is it?'],
  ['A friend says, “I don’t want to be here anymore,” and gives away his guitar.', 'Ask directly about suicide and stay with him', ['Promise to keep it secret', 'Tell him others have it worse', 'Wait a week and see'], 'Asking doesn’t plant the idea. Stay with him, tell an adult, and call or text 988.', 'What should you do first?'],
  ['A patient with anxiety says, “I feel like I’m falling apart.”', '“Tell me more about what that feels like.”', ['“Calm down. You’re fine.”', '“Why do you feel that way?”', '“I know exactly how you feel.”'], 'Open questions invite people to talk. “Why” can sound like blame.', 'What’s the most helpful reply?'],
  ['Someone stops taking opioids for a month, then takes the old dose.', 'High risk of overdose, because tolerance has dropped', ['No added risk', 'Protection from withdrawal', 'A stronger tolerance'], 'Keep naloxone nearby. Overdose risk is high after a break.', 'What’s the danger?'],
  ['A person starts thinking about quitting smoking in the next six months but hasn’t planned anything.', 'Contemplation', ['Precontemplation', 'Preparation', 'Action'], 'The stages of change are precontemplation, contemplation, preparation, action, and maintenance.', 'Which stage of change is this?'],
]
export const makeMindSet = (rand = Math.random) => mix(rand, [
  ...mix(rand, CLOCKS).slice(0, 3).map((clock) => makeClock(rand, clock)), ...fromBank(rand, 'Defense mechanism', 'Which defense mechanism is this?', DEFENSES, 2),
  ...fromBank(rand, 'Name the disorder', 'What fits best?', SIGNS, 3), ...fromBank(rand, 'Care and prevention', '', CHOICES, 2),
])
