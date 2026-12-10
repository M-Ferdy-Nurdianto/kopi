import ExcelJS from 'exceljs';

const BRAND_BLUE = 'FF0057B8';
const SOFT_BLUE = 'FFEAF3FF';
const INK = 'FF0F172A';
const MUTED = 'FF475569';
const CURRENCY = '"Rp" #,##0';
const PERCENT = '0.0%';

const METHOD_LABEL = { cash: 'Cash', qris: 'QRIS' };

function styleTitle(sheet, text, columnCount) {
  sheet.mergeCells(1, 1, 1, columnCount);
  const cell = sheet.getCell(1, 1);
  cell.value = text;
  cell.font = { bold: true, size: 16, color: { argb: 'FFFFFFFF' }, name: 'Calibri' };
  cell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: BRAND_BLUE } };
  sheet.getRow(1).height = 30;
}

function infoRow(sheet, rowIndex, label, value, columnCount) {
  const labelCell = sheet.getCell(rowIndex, 1);
  labelCell.value = label;
  labelCell.font = { bold: true, color: { argb: MUTED }, size: 10 };
  sheet.mergeCells(rowIndex, 2, rowIndex, columnCount);
  const valueCell = sheet.getCell(rowIndex, 2);
  valueCell.value = value;
  valueCell.font = { color: { argb: INK }, size: 10 };
}

function styleHeaderRow(sheet, rowIndex, columnCount) {
  const row = sheet.getRow(rowIndex);
  row.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
  row.alignment = { vertical: 'middle' };
  row.height = 20;
  for (let column = 1; column <= columnCount; column += 1) {
    row.getCell(column).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: BRAND_BLUE } };
    row.getCell(column).border = {
      bottom: { style: 'thin', color: { argb: 'FFBFD7F2' } },
    };
  }
}

function applyBorders(sheet, fromRow, toRow, columnCount) {
  for (let row = fromRow; row <= toRow; row += 1) {
    for (let column = 1; column <= columnCount; column += 1) {
      sheet.getCell(row, column).border = {
        top: { style: 'hair', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'hair', color: { argb: 'FFE2E8F0' } },
      };
    }
  }
}

function setWidths(sheet, widths) {
  widths.forEach((width, index) => {
    sheet.getColumn(index + 1).width = width;
  });
}

function summarySheet(workbook, report) {
  const sheet = workbook.addWorksheet('Ringkasan', { views: [{ showGridLines: false }] });
  const { meta, summary } = report;
  setWidths(sheet, [34, 26, 4, 18]);

  styleTitle(sheet, 'ALL IN KOPI — LAPORAN PENJUALAN', 4);
  sheet.mergeCells(2, 1, 2, 4);
  const tagline = sheet.getCell(2, 1);
  tagline.value = '#ALLINDULUBIARNGEJALANINYAALLOUT';
  tagline.font = { bold: true, size: 10, color: { argb: BRAND_BLUE } };
  tagline.alignment = { indent: 1 };

  infoRow(sheet, 4, 'Periode', meta.periodLabel, 4);
  infoRow(sheet, 5, 'Cakupan Barista', meta.baristaName ?? 'Semua barista', 4);
  infoRow(sheet, 6, 'Metode Pembayaran', meta.paymentLabel, 4);
  infoRow(sheet, 7, 'Dicetak Pada', meta.printedAt, 4);

  const headerRow = 9;
  sheet.getRow(headerRow).values = ['Metrik', 'Nilai'];
  styleHeaderRow(sheet, headerRow, 2);

  const metrics = [
    ['Total Transaksi Sukses', summary.successCount, 'integer'],
    ['Total Transaksi Void', summary.voidCount, 'integer'],
    ['Total Cup Terjual', summary.cups, 'integer'],
    ['Pendapatan Cash', summary.cash, 'currency'],
    ['Pendapatan QRIS', summary.qris, 'currency'],
    ['Grand Total Omzet', summary.revenue, 'currency'],
    ['Nilai Transaksi Void', summary.voidAmount, 'currency'],
  ];

  metrics.forEach(([label, value, type], index) => {
    const row = sheet.getRow(headerRow + 1 + index);
    row.getCell(1).value = label;
    row.getCell(1).font = { color: { argb: INK } };
    row.getCell(2).value = value;
    row.getCell(2).font = { bold: true, color: { argb: INK } };
    row.getCell(2).numFmt = type === 'currency' ? CURRENCY : '#,##0';
    if (label === 'Grand Total Omzet') {
      row.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SOFT_BLUE } };
      row.getCell(2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SOFT_BLUE } };
      row.font = { bold: true, color: { argb: BRAND_BLUE } };
    }
  });

  applyBorders(sheet, headerRow, headerRow + metrics.length, 2);
}

function baristaSheet(workbook, report) {
  const sheet = workbook.addWorksheet('Rekap Barista', { views: [{ showGridLines: false }] });
  setWidths(sheet, [26, 14, 14, 18, 18, 18]);
  styleTitle(sheet, 'REKAP PER BARISTA', 6);

  const headerRow = 3;
  sheet.getRow(headerRow).values = [
    'Nama Barista',
    'Jumlah Order',
    'Total Cup',
    'Setoran Cash',
    'Total QRIS',
    'Total Omzet',
  ];
  styleHeaderRow(sheet, headerRow, 6);

  report.perBarista.forEach((barista, index) => {
    const row = sheet.getRow(headerRow + 1 + index);
    row.values = [
      barista.name,
      barista.orders,
      barista.cups,
      barista.cash,
      barista.qris,
      barista.revenue,
    ];
    row.getCell(2).numFmt = '#,##0';
    row.getCell(3).numFmt = '#,##0';
    row.getCell(4).numFmt = CURRENCY;
    row.getCell(5).numFmt = CURRENCY;
    row.getCell(6).numFmt = CURRENCY;
  });

  const totalRowIndex = headerRow + report.perBarista.length + 1;
  const totalRow = sheet.getRow(totalRowIndex);
  totalRow.values = [
    'TOTAL',
    report.perBarista.reduce((sum, item) => sum + item.orders, 0),
    report.perBarista.reduce((sum, item) => sum + item.cups, 0),
    report.perBarista.reduce((sum, item) => sum + item.cash, 0),
    report.perBarista.reduce((sum, item) => sum + item.qris, 0),
    report.perBarista.reduce((sum, item) => sum + item.revenue, 0),
  ];
  totalRow.font = { bold: true, color: { argb: BRAND_BLUE } };
  totalRow.getCell(2).numFmt = '#,##0';
  totalRow.getCell(3).numFmt = '#,##0';
  totalRow.getCell(4).numFmt = CURRENCY;
  totalRow.getCell(5).numFmt = CURRENCY;
  totalRow.getCell(6).numFmt = CURRENCY;
  applyBorders(sheet, headerRow, totalRowIndex, 6);
}

function menuSheet(workbook, report) {
  const sheet = workbook.addWorksheet('Rekap Menu', { views: [{ showGridLines: false }] });
  setWidths(sheet, [30, 16, 14, 20, 18]);
  styleTitle(sheet, 'REKAP MENU TERJUAL & MENU POPULER', 5);

  const headerRow = 3;
  sheet.getRow(headerRow).values = ['Nama Menu', 'Kategori', 'Total Cup', 'Total Pendapatan', 'Kontribusi Omzet'];
  styleHeaderRow(sheet, headerRow, 5);

  report.perMenu.forEach((menuItem, index) => {
    const row = sheet.getRow(headerRow + 1 + index);
    row.values = [menuItem.name, menuItem.category, menuItem.cups, menuItem.revenue, menuItem.revenueShare / 100];
    row.getCell(3).numFmt = '#,##0';
    row.getCell(4).numFmt = CURRENCY;
    row.getCell(5).numFmt = PERCENT;
  });

  applyBorders(sheet, headerRow, headerRow + Math.max(report.perMenu.length, 1), 5);
}

function logSheet(workbook, report) {
  const sheet = workbook.addWorksheet('Log Transaksi', { views: [{ showGridLines: false }] });
  setWidths(sheet, [5, 20, 18, 22, 62, 10, 14, 10, 30]);
  styleTitle(sheet, 'LOG RINCIAN TRANSAKSI', 9);

  const headerRow = 3;
  sheet.getRow(headerRow).values = [
    'No.',
    'No. Invoice',
    'Tanggal & Jam',
    'Barista',
    'Detail Item',
    'Metode',
    'Total',
    'Status',
    'Alasan Void',
  ];
  styleHeaderRow(sheet, headerRow, 9);

  report.orders.forEach((entry, index) => {
    const row = sheet.getRow(headerRow + 1 + index);
    row.values = [
      index + 1,
      entry.invoiceNumber,
      entry.createdAtLabel,
      entry.baristaName,
      entry.items.map((item) => `${item.quantity}× ${item.menuName}`).join('; '),
      METHOD_LABEL[entry.paymentMethod],
      entry.totalAmount,
      entry.status === 'success' ? 'SUKSES' : 'VOID',
      entry.voidReason ?? '',
    ];
    row.getCell(5).alignment = { wrapText: true, vertical: 'top' };
    row.getCell(7).numFmt = CURRENCY;
    row.getCell(8).font = {
      bold: true,
      color: { argb: entry.status === 'success' ? 'FF15803D' : 'FFB91C1C' },
    };
  });

  const lastRow = headerRow + report.orders.length;
  applyBorders(sheet, headerRow, Math.max(lastRow, headerRow + 1), 9);
  sheet.autoFilter = { from: { row: headerRow, column: 1 }, to: { row: headerRow, column: 9 } };
  sheet.views = [{ state: 'frozen', ySplit: headerRow, showGridLines: false }];
}

export async function buildWorkbookBuffer(report) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'All In Kopi';
  workbook.created = new Date();

  summarySheet(workbook, report);
  if (!report.meta.baristaId) baristaSheet(workbook, report);
  menuSheet(workbook, report);
  logSheet(workbook, report);

  return workbook.xlsx.writeBuffer();
}
