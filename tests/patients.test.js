import assert from 'node:assert/strict'
import test from 'node:test'
import { PATIENTS } from '../src/data/patients.js'
import { act, ALL_ACTIONS, begin, grade, look, tick } from '../src/lib/patientSim.js'

const ids = ALL_ACTIONS.map(([id]) => id)
const wait = (patient, run, seconds) => { let next = run; for (let i = 0; i < seconds; i += 1) next = tick(patient, next, 1); return next }

for (const patient of PATIENTS) {
  test(`patient: ${patient.title}`, () => {
    // The data only names real actions, and points add to 100.
    const named = [...patient.needs, ...Object.keys(patient.harm), ...patient.key.map(([id]) => id), ...Object.keys(patient.help || {}), ...Object.keys(patient.find)]
    named.forEach((id) => assert.ok(ids.includes(id), id))
    assert.equal(patient.key.reduce((sum, [, , points]) => sum + points, 0), 100)
    patient.key.forEach(([id]) => assert.ok(!patient.harm[id], `${id} is both good and harmful`))

    // Good care, done in order of deadline, saves the patient with a high score.
    let run = begin(patient)
    for (const [id] of [...patient.key].sort((a, b) => a[1] - b[1])) {
      if (id === 'recheck' || id === 'report') run = wait(patient, run, 60)
      run = act(patient, run, id)
    }
    assert.equal(run.ended, 'saved', JSON.stringify(run.vitals))
    const score = grade(patient, run)
    assert.ok(score.percent >= 95, `${score.percent} ${JSON.stringify(score.items.filter((item) => item.earned < item.points))} ${score.harms}`)
    assert.ok(run.vitals.spo2 >= 90)

    // Doing nothing makes them worse, and vitals never leave the possible range.
    const idle = wait(patient, begin(patient), 480)
    assert.ok(idle.ended === 'crashed' || idle.ended === 'time')
    assert.ok(idle.vitals.spo2 < patient.vitals.spo2 || idle.vitals.sys < patient.vitals.sys || idle.vitals.temp > patient.vitals.temp || idle.vitals.sugar < patient.vitals.sugar)
    Object.values(idle.vitals).forEach((value) => assert.ok(Number.isFinite(value) && value >= 0))
    assert.ok(grade(patient, idle).percent === 0)
    assert.ok(look(patient, idle.vitals, idle.done))

    // Every action gives feedback in any order, and harmful ones cost points once.
    let messy = begin(patient)
    for (const id of ids.filter((action) => action !== 'report')) { const before = messy.log.length; messy = act(patient, messy, id); if (!messy.ended) assert.ok(messy.log.length > before, id) }
    const [bad] = Object.keys(patient.harm)
    const twice = act(patient, act(patient, begin(patient), bad), bad)
    assert.equal(twice.harms.length, 1)
  })
}
