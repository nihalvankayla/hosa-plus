import assert from 'node:assert/strict'
import test from 'node:test'
import { averageByGroup, cautions, compareBeforeAfter, countAnswers, describeNumbers, parseTable, percentAnswering } from '../src/lib/surveyData.js'

const TABLE = `Grade,Before,After,"What helped, most?"\n9,2,4,"The booth, mostly"\n10,3,5,Video\n9,,5,video\n11,4,3,"Said ""wow"""\n`
test('reads spreadsheets and CSV', () => {
  const table = parseTable(TABLE)
  assert.equal(table.rows, 4)
  assert.deepEqual(table.columns.map((column) => column.kind), ['number', 'number', 'number', 'choice'])
  assert.equal(table.columns[3].values[0], 'The booth, mostly')
  assert.equal(table.columns[3].values[3], 'Said "wow"')
  assert.equal(parseTable('a\tb\n1\t2').columns.length, 2)
  assert.deepEqual(parseTable('x,x\n1,2').columns.map((column) => column.name), ['x', 'x (2)'])
  assert.equal(parseTable('only a header'), null)
  assert.equal(parseTable(''), null)
})
test('counts answers, ignoring capitals and blanks', () => {
  const { answered, blank, bars } = countAnswers({ values: ['Yes', 'yes', 'No', '', 'YES'] })
  assert.deepEqual([answered, blank, bars[0].label, bars[0].count, bars[0].percent], [4, 1, 'Yes', 3, 75])
  assert.deepEqual(countAnswers({ values: ['5', '1', '3', '1'] }).bars.map((bar) => bar.label), ['1', '3', '5'])
  assert.equal(countAnswers({ values: 'abcdefghijkl'.split('') }).bars.at(-1).label, 'Other')
})
test('averages and fair comparisons', () => {
  const [, before, after] = parseTable(TABLE).columns
  assert.deepEqual(describeNumbers({ values: ['2', '4', '4', '10'] }), { n: 4, mean: 5, median: 4, min: 2, max: 10, spread: Math.sqrt(36 / 3) })
  const change = compareBeforeAfter(before, after)
  assert.deepEqual([change.n, change.from, change.to, change.up, change.down], [3, 3, 4, 2, 1])
  assert.equal(describeNumbers({ values: ['$1,200', '80%'] }).max, 1200)
  assert.deepEqual(averageByGroup({ values: ['A', 'a', 'B'] }, { values: ['2', '4', '9'] }).map((group) => [group.label, group.value]), [['B', 9], ['A', 3]])
  assert.ok(cautions({ n: 12, comparing: true }).length === 3)
  assert.deepEqual(percentAnswering({ values: ['Yes', 'yes', 'No', ''] }, 'YES'), { n: 3, percent: (2 / 3) * 100 })
  const agree = parseTable('Q\nAgree\nStrongly agree\nNeutral').columns[0]
  assert.equal(agree.kind, 'number')
  assert.equal(describeNumbers(agree).mean, 4)
  assert.deepEqual(countAnswers(agree).bars.map((bar) => bar.label), ['Neutral', 'Agree', 'Strongly agree'])
})
