import * as pdfjsLib from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

// Serve the worker with the app so it always matches the installed version
pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl

const readable = (message, options) => Object.assign(new Error(message, options), { readable: true })

export const MAX_PDF_MB = 200

// Reads a PDF on the student's own device, one page at a time, so size isn't limited by
// the server. Returns an array with the text of each page. Errors are safe to show.
export async function readPdf(file, onProgress) {
  if (file.size > MAX_PDF_MB * 1024 * 1024) throw readable(`That PDF is over ${MAX_PDF_MB} MB. Try splitting it into parts.`)

  const task = pdfjsLib.getDocument({ data: await file.arrayBuffer() })
  try {
    const pdf = await task.promise
    const pages = []
    for (let number = 1; number <= pdf.numPages; number += 1) {
      const page = await pdf.getPage(number)
      const { items } = await page.getTextContent()
      pages.push(items.map((item) => item.str + (item.hasEOL ? '\n' : ' ')).join('').replace(/[ \t]+/g, ' ').trim())
      page.cleanup()
      onProgress?.(number, pdf.numPages)
    }
    // Scans are pictures of pages: they have little or no text to read.
    if (pages.join('').length < pdf.numPages * 25) throw readable('This PDF looks like scanned pictures, so there is no text to read. Try a version where you can select the words.')
    return pages
  } catch (error) {
    if (error.name === 'PasswordException') throw readable('That PDF is locked with a password. Remove the password and try again.', { cause: error })
    if (error.name === 'InvalidPDFException') throw readable('That file is damaged or is not really a PDF.', { cause: error })
    throw error
  } finally {
    task.destroy()
  }
}
