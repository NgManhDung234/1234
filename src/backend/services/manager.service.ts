/**
 * src/backend/services/manager.service.ts
 * Business logic + SQL queries cho Dashboard quản lý (Người 3)
 * Sử dụng mysql2 pool đã được khởi tạo bởi Người 1 (config/database.ts)
 */

import pool from '../config/database';

// ============================================================
//  INTERFACES
// ============================================================

interface DanhSachOptions {
  page: number;
  pageSize: number;
  keyword: string;
  trangThai: string;
  nganh: string;
  sortBy: string;
  order: 'asc' | 'desc';
}

// ============================================================
//  HỒ SƠ
// ============================================================

export const getDanhSachHoSo = async (opts: DanhSachOptions) => {
  const { page, pageSize, keyword, trangThai, nganh, sortBy, order } = opts;
  const offset = (page - 1) * pageSize;

  // Whitelist sortBy để tránh SQL injection
  const allowedSort = ['createdAt', 'hoTen', 'ngaySinh', 'maHoSo'];
  const safeSort = allowedSort.includes(sortBy) ? sortBy : 'createdAt';
  const safeOrder = order === 'asc' ? 'ASC' : 'DESC';

  const conditions: string[] = [];
  const params: any[] = [];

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

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const [rows]: any = await pool.query(
    `SELECT h.id, h.maHoSo, h.hoTen, h.ngaySinh, h.cccd, h.nganhDangKy,
            h.trangThai, h.lyDoTuChoi, h.createdAt, u.email
     FROM ho_so h
     LEFT JOIN users u ON h.userId = u.id
     ${whereClause}
     ORDER BY h.${safeSort} ${safeOrder}
     LIMIT ? OFFSET ?`,
    [...params, pageSize, offset],
  );

  const [[countRow]]: any = await pool.query(
    `SELECT COUNT(*) AS total FROM ho_so h ${whereClause}`,
    params,
  );

  return { hoSoList: rows, total: countRow.total };
};

export const getChiTietHoSo = async (id: number) => {
  const [[row]]: any = await pool.query(
    `SELECT h.*, u.email, u.username
     FROM ho_so h
     LEFT JOIN users u ON h.userId = u.id
     WHERE h.id = ?`,
    [id],
  );
  return row || null;
};

export const duyetHoSo = async (id: number, managerId: number) => {
  const [result]: any = await pool.query(
    `UPDATE ho_so SET trangThai = 'daDuyet', nguoiDuyetId = ?, updatedAt = NOW()
     WHERE id = ? AND trangThai = 'dangCho'`,
    [managerId, id],
  );
  if (result.affectedRows === 0) {
    throw new Error('Hồ sơ không tồn tại hoặc đã được xử lý');
  }
};

export const tuChoiHoSo = async (id: number, lyDo: string, managerId: number) => {
  const [result]: any = await pool.query(
    `UPDATE ho_so SET trangThai = 'tuChoi', lyDoTuChoi = ?, nguoiDuyetId = ?, updatedAt = NOW()
     WHERE id = ? AND trangThai = 'dangCho'`,
    [lyDo, managerId, id],
  );
  if (result.affectedRows === 0) {
    throw new Error('Hồ sơ không tồn tại hoặc đã được xử lý');
  }
};

// ============================================================
//  THỐNG KÊ
// ============================================================

export const getThongKeTongQuan = async () => {
  const [[row]]: any = await pool.query(
    `SELECT
       COUNT(*) AS tongHoSo,
       SUM(trangThai = 'daDuyet') AS daDuyet,
       SUM(trangThai = 'tuChoi') AS tuChoi,
       SUM(trangThai = 'dangCho') AS dangCho
     FROM ho_so`,
  );
  return {
    tongHoSo: Number(row.tongHoSo),
    daDuyet: Number(row.daDuyet),
    tuChoi: Number(row.tuChoi),
    dangCho: Number(row.dangCho),
  };
};

export const getThongKeChiTiet = async (namHoc: number) => {
  // Tổng quan
  const [[tong]]: any = await pool.query(
    `SELECT
       COUNT(*) AS tongHoSo,
       SUM(trangThai = 'daDuyet') AS daDuyet,
       SUM(trangThai = 'tuChoi') AS tuChoi,
       SUM(trangThai = 'dangCho') AS dangCho
     FROM ho_so
     WHERE YEAR(createdAt) = ?`,
    [namHoc],
  );

  // Theo ngành
  const [theoNganh]: any = await pool.query(
    `SELECT nganhDangKy AS nganh, COUNT(*) AS soLuong
     FROM ho_so
     WHERE YEAR(createdAt) = ?
     GROUP BY nganhDangKy
     ORDER BY soLuong DESC`,
    [namHoc],
  );

  // Theo tháng
  const [theoThangRaw]: any = await pool.query(
    `SELECT
       MONTH(createdAt) AS thang,
       COUNT(*) AS nopMoi,
       SUM(trangThai = 'daDuyet') AS daDuyet,
       SUM(trangThai = 'tuChoi') AS tuChoi
     FROM ho_so
     WHERE YEAR(createdAt) = ?
     GROUP BY MONTH(createdAt)`,
    [namHoc],
  );

  // Chuyển theoThang thành object { month: { nopMoi, daDuyet, tuChoi } }
  const theoThang: Record<number, any> = {};
  for (const row of theoThangRaw) {
    theoThang[row.thang] = {
      nopMoi: Number(row.nopMoi),
      daDuyet: Number(row.daDuyet),
      tuChoi: Number(row.tuChoi),
    };
  }

  return {
    tongHoSo: Number(tong.tongHoSo),
    daDuyet: Number(tong.daDuyet),
    tuChoi: Number(tong.tuChoi),
    dangCho: Number(tong.dangCho),
    theoNganh: theoNganh.map((n: any) => ({
      nganh: n.nganh,
      soLuong: Number(n.soLuong),
    })),
    theoThang,
  };
};
