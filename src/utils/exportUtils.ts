import { toPng } from 'html-to-image'
import { jsPDF } from 'jspdf'

export async function captureAsPng(element: HTMLElement, filename: string): Promise<void> {
  const dataUrl = await toPng(element, {
    pixelRatio: 2,
    cacheBust: true,
    backgroundColor: '#0a0a0f',
  })
  const link = document.createElement('a')
  link.download = filename
  link.href = dataUrl
  link.click()
}

export async function captureAsPdf(element: HTMLElement, filename: string): Promise<void> {
  const dataUrl = await toPng(element, {
    pixelRatio: 2,
    cacheBust: true,
    backgroundColor: '#0a0a0f',
  })

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' })
  const props = pdf.getImageProperties(dataUrl)
  const pdfWidth = pdf.internal.pageSize.getWidth()
  const pdfHeight = pdf.internal.pageSize.getHeight()
  const imgHeight = (props.height * pdfWidth) / props.width

  // Multi-page: place the full-height image with negative offset on each subsequent page
  let heightLeft = imgHeight
  let position = 0

  pdf.addImage(dataUrl, 'PNG', 0, position, pdfWidth, imgHeight)
  heightLeft -= pdfHeight

  while (heightLeft > 0) {
    position -= pdfHeight
    pdf.addPage()
    pdf.addImage(dataUrl, 'PNG', 0, position, pdfWidth, imgHeight)
    heightLeft -= pdfHeight
  }

  // Append personal impact summary page if the user has filled in the Personal Impact form
  const summary = getPersonalSummary()
  if (summary) {
    pdf.addPage()
    pdf.setFillColor(10, 10, 15)
    pdf.rect(0, 0, pdfWidth, pdfHeight, 'F')

    pdf.setTextColor(255, 255, 255)
    pdf.setFontSize(18)
    pdf.setFont('helvetica', 'bold')
    pdf.text('Personal Impact Summary', 40, 60)

    pdf.setFontSize(11)
    pdf.setFont('helvetica', 'normal')
    pdf.setTextColor(180, 180, 200)
    const lines = pdf.splitTextToSize(summary, pdfWidth - 80)
    pdf.text(lines, 40, 95)

    pdf.setFontSize(9)
    pdf.setTextColor(100, 100, 120)
    pdf.text('For full analysis visit the Personal Impact tab · Source: FRED', 40, pdfHeight - 30)
  }

  pdf.save(filename)
}

function getPersonalSummary(): string | undefined {
  const LS_KEY = 'personalImpact_inputs'
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (!raw) return undefined
    const inputs = JSON.parse(raw) as {
      startYear: number
      startingSalary: number
      currentSalary: number
      homePurchaseYear: number | null
      homePurchasePrice: number | null
    }
    if (!inputs.startingSalary || !inputs.currentSalary) return undefined

    const lines: string[] = [
      `Career started: ${inputs.startYear}`,
      `Starting salary: $${inputs.startingSalary.toLocaleString()}`,
      `Current salary: $${inputs.currentSalary.toLocaleString()}`,
    ]

    if (inputs.homePurchaseYear && inputs.homePurchasePrice) {
      lines.push(
        `Home purchased: ${inputs.homePurchaseYear} for $${inputs.homePurchasePrice.toLocaleString()}`,
      )
    }

    lines.push('')
    lines.push(
      'For detailed purchasing power and housing analysis, visit the Personal Impact tab.',
    )

    return lines.join('\n')
  } catch {
    return undefined
  }
}
