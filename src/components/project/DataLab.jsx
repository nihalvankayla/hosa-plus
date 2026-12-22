import { useEffect, useMemo, useRef, useState } from 'react'
import { downloadCanvas, drawBars } from '../../lib/chartImage.js'
import { averageByGroup, cautions, compareBeforeAfter, countAnswers, describeNumbers, parseTable, percentAnswering, tidy } from '../../lib/surveyData.js'

const EXAMPLE_BEFORE = 'Grade,How confident are you in helping someone with a seizure? (1-5),What should you do first?\n9,2,Hold them down\n10,1,Time the seizure\n9,3,Put something in their mouth\n11,2,Time the seizure\n12,3,Hold them down\n10,2,Hold them down\n9,1,Put something in their mouth\n11,3,Time the seizure'
const EXAMPLE_AFTER = 'Grade,How confident are you in helping someone with a seizure? (1-5),What should you do first?\n9,4,Time the seizure\n10,4,Time the seizure\n9,5,Time the seizure\n11,3,Hold them down\n12,5,Time the seizure\n10,4,Time the seizure\n9,3,Time the seizure\n11,5,Time the seizure'

// Survey answers become charts here. Nothing is uploaded.
export default function DataLab() {
  const [before, setBefore] = useState('')
  const [after, setAfter] = useState('')
  const tables = useMemo(() => [parseTable(before), parseTable(after)], [before, after])
  const [mode, setMode] = useState('count')
  const ready = tables[0]
  const modes = [['count', 'One question'], ['change', 'Before and after'], ['group', 'Compare groups']]

  return (
    <div className="wr-data">
      <section className="st-panel">
        <h3>Paste your survey answers</h3>
        <p className="st-muted">In Google Forms, open the Responses sheet, select everything, copy, and paste here. Remove names and emails first. Your data stays on this device and is gone when you close the page.</p>
        <div className="st-grid two wr-paste">
          <Paste id="wr-before" label={after ? 'Before survey' : 'Survey answers'} value={before} table={tables[0]} onChange={setBefore} />
          <Paste id="wr-after" label="After survey (if you have one)" value={after} table={tables[1]} onChange={setAfter} />
        </div>
        {!before && <button type="button" className="st-link" onClick={() => { setBefore(EXAMPLE_BEFORE); setAfter(EXAMPLE_AFTER); setMode('change') }}>Try it with made-up answers</button>}
      </section>
      {ready && (
        <>
          <div className="pl-filters" role="group" aria-label="What to show">{modes.map(([id, name]) => <button type="button" key={id} aria-pressed={mode === id} onClick={() => setMode(id)}>{name}</button>)}</div>
          {/* A new paste starts these choices over. */}
          {mode === 'count' && <CountChart key={before} table={ready} />}
          {mode === 'change' && <ChangeChart key={before + after} before={ready} after={tables[1]} />}
          {mode === 'group' && <GroupChart key={before} table={ready} />}
        </>
      )}
    </div>
  )
}

function Paste({ id, label, value, table, onChange }) {
  async function open(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (file) onChange((await file.text()).slice(0, 3e6))
  }
  return (
    <div>
      <label className="st-label" htmlFor={id}>{label}</label>
      <textarea id={id} className="st-input" rows={5} spellCheck={false} value={value} onChange={(event) => onChange(event.target.value)} />
      <div className="wr-under">
        <label className="st-link">Open a CSV file<input type="file" accept=".csv,.tsv,.txt,text/csv" className="wr-file" onChange={open} /></label>
        <small role="status">{table ? `${table.rows} people, ${table.columns.length} questions` : value.trim() ? 'Include the row of questions at the top.' : ''}</small>
      </div>
    </div>
  )
}

function Pick({ label, value, onChange, options }) {
  return <label className="st-label">{label}<select className="st-input" value={value} onChange={(event) => onChange(event.target.value)}>{options.map(([id, name]) => <option key={id} value={id}>{name.length > 90 ? `${name.slice(0, 88)}...` : name}</option>)}</select></label>
}

const usable = (table, kinds) => table.columns.map((column, index) => [index, column]).filter(([, column]) => kinds.includes(column.kind) && !/^timestamp$/i.test(column.name))
// Surveys usually start with grade or age, which is rarely the interesting question.
const interesting = (columns) => (columns.find(([, column]) => !/grade|age|year|gender/i.test(column.name)) || columns[0])?.[0] ?? ''
const listOf = (columns) => columns.map(([index, column]) => [String(index), column.name])

function CountChart({ table }) {
  const columns = usable(table, ['choice', 'number'])
  const [picked, setPicked] = useState(String(interesting(columns)))
  if (!columns.length) return <Nothing>No question here has answers that repeat, so there is nothing to count. Written answers work best as quotes.</Nothing>
  const column = table.columns[Number(picked)]
  const { answered, blank, bars } = countAnswers(column)
  const numbers = column.kind === 'number' ? describeNumbers(column) : null
  const top = [...bars].sort((a, b) => b.count - a.count)[0]
  return (
    <Chart start={column.name} note={`${answered} people answered${blank ? `, ${blank} left it blank` : ''}.`} unit="%" bars={bars.map((bar) => ({ label: bar.label, values: [bar.percent], texts: [String(bar.percent)], detail: `${bar.count} people` }))}
      facts={[[`${top.percent}%`, `chose "${top.label}"`], [answered, 'people answered'], ...(numbers ? [[tidy(numbers.mean), 'average'], [tidy(numbers.median), 'middle answer']] : [])]} warnings={cautions({ n: answered })}>
      <Pick label="Question" value={picked} onChange={setPicked} options={listOf(columns)} />
    </Chart>
  )
}

function GroupChart({ table }) {
  const groups = usable(table, ['choice', 'number']).filter(([, column]) => new Set(column.values.map((value) => value.toLowerCase())).size <= 12)
  const numbers = usable(table, ['number'])
  const [group, setGroup] = useState(String(groups[0]?.[0] ?? ''))
  const [number, setNumber] = useState(String(interesting(numbers)))
  if (!groups.length || !numbers.length) return <Nothing>This needs one question that splits people into groups, like grade, and one with number answers.</Nothing>
  const bars = averageByGroup(table.columns[Number(group)], table.columns[Number(number)])
  const n = bars.reduce((sum, bar) => sum + bar.n, 0)
  return (
    <Chart start={`${table.columns[Number(number)].name} by ${table.columns[Number(group)].name}`} note={`Average for each group. ${n} people answered both.`} bars={bars.map((bar) => ({ label: `${bar.label} (${bar.n})`, values: [bar.value], texts: [tidy(bar.value)], detail: `${bar.n} people` }))}
      facts={bars.length > 1 ? [[bars[0].label, `highest, ${tidy(bars[0].value)}`], [bars.at(-1).label, `lowest, ${tidy(bars.at(-1).value)}`]] : []} warnings={cautions({ n, groups: bars })}>
      <Pick label="Groups" value={group} onChange={setGroup} options={listOf(groups)} />
      <Pick label="Numbers to average" value={number} onChange={setNumber} options={listOf(numbers)} />
    </Chart>
  )
}

function ChangeChart({ before, after }) {
  const [measure, setMeasure] = useState(() => (usable(before, ['number']).length ? 'average' : 'percent'))
  const second = after || before
  const kinds = measure === 'average' ? ['number'] : ['choice', 'number']
  const [firsts, seconds] = [usable(before, kinds), usable(second, kinds)]
  const guess = (index) => {
    const name = before.columns[index]?.name
    const same = after && seconds.find(([, column]) => column.name === name)
    return String((same || seconds.find(([other]) => after || other !== index) || [''])[0])
  }
  const firstPick = interesting(firsts)
  const [pairs, setPairs] = useState(() => [{ from: String(firstPick), to: guess(firstPick), answer: '' }])
  const change = (at, part) => setPairs((list) => list.map((pair, index) => (index === at ? { ...pair, ...part, ...(part.from !== undefined && { to: guess(Number(part.from)), answer: '' }) } : pair)))
  function switchTo(next) {
    const allowed = usable(before, next === 'average' ? ['number'] : ['choice', 'number'])
    const best = allowed.find(([, column]) => (next === 'average' ? !/grade|age|year/i.test(column.name) : column.kind === 'choice')) || allowed[0]
    setMeasure(next)
    const from = best?.[0] ?? ''
    const wanted = next === 'average' ? 'number' : 'choice'
    const match = second.columns.findIndex((column, index) => (after ? column.name === before.columns[from]?.name : index !== from && column.kind === wanted))
    setPairs([{ from: String(from), to: String(match), answer: '' }])
  }

  const rows = pairs.map((pair) => {
    const [a, b] = [before.columns[Number(pair.from)], second.columns[Number(pair.to)]]
    if (pair.from === '' || !a || !b) return null
    const label = a.name
    if (measure === 'percent') {
      const answers = [...new Map([...b.values, ...a.values].filter(Boolean).map((value) => [value.toLowerCase(), value])).values()].slice(0, 40)
      const answer = pair.answer || [...countAnswers(b).bars].sort((x, y) => y.count - x.count)[0]?.label
      const [x, y] = [percentAnswering(a, answer), percentAnswering(b, answer)]
      return { label: `${label} "${answer}"`, from: x.percent, to: y.percent, n: [x.n, y.n], answers, answer }
    }
    if (!after) { const both = compareBeforeAfter(a, b); return both && { label, from: both.from, to: both.to, n: [both.n, both.n], up: both.up } }
    const [x, y] = [describeNumbers(a), describeNumbers(b)]
    return x && y && { label, from: x.mean, to: y.mean, n: [x.n, y.n] }
  })
  const shown = rows.filter(Boolean)
  const show = (value) => (measure === 'percent' ? String(Math.round(value)) : tidy(value))
  const first = shown[0]
  const [least, most] = first ? [Math.min(...first.n), Math.max(...first.n)] : [0, 0]
  return (
    <Chart start={shown.length === 1 ? first.label : 'Before and after'} series={shown.length === 1 ? null : ['Before', 'After']} unit={measure === 'percent' ? '%' : ''}
      note={first ? `${after ? `${first.n[0]} people answered before, ${first.n[1]} after.` : `${first.n[0]} people answered both times.`}${measure === 'average' ? ' Bars show averages.' : ''}` : ''}
      bars={shown.length === 1 ? [['Before', first.from, first.n[0]], ['After', first.to, first.n[1]]].map(([label, value, n]) => ({ label, values: [value], texts: [show(value)], detail: `${n} people` }))
        : shown.map((row) => ({ label: row.label, values: [row.from, row.to], texts: [show(row.from), show(row.to)] }))}
      facts={first ? [[`${show(first.from)}${measure === 'percent' ? '%' : ''} to ${show(first.to)}${measure === 'percent' ? '%' : ''}`, 'before to after'],
        [`${first.to >= first.from ? '+' : ''}${show(first.to - first.from)}`, measure === 'percent' ? 'percentage points' : 'change in the average'],
        ...(first.up !== undefined ? [[`${first.up} of ${first.n[0]}`, 'people went up']] : [])] : []}
      warnings={[...(after && most > least * 1.25 ? ['Your two groups are different sizes. Different people may have answered, which can change the average by itself.'] : after ? ['These may not be the same people both times. If they are, say so, because it makes your proof stronger.'] : []), ...cautions({ n: least, comparing: true })]}>
      <div className="pl-filters" role="group" aria-label="How to compare"><button type="button" aria-pressed={measure === 'average'} disabled={!usable(before, ['number']).length} onClick={() => switchTo('average')}>Average score</button><button type="button" aria-pressed={measure === 'percent'} onClick={() => switchTo('percent')}>Percent who gave an answer</button></div>
      {!after && <p className="st-muted">Using one sheet with before and after columns. Have two separate surveys? Paste the second one above.</p>}
      {pairs.map((pair, index) => (
        <div className="wr-pair" key={index}>
          <Pick label={`Question ${index + 1}, before`} value={pair.from} onChange={(from) => change(index, { from })} options={listOf(firsts)} />
          <Pick label="Same question, after" value={pair.to} onChange={(to) => change(index, { to })} options={listOf(seconds)} />
          {measure === 'percent' && rows[index] && <Pick label="Answer to count" value={rows[index].answer} onChange={(answer) => change(index, { answer })} options={rows[index].answers.map((answer) => [answer, answer])} />}
          {pairs.length > 1 && <button type="button" className="st-link" onClick={() => setPairs((list) => list.filter((_, at) => at !== index))}>Remove</button>}
        </div>
      ))}
      {pairs.length < 6 && firsts.length > 1 && <button type="button" className="st-link" onClick={() => { const next = firsts.find(([index]) => !pairs.some((pair) => pair.from === String(index))) || firsts[0]; setPairs((list) => [...list, { from: String(next[0]), to: guess(next[0]), answer: '' }]) }}>Add another question</button>}
    </Chart>
  )
}

const Nothing = ({ children }) => <section className="st-panel"><p className="st-muted">{children}</p></section>

function Chart({ start, note, bars, unit = '', series = null, facts, warnings, children }) {
  const canvas = useRef(null)
  const [own, setOwn] = useState(null) // the student's title, kept until the question changes
  const title = own?.for === start ? own.text : start
  useEffect(() => { if (bars.length) drawBars(canvas.current, { title: title || ' ', note, bars, unit, series }) })
  return (
    <div className="st-grid two">
      <section className="st-panel">
        {bars.length ? <canvas ref={canvas} className="wr-canvas" role="img" aria-label={`${title}. ${bars.map((bar) => `${bar.label}: ${bar.texts.join(' to ')}${unit}`).join('; ')}`} /> : <p className="st-muted">Pick two questions to compare.</p>}
        <label className="st-label" htmlFor="wr-chart-title">Chart title</label>
        <input id="wr-chart-title" className="st-input" maxLength={120} value={title} onChange={(event) => setOwn({ for: start, text: event.target.value })} />
        <div className="st-actions"><button type="button" className="btn btn-p" disabled={!bars.length} onClick={() => downloadCanvas(canvas.current, title)}>Download picture</button></div>
        <p className="st-muted">A strong title says what you found, like &quot;Confidence doubled after our workshop&quot;. The picture is sharp enough for a slide or poster.</p>
        <details className="pj-guide"><summary>See the numbers as a table</summary>
          <table className="wr-table"><thead><tr><th>Answer</th>{(series || ['Value']).map((name) => <th key={name}>{name}</th>)}{bars[0]?.detail && <th>People</th>}</tr></thead><tbody>{bars.map((bar) => <tr key={bar.label}><td>{bar.label}</td>{bar.texts.map((text, index) => <td key={index}>{text}{unit}</td>)}{bar.detail && <td>{bar.detail.replace(' people', '')}</td>}</tr>)}</tbody></table>
        </details>
      </section>
      <section className="st-panel">
        {children}
        {facts.length > 0 && <div className="wr-facts">{facts.map(([value, label]) => <div key={label}><strong>{value}</strong><span>{label}</span></div>)}</div>}
        <h3>Say it honestly</h3>
        <ul className="wr-warn">{warnings.map((text) => <li key={text}>{text}</li>)}</ul>
      </section>
    </div>
  )
}
