/**
 * src/backend/services/export.service.ts
 * Xuất hồ sơ ra Excel (dùng xlsx đã có trong package.json)
 * và PDF (dùng pdfkit — cần cài thêm: yarn add pdfkit @types/pdfkit)
 */

import * as XLSX from 'xlsx';
import { pool } from '../config/database';

interface ExportOptions {
  keyword: string;
  trangThai: string;
  nganh: string;
  ids: number[];
}

// ============================================================
//  Helper: lấy danh sách hồ sơ để xuất
// ============================================================

const fetchForExport = async (opts: ExportOptions) => {
  const { keyword, trangThai, nganh, ids } = opts;
  const conditions: string[] = [];
  const params: any[] = [];

  if (ids.length > 0) {
    conditions.push(`h.id IN (${ids.map(() => '?').join(',')})`);
    params.push(...ids);
  } else {
    if (keyword) {
      conditions.push('(h.hoTen LIKE ? OR h.maHoSo LIKE ? OR h.cccd LIKE ?)');
      const kw = `%${keyword}%`;
      params.push(kw, kw, kw);
    }
    if (trangThai) {
      conditions.push('h.trangThai = ?');
      params.push(trangThai);
    }
    if (nganh) {
      conditions.push('h.nganhDangKy = ?');
      params.push(nganh);
    }
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const [rows]: any = await pool.query(
    `SELECT h.maHoSo, h.hoTen, h.ngaySinh, h.gioiTinh, h.cccd,
            h.nganhDangKy, h.truongTHPT, h.diemThi, h.trangThai,
            h.lyDoTuChoi, h.createdAt, u.email
     FROM ho_so h
     LEFT JOIN users u ON h.userId = u.id
     ${whereClause}
     ORDER BY h.createdAt DESC`,
    params,
  );

  return rows;
};

const statusLabel = (s: string) => ({ daDuyet: 'Đã duyệt', tuChoi: 'Từ chối', dangCho: 'Chờ duyệt' }[s] || s);

// ============================================================
//  EXCEL
// ============================================================

export const xuatExcel = async (opts: ExportOptions): Promise<Buffer> => {
  const rows = await fetchForExport(opts);

  const wsData = [
    ['STT', 'Mã hồ sơ', 'Họ và tên', 'Ngày sinh', 'Giới tính', 'Số CCCD',
     'Email', 'Ngành đăng ký', 'Trường THPT', 'Điểm thi', 'Trạng thái',
     'Lý do từ chối', 'Ngày nộp'],
    ...rows.map((r: any, i: number) => [
      i + 1,
      r.maHoSo,
      r.hoTen,
      r.ngaySinh ? new Date(r.ngaySinh).toLocaleDateString('vi-VN') : '',
      r.gioiTinh,
      r.cccd,
      r.email,
      r.nganhDangKy,
      r.truongTHPT,
      r.diemThi,
      statusLabel(r.trangThai),
      r.lyDoTuChoi || '',
      r.createdAt ? new Date(r.createdAt).toLocaleDateString('vi-VN') : '',
    ]),
  ];

  const ws = XLSX.utils.aoa_to_sheet(wsData);
  ws['!cols'] = [
    { wch: 5 }, { wch: 14 }, { wch: 24 }, { wch: 12 }, { wch: 10 },
    { wch: 14 }, { wch: 28 }, { wch: 22 }, { wch: 24 }, { wch: 10 },
    { wch: 12 }, { wch: 30 }, { wch: 12 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Danh sách hồ sơ');

  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
};

// ============================================================
//  PDF (dùng pdfkit)
// ============================================================

export const xuatPDF = async (opts: ExportOptions): Promise<Buffer> => {
  // Dynamic import để không lỗi khi pdfkit chưa cài
  let PDFDocument: any;
  try {
    PDFDocument = (await import('pdfkit')).default;
  } catch {
    throw new Error('pdfkit chưa được cài đặt. Chạy: yarn add pdfkit @types/pdfkit');
  }

  const rows = await fetchForExport(opts);

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40, size: 'A4', layout: 'landscape' });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Tiêu đề
    doc.fontSize(16).font('Helvetica-Bold')
      .text('DANH SÁCH HỒ SƠ TUYỂN SINH', { align: 'center' });
    doc.fontSize(10).font('Helvetica')
      .text(`Xuất ngày: ${new Date().toLocaleDateString('vi-VN')}`, { align: 'center' });
    doc.moveDown(1);

    // Header bảng
    const headers = ['STT', 'Mã hồ sơ', 'Họ và tên', 'Ngành đăng ký', 'Điểm', 'Trạng thái'];
    const colWidths = [30, 100, 160, 160, 50, 80];
    let x = 40;
    const rowH = 20;
    let y = doc.y;

    doc.rect(x, y, colWidths.reduce((a, b) => a + b, 0), rowH).fillAndStroke('#003087', '#003087');
    doc.fillColor('#ffffff').fontSize(9).font('Helvetica-Bold');
    let cx = x;
    headers.forEach((h, i) => {
      doc.text(h, cx + 4, y + 5, { width: colWidths[i] - 8, lineBreak: false });
      cx += colWidths[i];
    });
    doc.fillColor('#000000');
    y += rowH;

    // Rows
    rows.forEach((r: any, idx: number) => {
      const bgColor = idx % 2 === 0 ? '#ffffff' : '#f5f5f5';
      doc.rect(x, y, colWidths.reduce((a, b) => a + b, 0), rowH).fillAndStroke(bgColor, bgColor);
      doc.fillColor('#000000').fontSize(8).font('Helvetica');
      let cx2 = x;
      [idx + 1, r.maHoSo, r.hoTen, r.nganhDangKy, r.diemThi ?? '', statusLabel(r.trangThai)].forEach((val, i) => {
        doc.text(String(val ?? ''), cx2 + 4, y + 5, { width: colWidths[i] - 8, lineBreak: false });
        cx2 += colWidths[i];
      });
      y += rowH;

      if (y > doc.page.height - 60) {
        doc.addPage();
        y = 40;
      }
    });

    doc.end();
  });
};
