// HOSA's 2026-27 totals. If a sheet is edited and stops adding up, this fails.
import assert from 'node:assert/strict'
import test from 'node:test'

const TOTALS = {
  'cpr-first-aid': { 'adult-cpr': 74, 'adult-cpr-2': 44, aed: 78, 'aed-2': 52, 'infant-cpr': 62, 'infant-cpr-2': 50, bleeding: 45, choking: 25, fracture: 35, burn: 29, heat: 47, epipen: 53, naloxone: 41 },
  biotechnology: { pipetting: 40, digest: 30, gel: 40, 'gel-read': 20, bradford: 46, transform: 80, efficiency: 20, elisa: 56 },
  'emergency-medical-technician': { trauma: 102, medical: 92, bvm: 48, immobilize: 30, bleeding: 28, arrest: 80, oxygen: 31, epipen: 50, naloxone: 44 },
  'sports-medicine': { landmarks: 42, rom: 75, ankle: 43, achilles: 38, shoulder: 33, wrist: 34 },
  'clinical-laboratory-science': { equipment: 45, infection: 33, microscope: 38, abo: 27, smear: 34, stain: 26, urine: 46, streak: 36 },
  'nursing-assisting': { ppe: 53, 'unoccupied-bed': 33, admit: 36, vitals: 81 },
  'creative-problem-solving': { present: 100 }, 'forensic-science': { case: 80 }, 'biomedical-debate': { affirmative: 85 },
  'research-poster': { talk: 70, paper: 95 }, 'community-awareness': { talk: 80, paper: 80 }, 'medical-innovation': { talk: 130, paper: 110 },
  'mental-health-promotion': { talk: 105, paper: 115 }, 'health-career-display': { talk: 115, paper: 110 }, 'mrc-partnership': { talk: 70, paper: 60 },
  'prepared-speaking': { talk: 105 }, 'public-service-announcement': { talk: 85, paper: 115 }, 'public-health': { talk: 115, paper: 90 },
  'health-policy-writing': { letter: 120 }, 'researched-persuasive-writing': { talk: 80, paper: 90 },
}

for (const [event, totals] of Object.entries(TOTALS)) {
  test(`judge sheets: ${event}`, async () => {
    const { default: sheets } = await import(`../src/data/sheets/${event}.js`)
    assert.equal(new Set(sheets.map((sheet) => sheet.id)).size, sheets.length)
    for (const sheet of sheets) {
      sheet.items.forEach(([text, points]) => assert.ok(text && points > 0, `${sheet.id}: ${text}`))
      if (totals[sheet.id]) assert.equal(sheet.items.reduce((sum, [, points]) => sum + points, 0), totals[sheet.id], sheet.id)
    }
    Object.keys(totals).forEach((id) => assert.ok(sheets.some((sheet) => sheet.id === id), id))
  })
}
