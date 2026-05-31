
import { Router } from 'express';
import { verifyToken, requireRole } from '../routes/auth.middleware';
import * as ManagerService from '../services/manager.service';
import * as ExportService from '../services/export.service';
import * as NotificationService from '../services/notification.service';

const router = Router();

// Áp dụng xác thực & phân quyền cho toàn bộ routes
router.use(verifyToken);
router.use(requireRole('manager'));

// ============================================================
//  HỒ SƠ
// ============================================================

/**
 * GET /api/manager/ho-so
 * Lấy danh sách hồ sơ có phân trang, tìm kiếm, lọc
 * Query: page, pageSize, keyword, trangThai, nganh, sortBy, order
 */
router.get('/ho-so', async (req, res) => {
  try {
    const { page = 1, pageSize = 10, keyword = '', trangThai = '', nganh = '', sortBy = 'createdAt', order = 'desc' } = req.query;
    const result = await ManagerService.getDanhSachHoSo({
      page: Number(page),
      pageSize: Number(pageSize),
      keyword: String(keyword),
      trangThai: String(trangThai),
      nganh: String(nganh),
      sortBy: String(sortBy),
      order: String(order) as 'asc' | 'desc',
    });
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * GET /api/manager/ho-so/:id
 * Lấy chi tiết 1 hồ sơ
 */
router.get('/ho-so/:id', async (req, res) => {
  try {
    const hoSo = await ManagerService.getChiTietHoSo(Number(req.params.id));
    if (!hoSo) return res.status(404).json({ success: false, message: 'Không tìm thấy hồ sơ' });
    res.json({ success: true, data: hoSo });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * PUT /api/manager/ho-so/:id/duyet
 * Duyệt hồ sơ
 */
router.put('/ho-so/:id/duyet', async (req, res) => {
  try {
    await ManagerService.duyetHoSo(Number(req.params.id), (req as any).user.id);
    res.json({ success: true, message: 'Duyệt hồ sơ thành công' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * PUT /api/manager/ho-so/:id/tu-choi
 * Từ chối hồ sơ
 * Body: { lyDo: string }
 */
router.put('/ho-so/:id/tu-choi', async (req, res) => {
  try {
    const { lyDo } = req.body;
    if (!lyDo || !lyDo.trim()) {
      return res.status(400).json({ success: false, message: 'Lý do từ chối không được để trống' });
    }
    await ManagerService.tuChoiHoSo(Number(req.params.id), lyDo.trim(), (req as any).user.id);
    res.json({ success: true, message: 'Từ chối hồ sơ thành công' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ============================================================
//  THỐNG KÊ
// ============================================================

/**
 * GET /api/manager/thong-ke/tong-quan
 * Thống kê nhanh cho trang Overview
 */
router.get('/thong-ke/tong-quan', async (req, res) => {
  try {
    const data = await ManagerService.getThongKeTongQuan();
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * GET /api/manager/thong-ke
 * Thống kê chi tiết theo năm
 * Query: namHoc (default: năm hiện tại)
 */
router.get('/thong-ke', async (req, res) => {
  try {
    const namHoc = req.query.namHoc ? Number(req.query.namHoc) : new Date().getFullYear();
    const data = await ManagerService.getThongKeChiTiet(namHoc);
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ============================================================
//  XUẤT FILE
// ============================================================

/**
 * GET /api/manager/xuat/excel
 * Xuất danh sách hồ sơ ra file Excel
 */
router.get('/xuat/excel', async (req, res) => {
  try {
    const { keyword = '', trangThai = '', nganh = '', ids = '' } = req.query;
    const idList = ids ? String(ids).split(',').map(Number).filter(Boolean) : [];
    const buffer = await ExportService.xuatExcel({ keyword: String(keyword), trangThai: String(trangThai), nganh: String(nganh), ids: idList });
    res.setHeader('Content-Disposition', `attachment; filename="danh-sach-ho-so-${Date.now()}.xlsx"`);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * GET /api/manager/xuat/pdf
 * Xuất danh sách hồ sơ ra file PDF
 */
router.get('/xuat/pdf', async (req, res) => {
  try {
    const { keyword = '', trangThai = '', nganh = '', ids = '' } = req.query;
    const idList = ids ? String(ids).split(',').map(Number).filter(Boolean) : [];
    const buffer = await ExportService.xuatPDF({ keyword: String(keyword), trangThai: String(trangThai), nganh: String(nganh), ids: idList });
    res.setHeader('Content-Disposition', `attachment; filename="danh-sach-ho-so-${Date.now()}.pdf"`);
    res.setHeader('Content-Type', 'application/pdf');
    res.send(buffer);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ============================================================
//  THÔNG BÁO
// ============================================================

/**
 * POST /api/manager/thong-bao/gui
 * Gửi thông báo email hàng loạt
 * Body: { loai, tieuDe, noiDung }
 */
router.post('/thong-bao/gui', async (req, res) => {
  try {
    const { loai, tieuDe, noiDung } = req.body;
    if (!tieuDe?.trim() || !noiDung?.trim()) {
      return res.status(400).json({ success: false, message: 'Tiêu đề và nội dung không được để trống' });
    }
    const result = await NotificationService.guiThongBao({
      loai: loai || 'tatCa',
      tieuDe: tieuDe.trim(),
      noiDung: noiDung.trim(),
      nguoiGuiId: (req as any).user.id,
      nguoiGui: (req as any).user.username,
    });
    res.json({ success: true, data: result, message: `Đã gửi thông báo đến ${result.soNguoiNhan} sinh viên` });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * GET /api/manager/thong-bao/lich-su
 * Lấy lịch sử gửi thông báo
 */
router.get('/thong-bao/lich-su', async (req, res) => {
  try {
    const data = await NotificationService.getLichSuThongBao();
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
