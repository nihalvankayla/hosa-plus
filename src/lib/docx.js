// Makes a small Word document: Arial 12, double-spaced, 1 inch margins, running header with page numbers.
// It opens in Word and Google Docs, where teams add photos and finish the design.
const escape = (text) => String(text).replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[char])).replace(/[^\P{Cc}\t]/gu, '')
const run = (text, extra = '') => `<w:r><w:rPr>${extra}</w:rPr><w:t xml:space="preserve">${escape(text)}</w:t></w:r>`
const para = (inside, props = '') => `<w:p><w:pPr>${props}</w:pPr>${inside}</w:p>`
const BREAK = '<w:p><w:r><w:br w:type="page"/></w:r></w:p>'

function blockXml(block) {
  if (block.kind === 'heading') return para(run(block.text, '<w:b/>'), '<w:keepNext/>')
  if (block.kind === 'bullet') return para(run(`•\t${block.text}`), '<w:tabs><w:tab w:val="left" w:pos="720"/></w:tabs><w:ind w:left="720" w:hanging="360"/>')
  if (block.kind === 'photo') return para(run(`[Put your photo here: ${block.text}]`, '<w:i/>'), '<w:jc w:val="center"/>')
  return para(run(block.text), '<w:ind w:firstLine="720"/>')
}

// parts: { title: [centered lines] or null, header, sections: [{ blocks, newPage }] }
export function makeDocx({ title, header, sections }) {
  const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'
  const R = 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'
  const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
  const body = [
    ...(title ? [...Array(4).fill(para('')), ...title.map((line, index) => para(run(line, index ? '' : '<w:b/>'), '<w:jc w:val="center"/>')), BREAK] : []),
    ...sections.flatMap(({ blocks, newPage }, index) => [...(newPage && index ? [BREAK] : []), ...blocks.map(blockXml)]),
  ].join('')
  return zip({
    '[Content_Types].xml': `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/></Types>`,
    '_rels/.rels': `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`,
    'word/_rels/document.xml.rels': `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/></Relationships>`,
    'word/styles.xml': `${HEAD}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:before="0" w:after="0" w:line="480" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`,
    'word/header1.xml': `${HEAD}<w:hdr ${W}>${para(`${run(header)}<w:r><w:tab/></w:r><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>`, '<w:tabs><w:tab w:val="right" w:pos="9360"/></w:tabs><w:spacing w:line="240" w:lineRule="auto"/>')}</w:hdr>`,
    // The title page has no header, and the page after it is page 1.
    'word/document.xml': `${HEAD}<w:document ${W} ${R}><w:body>${body}<w:sectPr><w:headerReference w:type="default" r:id="rId2"/><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/>${title ? '<w:pgNumType w:start="0"/><w:titlePg/>' : ''}</w:sectPr></w:body></w:document>`,
  })
}

// A plain zip file with no compression, which is all a small Word file needs.
export function zip(files) {
  const encoder = new TextEncoder()
  const chunks = []
  const index = []
  let offset = 0
  const push = (bytes) => { chunks.push(bytes); offset += bytes.length }
  const fields = (...pairs) => {
    const bytes = new Uint8Array(pairs.reduce((sum, [size]) => sum + size, 0))
    const view = new DataView(bytes.buffer)
    let at = 0
    pairs.forEach(([size, value]) => { if (size === 2) view.setUint16(at, value, true); else view.setUint32(at, value, true); at += size })
    return bytes
  }
  Object.entries(files).forEach(([name, text]) => {
    const [path, data] = [encoder.encode(name), encoder.encode(text)]
    const shared = [[2, 20], [2, 0x0800], [2, 0], [2, 0], [2, 0x5c21], [4, crc32(data)], [4, data.length], [4, data.length], [2, path.length], [2, 0]]
    index.push([path, fields([4, 0x02014b50], [2, 20], ...shared, [2, 0], [2, 0], [2, 0], [4, 0], [4, offset])])
    push(fields([4, 0x04034b50], ...shared))
    push(path)
    push(data)
  })
  const start = offset
  index.forEach(([path, entry]) => { push(entry); push(path) })
  push(fields([4, 0x06054b50], [2, 0], [2, 0], [2, index.length], [2, index.length], [4, offset - start], [4, start], [2, 0]))
  const out = new Uint8Array(offset)
  let at = 0
  chunks.forEach((chunk) => { out.set(chunk, at); at += chunk.length })
  return out
}

function crc32(bytes) {
  let crc = ~0
  for (const byte of bytes) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
  }
  return ~crc >>> 0
}
