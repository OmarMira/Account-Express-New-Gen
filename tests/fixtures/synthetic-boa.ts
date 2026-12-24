/**
 * Deterministic, entirely invented, physical PDF statements for parser tests.
 * They do not use or copy customer PDFs, account data, amounts or references.
 * The bank format labels are used to exercise the existing BOA profile.
 */
export const SYNTHETIC_BOA_COMPANY = 'Sample Fixture LLC';
export const SYNTHETIC_BOA_REFERENCE = 'SYNTH030001';

export function syntheticBoaStatement(monthDay: string): Buffer {
  const match = /^(\d{2})-(\d{2})$/.exec(monthDay);
  if (!match) throw new Error('SUPPLY_MM_DD');
  const month = match[1]!;
  const endDay = match[2]!;
  const pages = month === '03' ? 3 : 1;
  const rowsPerPage = month === '03' ? 18 : 12;
  const count = pages * rowsPerPage;
  const rows = Array.from({ length: count }, (_, i) => {
    const day = String(1 + Math.floor(i * (Number(endDay) - 1) / count)).padStart(2, '0');
    const reference = 'SYNTH' + month + String(i + 1).padStart(4, '0');
    const descriptions = ['Zelle payment from Example Client for invoice', 'APPLE sample supplies', 'GOOG sample subscription', 'AMZN sample inventory'];
    const cents = i % 4 === 0 ? 12500 + i * 100 : -(850 + i * 25);
    return { date: month + '/' + day + '/25', description: descriptions[i % 4] + ' Conf# ' + reference, cents };
  });
  const start = 500000 + Number(month) * 10000;
  const end = start + rows.reduce((n, row) => n + row.cents, 0);
  const money = (cents: number) => (cents / 100).toFixed(2);
  const pdfEscape = (s: string) => s.replace(/([\\()])/g, '\\$1');
  const objects: string[] = [];
  const add = (object: string) => { objects.push(object); return objects.length; };
  const text = (x: number, y: number, s: string, size = 10) => 'BT /F1 ' + size + ' Tf 1 0 0 1 ' + x + ' ' + y + ' Tm (' + pdfEscape(s) + ') Tj ET\n';
  const catalog = add('<< /Type /Catalog /Pages 2 0 R >>');
  const parent = add('');
  const font = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const pageRefs: number[] = [];
  for (let p = 0; p < pages; p++) {
    let stream = text(42, 760, 'Bank of America, N.A.', 14)
      + text(42, 740, 'Business Advantage Relationship Banking')
      + text(42, 720, 'SYNTHETIC TEST DOCUMENT - NOT A BANK RECORD')
      + text(42, 700, SYNTHETIC_BOA_COMPANY)
      + text(42, 680, 'Account number: 0000 0000 1234')
      + text(42, 660, month + '/01/2025 to ' + month + '/' + endDay + '/2025');
    if (p === 0) {
      stream += text(42, 640, 'Beginning balance $' + money(start));
      stream += text(42, 620, 'Ending balance $' + money(end));
    }
    stream += text(42, 595, 'Date') + text(120, 595, 'Description') + text(515, 595, 'Amount');
    for (let i = 0; i < rowsPerPage; i++) {
      const row = rows[p * rowsPerPage + i]!;
      const y = 575 - i * 27;
      stream += text(42, y, row.date) + text(120, y, row.description, 9) + text(515, y, money(row.cents));
    }
    stream += text(42, 50, 'Sample statement page ' + (p + 1) + ' of ' + pages);
    const content = add('<< /Length ' + Buffer.byteLength(stream) + ' >>\nstream\n' + stream + 'endstream');
    pageRefs.push(add('<< /Type /Page /Parent ' + parent + ' 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ' + font + ' 0 R >> >> /Contents ' + content + ' 0 R >>'));
  }
  objects[parent - 1] = '<< /Type /Pages /Kids [' + pageRefs.map(id => id + ' 0 R').join(' ') + '] /Count ' + pageRefs.length + ' >>';
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(Buffer.byteLength(pdf, 'ascii'));
    pdf += (i + 1) + ' 0 obj\n' + objects[i] + '\nendobj\n';
  }
  const xref = Buffer.byteLength(pdf, 'ascii');
  pdf += 'xref\n0 ' + offsets.length + '\n0000000000 65535 f \n';
  for (const offset of offsets.slice(1)) pdf += String(offset).padStart(10, '0') + ' 00000 n \n';
  pdf += 'trailer\n<< /Size ' + offsets.length + ' /Root ' + catalog + ' 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
  return Buffer.from(pdf, 'ascii');
}
