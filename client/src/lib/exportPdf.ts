import jsPDF from 'jspdf';
import autoTable, { type UserOptions } from 'jspdf-autotable';
import type { ReportData } from '../types';
import { jakartaDateKey } from './format';

const BRAND: [number, number, number] = [0, 87, 184]; // #0057B8
const BRAND_SOFT: [number, number, number] = [240, 247, 255]; // #F0F7FF
const SKY_BLUE: [number, number, number] = [3, 105, 161]; // #0369A1
const INK: [number, number, number] = [15, 23, 42]; // #0F172A
const MUTED: [number, number, number] = [71, 85, 105]; // #475569
const LINE: [number, number, number] = [226, 232, 240]; // #E2E8F0
const GREEN: [number, number, number] = [21, 128, 61]; // #15803D
const RED: [number, number, number] = [185, 28, 28]; // #B91C1C
const GOLD: [number, number, number] = [197, 150, 62]; // #C5963E

const margin = 12;
const pageWidth = 297;
const pageHeight = 210;
const contentWidth = pageWidth - margin * 2;

type DocWithTable = jsPDF & { lastAutoTable?: { finalY: number } };

const money = (value: number) => `Rp ${Math.round(value).toLocaleString('id-ID')}`;
const count = (value: number) => value.toLocaleString('id-ID');

function drawMasthead(doc: jsPDF, report: ReportData, reportTitle: string) {
  doc.setTextColor(...BRAND);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('ALL IN KOPI', margin, 16);

  doc.setTextColor(...INK);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(reportTitle, pageWidth - margin, 13, { align: 'right' });

  doc.setTextColor(...MUTED);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(`Dicetak: ${report.meta.printedAt}`, pageWidth - margin, 18, { align: 'right' });

  doc.setDrawColor(...BRAND);
  doc.setLineWidth(0.9);
  doc.line(margin, 22, pageWidth - margin, 22);
}

function drawFooter(doc: jsPDF, report: ReportData, reportTitle: string) {
  const pages = doc.getNumberOfPages();
  for (let index = 1; index <= pages; index += 1) {
    doc.setPage(index);
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.25);
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(`All In Kopi · ${reportTitle} (${report.meta.periodLabel})`, margin, pageHeight - 7);
    doc.text(`Halaman ${index} dari ${pages}`, pageWidth - margin, pageHeight - 7, { align: 'right' });
  }
}

function drawFilterStrip(doc: jsPDF, report: ReportData, startY: number): number {
  const boxH = 14;
  doc.setFillColor(...BRAND_SOFT);
  doc.rect(margin, startY, contentWidth, boxH, 'F');
  doc.setFillColor(...BRAND);
  doc.rect(margin, startY, 1.4, boxH, 'F');

  const cols = [
    { label: 'PERIODE LAPORAN', value: report.meta.periodLabel, accent: true },
    { label: 'CAKUPAN BARISTA', value: report.meta.baristaName ?? 'Semua Barista', accent: true },
    { label: 'METODE PEMBAYARAN', value: report.meta.paymentLabel, accent: false },
  ];
  const colW = contentWidth / 3;

  cols.forEach((col, i) => {
    const x = margin + 5 + i * colW;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...MUTED);
    doc.text(col.label, x, startY + 5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...(col.accent ? BRAND : INK));
    doc.text(col.value, x, startY + 10.5);
  });

  return startY + boxH + 5;
}

function drawSummaryGrid(doc: jsPDF, report: ReportData, startY: number): number {
  const gap = 3;
  const boxW = (contentWidth - gap * 2) / 3;
  const boxH = 15;

  const rows: Array<
    Array<{ label: string; value: string; sub?: string; color: [number, number, number] }>
  > = [
    [
      { label: 'GRAND TOTAL OMZET', value: money(report.summary.revenue), color: BRAND },
      { label: 'TOTAL SETORAN CASH', value: money(report.summary.cash), color: GREEN },
      { label: 'TOTAL PENDAPATAN QRIS', value: money(report.summary.qris), color: SKY_BLUE },
    ],
    [
      { label: 'TOTAL CUP TERJUAL', value: `${count(report.summary.cups)} cup`, color: INK },
      { label: 'TRANSAKSI SUKSES', value: `${count(report.summary.successCount)} order`, color: INK },
      {
        label: 'TRANSAKSI CANCEL',
        value: `${count(report.summary.voidCount)} order`,
        sub: 'tidak masuk omzet',
        color: RED,
      },
    ],
  ];

  rows.forEach((row, rIdx) => {
    const y = startY + rIdx * (boxH + gap);
    row.forEach((cell, cIdx) => {
      const x = margin + cIdx * (boxW + gap);
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...LINE);
      doc.setLineWidth(0.3);
      doc.roundedRect(x, y, boxW, boxH, 1.5, 1.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(...MUTED);
      doc.text(cell.label, x + 3.5, y + 5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(...cell.color);
      doc.text(cell.value, x + 3.5, y + 11.5);

      if (cell.sub) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.5);
        doc.setTextColor(...RED);
        doc.text(cell.sub, x + boxW - 3.5, y + 11.5, { align: 'right' });
      }
    });
  });

  return startY + rows.length * (boxH + gap) + 3;
}

function sectionHeading(doc: jsPDF, title: string, y: number): number {
  const safeY = y > pageHeight - 36 ? (doc.addPage(), 16) : y;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...BRAND);
  doc.text(title.toUpperCase(), margin, safeY);
  doc.setDrawColor(...BRAND);
  doc.setLineWidth(0.4);
  doc.line(margin, safeY + 1.5, margin + 45, safeY + 1.5);
  return safeY + 4;
}

function renderTable(
  doc: jsPDF,
  head: string[],
  body: string[][],
  startY: number,
  options: Partial<UserOptions> = {},
): number {
  autoTable(doc, {
    startY,
    head: [head],
    body,
    showHead: 'everyPage',
    margin: { top: 14, right: margin, bottom: 16, left: margin },
    styles: {
      font: 'helvetica',
      fontSize: 7.5,
      cellPadding: 2.2,
      textColor: INK,
      lineColor: LINE,
      lineWidth: 0.15,
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: BRAND,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.5,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    ...options,
  });

  return ((doc as DocWithTable).lastAutoTable?.finalY ?? startY) + 7;
}

export function buildReportPdf(
  report: ReportData,
  filename?: string,
  includeDetails = true,
  reportTitle = 'LAPORAN PENJUALAN',
) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  drawMasthead(doc, report, reportTitle);
  let cursor = drawFilterStrip(doc, report, 26);
  cursor = drawSummaryGrid(doc, report, cursor);

  // Rekap Per Barista hanya tampil saat mode Semua Barista
  if (!report.meta.baristaId) {
    cursor = sectionHeading(doc, 'Rekap Setoran Per Barista', cursor);
    const baristaRows = report.perBarista.map((row) => [
      row.name,
      count(row.orders),
      count(row.cups),
      money(row.cash),
      money(row.qris),
      money(row.revenue),
    ]);
    baristaRows.push([
      'TOTAL',
      count(report.summary.successCount),
      count(report.summary.cups),
      money(report.summary.cash),
      money(report.summary.qris),
      money(report.summary.revenue),
    ]);

    cursor = renderTable(
      doc,
      ['Nama Barista', 'Order', 'Cup', 'Setoran Cash', 'Total QRIS', 'Total Omzet'],
      baristaRows,
      cursor,
      {
        columnStyles: {
          0: { cellWidth: 73 },
          1: { cellWidth: 28, halign: 'right' },
          2: { cellWidth: 28, halign: 'right' },
          3: { cellWidth: 48, halign: 'right' },
          4: { cellWidth: 48, halign: 'right' },
          5: { cellWidth: 48, halign: 'right', fontStyle: 'bold' },
        },
        didParseCell: (data) => {
          if (data.section === 'body' && data.row.index === baristaRows.length - 1) {
            data.cell.styles.fillColor = BRAND_SOFT;
            data.cell.styles.textColor = BRAND;
            data.cell.styles.fontStyle = 'bold';
          }
        },
      },
    );
  }

  cursor = sectionHeading(doc, 'Rekap Menu Terjual & Prioritas Restok', cursor);
  cursor = renderTable(
    doc,
    ['#', 'Nama Menu', 'Kategori', 'Cup', 'Total Pendapatan', 'Kontribusi'],
    report.perMenu.length
      ? report.perMenu.map((item, idx) => [
          String(idx + 1),
          item.name,
          item.category,
          count(item.cups),
          money(item.revenue),
          `${Number(item.revenueShare).toFixed(1)}%`,
        ])
      : [['-', 'Belum ada penjualan pada periode ini.', '', '', '', '']],
    cursor,
    {
      columnStyles: {
        0: { cellWidth: 12, halign: 'center', fontStyle: 'bold' },
        1: { cellWidth: 96 },
        2: { cellWidth: 42 },
        3: { cellWidth: 30, halign: 'right' },
        4: { cellWidth: 55, halign: 'right' },
        5: { cellWidth: 38, halign: 'right' },
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 0 && data.row.index < 3) {
          data.cell.styles.textColor = GOLD;
        }
      },
    },
  );

  if (includeDetails) {
    cursor = sectionHeading(doc, 'Log Rincian Transaksi', cursor);
    renderTable(
      doc,
      ['No', 'Invoice', 'Waktu', 'Barista', 'Detail Item & Qty', 'Metode', 'Total', 'Status'],
      report.orders.length
        ? report.orders.map((order, index) => [
            String(index + 1),
            order.invoiceNumber,
            order.createdAtLabel ?? '',
            order.baristaName ?? '',
            order.items.map((item) => `${item.quantity}x ${item.menuName}`).join('; '),
            order.paymentMethod === 'cash' ? 'Cash' : 'QRIS',
            money(order.totalAmount),
            order.status === 'success' ? 'SUKSES' : `CANCEL - ${order.voidReason ?? 'tanpa alasan'}`,
          ])
        : [['', '', '', '', 'Tidak ada transaksi pada periode ini.', '', '', '']],
      cursor,
      {
        columnStyles: {
          0: { cellWidth: 9, halign: 'center' },
          1: { cellWidth: 34 },
          2: { cellWidth: 30 },
          3: { cellWidth: 30 },
          4: { cellWidth: 82 },
          5: { cellWidth: 16, halign: 'center' },
          6: { cellWidth: 26, halign: 'right' },
          7: { cellWidth: 46 },
        },
        didParseCell: (data) => {
          if (data.section === 'body' && data.column.index === 7) {
            const raw = String(data.cell.raw ?? '');
            if (raw.startsWith('CANCEL')) {
              data.cell.styles.textColor = RED;
              data.cell.styles.fontStyle = 'bold';
            } else {
              data.cell.styles.textColor = INK;
            }
          }
        },
      },
    );
  }

  drawFooter(doc, report, reportTitle);
  doc.save(filename || `Laporan-AllInKopi-${jakartaDateKey(report.meta.from)}.pdf`);
}
