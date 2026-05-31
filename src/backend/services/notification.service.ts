/**
 * src/backend/services/notification.service.ts
 * Gửi thông báo email hàng loạt cho sinh viên (Người 3)
 * Dùng lại nodemailer transporter đã cấu hình bởi Người 1 (auth.service.ts)
 */

import nodemailer from 'nodemailer';
import pool from '../config/database';

// ============================================================
//  Transporter (dùng lại cấu hình Gmail từ .env giống auth module)
// ============================================================

const createTransporter = () =>
  nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.GMAIL_EMAIL,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  });

// ============================================================
//  INTERFACES
// ============================================================

interface GuiThongBaoOptions {
  loai: 'tatCa' | 'dangCho' | 'daDuyet' | 'tuChoi';
  tieuDe: string;
  noiDung: string;
  nguoiGuiId: number;
  nguoiGui: string;
}

// ============================================================
//  LẤY EMAIL THEO LOẠI ĐỐI TƯỢNG
// ============================================================

const getEmailsByLoai = async (loai: string): Promise<{ email: string; hoTen: string }[]> => {
  let query = '';
  const params: any[] = [];

  if (loai === 'tatCa') {
    query = `SELECT DISTINCT u.email, h.hoTen
             FROM users u
             INNER JOIN ho_so h ON h.userId = u.id
             WHERE u.role = 'student' AND u.email IS NOT NULL AND u.email != ''`;
  } else {
    query = `SELECT u.email, h.hoTen
             FROM users u
             INNER JOIN ho_so h ON h.userId = u.id
             WHERE u.role = 'student' AND h.trangThai = ? AND u.email IS NOT NULL AND u.email != ''`;
    params.push(loai);
  }

  const [rows]: any = await pool.query(query, params);
  return rows;
};

// ============================================================
//  GỬI THÔNG BÁO
// ============================================================

export const guiThongBao = async (opts: GuiThongBaoOptions) => {
  const { loai, tieuDe, noiDung, nguoiGuiId, nguoiGui } = opts;

  const danhSach = await getEmailsByLoai(loai);

  if (danhSach.length === 0) {
    // Vẫn lưu lịch sử nhưng báo 0 người
    await luuLichSu({ loai, tieuDe, noiDung, nguoiGuiId, nguoiGui, soNguoiNhan: 0 });
    return { soNguoiNhan: 0 };
  }

  const transporter = createTransporter();
  const APP_NAME = process.env.APP_CONFIG_TEN_TRUONG || 'RIPT Tuyển Sinh';
  const FROM_EMAIL = process.env.GMAIL_EMAIL;

  // Gửi theo batch nhỏ để không bị rate limit Gmail
  const BATCH_SIZE = 10;
  let sent = 0;

  for (let i = 0; i < danhSach.length; i += BATCH_SIZE) {
    const batch = danhSach.slice(i, i + BATCH_SIZE);
    await Promise.allSettled(
      batch.map(({ email, hoTen }) =>
        transporter.sendMail({
          from: `"${APP_NAME}" <${FROM_EMAIL}>`,
          to: email,
          subject: tieuDe,
          html: buildEmailHtml(hoTen, tieuDe, noiDung, APP_NAME),
        }),
      ),
    );
    sent += batch.length;
  }

  // Lưu lịch sử
  await luuLichSu({ loai, tieuDe, noiDung, nguoiGuiId, nguoiGui, soNguoiNhan: sent });

  return { soNguoiNhan: sent };
};

// ============================================================
//  LỊCH SỬ GỬI
// ============================================================

const luuLichSu = async (data: {
  loai: string;
  tieuDe: string;
  noiDung: string;
  nguoiGuiId: number;
  nguoiGui: string;
  soNguoiNhan: number;
}) => {
  await pool.query(
    `INSERT INTO lich_su_thong_bao (loai, tieuDe, noiDung, nguoiGuiId, nguoiGui, soNguoiNhan, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, NOW())`,
    [data.loai, data.tieuDe, data.noiDung, data.nguoiGuiId, data.nguoiGui, data.soNguoiNhan],
  );
};

export const getLichSuThongBao = async () => {
  const [rows]: any = await pool.query(
    `SELECT * FROM lich_su_thong_bao ORDER BY createdAt DESC LIMIT 50`,
  );
  return rows;
};

// ============================================================
//  HTML TEMPLATE EMAIL
// ============================================================

const buildEmailHtml = (hoTen: string, tieuDe: string, noiDung: string, appName: string) => `
<!DOCTYPE html>
<html lang="vi">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="font-family:Arial,sans-serif;background:#f5f5f5;margin:0;padding:20px;">
  <div style="max-width:600px;margin:0 auto;background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.1);">
    <div style="background:#CC0D00;padding:24px 32px;">
      <h2 style="color:#fff;margin:0;font-size:20px;">${appName}</h2>
      <p style="color:rgba(255,255,255,0.85);margin:4px 0 0;font-size:13px;">Hệ thống tuyển sinh trực tuyến</p>
    </div>
    <div style="padding:32px;">
      <p style="color:#666;margin-bottom:8px;">Xin chào <strong>${hoTen}</strong>,</p>
      <h3 style="color:#333;margin:0 0 16px;">${tieuDe}</h3>
      <div style="color:#444;line-height:1.7;white-space:pre-wrap;">${noiDung}</div>
      <hr style="border:none;border-top:1px solid #eee;margin:24px 0;" />
      <p style="color:#999;font-size:12px;margin:0;">
        Email này được gửi tự động từ hệ thống tuyển sinh ${appName}.<br/>
        Vui lòng không phản hồi trực tiếp email này.
      </p>
    </div>
  </div>
</body>
</html>
`;
