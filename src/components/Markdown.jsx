// Shows the simple formatting AI models use (headings, lists, tables, bold) as real elements.
// Text is never inserted as HTML, so a reply can't run code.
export default function Markdown({ text }) {
  const lines = text.replace(/\r/g, '').split('\n')
  const blocks = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim() || /^\s*([-*_])\1{2,}\s*$/.test(line)) { i += 1; continue }

    const heading = line.match(/^\s*#{1,6}\s+(.*)/)
    if (heading) { blocks.push(<h4 key={i}>{inline(heading[1])}</h4>); i += 1; continue }

    if (line.includes('|') && /^\s*\|?[\s:|-]*-{2,}[\s:|-]*$/.test(lines[i + 1] || '')) {
      const key = i
      const head = cells(line)
      const rows = []
      for (i += 2; i < lines.length && lines[i].includes('|'); i += 1) rows.push(cells(lines[i]))
      blocks.push(
        <div className="md-table" key={key}><table>
          <thead><tr>{head.map((cell, n) => <th key={n}>{inline(cell)}</th>)}</tr></thead>
          <tbody>{rows.map((row, n) => <tr key={n}>{head.map((_, c) => <td key={c}>{inline(row[c] || '')}</td>)}</tr>)}</tbody>
        </table></div>,
      )
      continue
    }

    const isItem = (value) => /^\s*([-*•+]|\d+[.)])\s+/.test(value || '')
    if (isItem(line)) {
      const key = i
      const items = []
      for (; i < lines.length && isItem(lines[i]); i += 1) {
        const [, indent, marker, body] = lines[i].match(/^(\s*)([-*•+]|\d+[.)])\s+(.*)/)
        items.push(<li key={i} style={{ marginLeft: Math.min(4, Math.floor(indent.replace(/\t/g, '  ').length / 2)) * 16 }}><span>{/\d/.test(marker) ? marker : '•'}</span><div>{inline(body)}</div></li>)
      }
      blocks.push(<ul key={key}>{items}</ul>)
      continue
    }

    blocks.push(<p key={i}>{inline(line)}</p>)
    i += 1
  }
  return <div className="md">{blocks}</div>
}

const cells = (line) => line.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim())

function inline(text) {
  return text.replace(/<br\s*\/?>/gi, ' ').split(/(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*\s][^*]*\*)/).map((part, i) => {
    if (/^(\*\*|__).+\1$/.test(part)) return <strong key={i}>{part.slice(2, -2)}</strong>
    if (/^`.+`$/.test(part)) return <code key={i}>{part.slice(1, -1)}</code>
    if (/^\*.+\*$/.test(part)) return <em key={i}>{part.slice(1, -1)}</em>
    return part
  })
}
