// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { captureAsPng, captureAsPdf } from './exportUtils'

// ─── Constants ────────────────────────────────────────────────────────────────

const FAKE_DATA_URL = 'data:image/png;base64,fakeimagedata=='
const LS_KEY = 'personalImpact_inputs'

// ─── Hoisted mocks ────────────────────────────────────────────────────────────
//
// vi.hoisted ensures these fn references exist before vi.mock factories run.
// We include jsPDF (the constructor) here so we can re-apply its implementation
// in beforeEach after vi.clearAllMocks() wipes it.

const mocks = vi.hoisted(() => ({
  toPng: vi.fn<[HTMLElement, object], Promise<string>>(),
  jsPDF: vi.fn(),         // the class constructor
  pdfSave: vi.fn(),
  pdfAddImage: vi.fn(),
  pdfAddPage: vi.fn(),
  pdfGetImageProperties: vi.fn(),
  pdfRect: vi.fn(),
  pdfSetFillColor: vi.fn(),
  pdfSetTextColor: vi.fn(),
  pdfSetFontSize: vi.fn(),
  pdfSetFont: vi.fn(),
  pdfText: vi.fn(),
  pdfSplitTextToSize: vi.fn(),
}))

vi.mock('html-to-image', () => ({ toPng: mocks.toPng }))
vi.mock('jspdf', () => ({ jsPDF: mocks.jsPDF }))

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeEl() {
  return document.createElement('div')
}

/** Flatten all pdf.text() call arguments into one searchable JSON string */
function allPdfText() {
  return JSON.stringify(mocks.pdfText.mock.calls)
}

// Page dimension reference (pdfWidth=595, pdfHeight=842):
//   imgHeight = (imgH × 595) / imgW
//   1 page  : w=800 h=600  → 446.25  (< 842)
//   2 pages : w=800 h=1500 → 1117.5  (between 842 and 1684)
//   3 pages : w=800 h=2400 → 1785    (between 1684 and 2526)

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()

  // Re-apply implementations after clearAllMocks wipes them
  mocks.toPng.mockResolvedValue(FAKE_DATA_URL)
  // Must use `function` (not arrow) so Vitest v4 allows it as a `new`-able constructor
  mocks.jsPDF.mockImplementation(function () {
    return {
      internal: { pageSize: { getWidth: () => 595, getHeight: () => 842 } },
      getImageProperties: mocks.pdfGetImageProperties,
      addImage: mocks.pdfAddImage,
      addPage: mocks.pdfAddPage,
      save: mocks.pdfSave,
      rect: mocks.pdfRect,
      setFillColor: mocks.pdfSetFillColor,
      setTextColor: mocks.pdfSetTextColor,
      setFontSize: mocks.pdfSetFontSize,
      setFont: mocks.pdfSetFont,
      text: mocks.pdfText,
      splitTextToSize: mocks.pdfSplitTextToSize,
    }
  })
  // Default: single-page image (imgHeight 446 < 842)
  mocks.pdfGetImageProperties.mockReturnValue({ width: 800, height: 600 })
  // splitTextToSize returns the raw text as a single-element array
  mocks.pdfSplitTextToSize.mockImplementation((text: string) => [text])
})

// ─── captureAsPng ─────────────────────────────────────────────────────────────

describe('captureAsPng', () => {
  it('calls toPng with pixelRatio 2, cacheBust true, and dark background', async () => {
    const el = makeEl()
    await captureAsPng(el, 'test.png')
    expect(mocks.toPng).toHaveBeenCalledWith(
      el,
      expect.objectContaining({ pixelRatio: 2, cacheBust: true, backgroundColor: '#0a0a0f' }),
    )
  })

  it('triggers a click on the download anchor to initiate the download', async () => {
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {})
    await captureAsPng(makeEl(), 'chart.png')
    expect(clickSpy).toHaveBeenCalledTimes(1)
    clickSpy.mockRestore()
  })

  it('sets the correct filename and data-url href on the anchor element', async () => {
    const capturedAnchors: HTMLAnchorElement[] = []
    const origCreate = document.createElement.bind(document)
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      const el = origCreate(tag as keyof HTMLElementTagNameMap)
      if (tag === 'a') {
        capturedAnchors.push(el as HTMLAnchorElement)
        vi.spyOn(el, 'click').mockImplementation(() => {})
      }
      return el
    })

    await captureAsPng(makeEl(), 'gdp-chart.png')

    expect(capturedAnchors).toHaveLength(1)
    expect(capturedAnchors[0].download).toBe('gdp-chart.png')
    expect(capturedAnchors[0].href).toBe(FAKE_DATA_URL)

    vi.restoreAllMocks()
  })
})

// ─── captureAsPdf ─────────────────────────────────────────────────────────────

describe('captureAsPdf', () => {
  it('calls toPng with pixelRatio 2 and dark background', async () => {
    const el = makeEl()
    await captureAsPdf(el, 'report.pdf')
    expect(mocks.toPng).toHaveBeenCalledWith(
      el,
      expect.objectContaining({ pixelRatio: 2, backgroundColor: '#0a0a0f' }),
    )
  })

  it('saves the PDF with the given filename', async () => {
    await captureAsPdf(makeEl(), 'us-economy-2026.pdf')
    expect(mocks.pdfSave).toHaveBeenCalledWith('us-economy-2026.pdf')
  })

  it('calls addImage on the first page at y=0 with full pdf width', async () => {
    await captureAsPdf(makeEl(), 'report.pdf')
    const [dataUrl, fmt, x, y, w] = mocks.pdfAddImage.mock.calls[0]
    expect(dataUrl).toBe(FAKE_DATA_URL)
    expect(fmt).toBe('PNG')
    expect(x).toBe(0)
    expect(y).toBe(0)
    expect(w).toBe(595)
  })

  it('does NOT call addPage when content fits in one page', async () => {
    // imgHeight = 600 × 595 / 800 = 446.25 < 842
    mocks.pdfGetImageProperties.mockReturnValue({ width: 800, height: 600 })
    await captureAsPdf(makeEl(), 'report.pdf')
    expect(mocks.pdfAddPage).not.toHaveBeenCalled()
  })

  it('calls addPage once and addImage twice when content spans two pages', async () => {
    // imgHeight = 1500 × 595 / 800 = 1117.5 — between 842 and 1684
    mocks.pdfGetImageProperties.mockReturnValue({ width: 800, height: 1500 })
    await captureAsPdf(makeEl(), 'report.pdf')
    expect(mocks.pdfAddPage).toHaveBeenCalledTimes(1)
    expect(mocks.pdfAddImage).toHaveBeenCalledTimes(2)
  })

  it('calls addPage twice and addImage three times when content spans three pages', async () => {
    // imgHeight = 2400 × 595 / 800 = 1785 — between 1684 and 2526
    mocks.pdfGetImageProperties.mockReturnValue({ width: 800, height: 2400 })
    await captureAsPdf(makeEl(), 'report.pdf')
    expect(mocks.pdfAddPage).toHaveBeenCalledTimes(2)
    expect(mocks.pdfAddImage).toHaveBeenCalledTimes(3)
  })

  it('uses a negative y offset for the image on subsequent pages', async () => {
    // The second addImage call on page 2 should scroll the image up (negative y)
    mocks.pdfGetImageProperties.mockReturnValue({ width: 800, height: 1500 })
    await captureAsPdf(makeEl(), 'report.pdf')
    const secondCallY = mocks.pdfAddImage.mock.calls[1][3]
    expect(secondCallY).toBeLessThan(0)
  })
})

// ─── Personal summary (tested via captureAsPdf) ───────────────────────────────

describe('captureAsPdf — personal summary', () => {
  it('does not add an extra page when localStorage is empty', async () => {
    await captureAsPdf(makeEl(), 'report.pdf')
    expect(mocks.pdfAddPage).not.toHaveBeenCalled()
  })

  it('does not add an extra page when salary inputs are zero', async () => {
    localStorage.setItem(
      LS_KEY,
      JSON.stringify({ startYear: 2000, startingSalary: 0, currentSalary: 0 }),
    )
    await captureAsPdf(makeEl(), 'report.pdf')
    expect(mocks.pdfAddPage).not.toHaveBeenCalled()
  })

  it('adds exactly one extra page when complete salary inputs exist', async () => {
    localStorage.setItem(
      LS_KEY,
      JSON.stringify({
        startYear: 2005,
        startingSalary: 50000,
        currentSalary: 90000,
        homePurchaseYear: null,
        homePurchasePrice: null,
      }),
    )
    await captureAsPdf(makeEl(), 'report.pdf')
    expect(mocks.pdfAddPage).toHaveBeenCalledTimes(1)
  })

  it('personal summary text includes the career start year and both salaries', async () => {
    localStorage.setItem(
      LS_KEY,
      JSON.stringify({
        startYear: 1999,
        startingSalary: 45000,
        currentSalary: 85000,
        homePurchaseYear: null,
        homePurchasePrice: null,
      }),
    )
    await captureAsPdf(makeEl(), 'report.pdf')
    const text = allPdfText()
    expect(text).toContain('1999')
    expect(text).toContain('45,000')
    expect(text).toContain('85,000')
  })

  it('personal summary includes home purchase year and price when provided', async () => {
    localStorage.setItem(
      LS_KEY,
      JSON.stringify({
        startYear: 2010,
        startingSalary: 60000,
        currentSalary: 100000,
        homePurchaseYear: 2015,
        homePurchasePrice: 300000,
      }),
    )
    await captureAsPdf(makeEl(), 'report.pdf')
    const text = allPdfText()
    expect(text).toContain('2015')
    expect(text).toContain('300,000')
  })

  it('does not crash and skips the summary page when localStorage contains malformed JSON', async () => {
    localStorage.setItem(LS_KEY, '{ this is not : valid json }')
    await expect(captureAsPdf(makeEl(), 'report.pdf')).resolves.toBeUndefined()
    expect(mocks.pdfAddPage).not.toHaveBeenCalled()
  })
})
