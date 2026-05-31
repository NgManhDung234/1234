/**
 * services/manager.js
 * Toàn bộ API calls cho module Dashboard quản lý (Người 3)
 * Base URL: http://localhost:5000/api
 */

const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const getHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const handleResponse = async (res) => {
  if (res.status === 401) {
    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
    window.location.href = '/user/login';
    return { success: false, message: 'Phiên đăng nhập hết hạn' };
  }
  const data = await res.json();
  return data;
};

/** ================================
 *  HỒ SƠ
 * ================================ */

/**
 * Lấy danh sách hồ sơ có phân trang, tìm kiếm, lọc
 */
export const getDanhSachHoSo = async ({
  page = 1,
  pageSize = 10,
  keyword = '',
  trangThai = '',
  nganh = '',
  sortBy = 'createdAt',
  order = 'desc',
} = {}) => {
  const params = new URLSearchParams({
    page,
    pageSize,
    ...(keyword ? { keyword } : {}),
    ...(trangThai ? { trangThai } : {}),
    ...(nganh ? { nganh } : {}),
    sortBy,
    order,
  });
  const res = await fetch(`${BASE_URL}/manager/ho-so?${params}`, {
    headers: getHeaders(),
  });
  return handleResponse(res);
};

/**
 * Lấy chi tiết 1 hồ sơ theo id
 */
export const getChiTietHoSo = async (id) => {
  const res = await fetch(`${BASE_URL}/manager/ho-so/${id}`, {
    headers: getHeaders(),
  });
  return handleResponse(res);
};

/**
 * Duyệt hồ sơ
 */
export const duyetHoSo = async (id) => {
  const res = await fetch(`${BASE_URL}/manager/ho-so/${id}/duyet`, {
    method: 'PUT',
    headers: getHeaders(),
  });
  return handleResponse(res);
};

/**
 * Từ chối hồ sơ kèm lý do
 */
export const tuChoiHoSo = async (id, lyDo) => {
  const res = await fetch(`${BASE_URL}/manager/ho-so/${id}/tu-choi`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify({ lyDo }),
  });
  return handleResponse(res);
};

/** ================================
 *  THỐNG KÊ
 * ================================ */

/**
 * Thống kê tổng quan (dùng trên Dashboard Overview)
 */
export const getThongKeTongQuan = async () => {
  const res = await fetch(`${BASE_URL}/manager/thong-ke/tong-quan`, {
    headers: getHeaders(),
  });
  return handleResponse(res);
};

/**
 * Thống kê chi tiết theo năm
 */
export const getThongKe = async ({ namHoc } = {}) => {
  const params = new URLSearchParams(namHoc ? { namHoc } : {});
  const res = await fetch(`${BASE_URL}/manager/thong-ke?${params}`, {
    headers: getHeaders(),
  });
  return handleResponse(res);
};

/** ================================
 *  XUẤT FILE
 * ================================ */

/**
 * Xuất danh sách hồ sơ ra Excel (tải file về)
 */
export const xuatExcel = async ({ keyword = '', trangThai = '', nganh = '', ids = [] } = {}) => {
  const params = new URLSearchParams({
    ...(keyword ? { keyword } : {}),
    ...(trangThai ? { trangThai } : {}),
    ...(nganh ? { nganh } : {}),
    ...(ids.length ? { ids: ids.join(',') } : {}),
  });
  const res = await fetch(`${BASE_URL}/manager/xuat/excel?${params}`, {
    headers: { ...getHeaders(), 'Content-Type': 'application/json' },
  });
  if (!res.ok) throw new Error('Xuất Excel thất bại');
  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `danh-sach-ho-so-${Date.now()}.xlsx`;
  a.click();
  window.URL.revokeObjectURL(url);
};

/**
 * Xuất danh sách hồ sơ ra PDF (tải file về)
 */
export const xuatPDF = async ({ keyword = '', trangThai = '', nganh = '', ids = [] } = {}) => {
  const params = new URLSearchParams({
    ...(keyword ? { keyword } : {}),
    ...(trangThai ? { trangThai } : {}),
    ...(nganh ? { nganh } : {}),
    ...(ids.length ? { ids: ids.join(',') } : {}),
  });
  const res = await fetch(`${BASE_URL}/manager/xuat/pdf?${params}`, {
    headers: { ...getHeaders(), 'Content-Type': 'application/json' },
  });
  if (!res.ok) throw new Error('Xuất PDF thất bại');
  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `danh-sach-ho-so-${Date.now()}.pdf`;
  a.click();
  window.URL.revokeObjectURL(url);
};

/** ================================
 *  THÔNG BÁO
 * ================================ */

/**
 * Gửi thông báo email hàng loạt
 */
export const guiThongBao = async ({ loai, tieuDe, noiDung }) => {
  const res = await fetch(`${BASE_URL}/manager/thong-bao/gui`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ loai, tieuDe, noiDung }),
  });
  return handleResponse(res);
};

/**
 * Lấy lịch sử gửi thông báo
 */
export const getLichSuThongBao = async () => {
  const res = await fetch(`${BASE_URL}/manager/thong-bao/lich-su`, {
    headers: getHeaders(),
  });
  return handleResponse(res);
};
