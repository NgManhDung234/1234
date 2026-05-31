-- ============================================================
-- src/backend/database/manager_tables.sql
-- Migration cho module Dashboard quản lý (Người 3)
-- Chạy sau khi đã chạy init.sql của Người 1
-- ============================================================

USE student_management;

-- Bảng hồ sơ tuyển sinh (người 3 dùng, người 2 tạo & ghi vào)
-- Thêm các cột cần thiết nếu chưa có từ schema của Người 2
-- (nếu người 2 đã tạo bảng này, chỉ cần ALTER TABLE thêm cột thiếu)

CREATE TABLE IF NOT EXISTS ho_so (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  userId           INT NOT NULL,
  maHoSo           VARCHAR(20)  NOT NULL UNIQUE,
  hoTen            VARCHAR(100) NOT NULL,
  ngaySinh         DATE,
  gioiTinh         VARCHAR(10),
  cccd             VARCHAR(20),
  email            VARCHAR(100),
  sdt              VARCHAR(15),
  diaChi           TEXT,
  nganhDangKy      VARCHAR(100),
  truongTHPT       VARCHAR(200),
  diemThi          DECIMAL(4,2),
  anhCCCD          VARCHAR(500),
  anhHocBa         VARCHAR(500),
  anhThe           VARCHAR(500),
  trangThai        ENUM('dangCho','daDuyet','tuChoi') NOT NULL DEFAULT 'dangCho',
  lyDoTuChoi       TEXT,
  nguoiDuyetId     INT,
  createdAt        DATETIME DEFAULT NOW(),
  updatedAt        DATETIME DEFAULT NOW() ON UPDATE NOW(),
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (nguoiDuyetId) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Index tìm kiếm nhanh
CREATE INDEX idx_hoso_trangthai ON ho_so(trangThai);
CREATE INDEX idx_hoso_nganh ON ho_so(nganhDangKy);
CREATE INDEX idx_hoso_created ON ho_so(createdAt);
CREATE INDEX idx_hoso_userid ON ho_so(userId);
CREATE FULLTEXT INDEX ft_hoso_search ON ho_so(hoTen, cccd, maHoSo);

-- Bảng lịch sử gửi thông báo
CREATE TABLE IF NOT EXISTS lich_su_thong_bao (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  loai         VARCHAR(20)  NOT NULL,
  tieuDe       VARCHAR(200) NOT NULL,
  noiDung      TEXT         NOT NULL,
  nguoiGuiId   INT,
  nguoiGui     VARCHAR(100),
  soNguoiNhan  INT          DEFAULT 0,
  createdAt    DATETIME     DEFAULT NOW(),
  FOREIGN KEY (nguoiGuiId) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- Dữ liệu mẫu để test Dashboard (tuỳ chọn)
-- ============================================================

-- Thêm hồ sơ mẫu liên kết với student01 (id từ init.sql)
INSERT IGNORE INTO ho_so (userId, maHoSo, hoTen, ngaySinh, gioiTinh, cccd, nganhDangKy, truongTHPT, diemThi, trangThai, createdAt)
SELECT u.id, CONCAT('HS', LPAD(1, 6, '0')), 'Nguyễn Văn An', '2006-01-15', 'Nam', '001234567890', 'CNTT', 'THPT Nguyễn Huệ', 24.5, 'dangCho', '2025-03-01'
FROM users u WHERE u.username = 'student01' LIMIT 1;

INSERT IGNORE INTO ho_so (userId, maHoSo, hoTen, ngaySinh, gioiTinh, cccd, nganhDangKy, truongTHPT, diemThi, trangThai, createdAt)
SELECT u.id, CONCAT('HS', LPAD(2, 6, '0')), 'Trần Thị Bình', '2006-05-20', 'Nữ', '001234567891', 'DTVT', 'THPT Chu Văn An', 22.0, 'daDuyet', '2025-03-02'
FROM users u WHERE u.username = 'student01' LIMIT 1;

INSERT IGNORE INTO ho_so (userId, maHoSo, hoTen, ngaySinh, gioiTinh, cccd, nganhDangKy, truongTHPT, diemThi, trangThai, lyDoTuChoi, createdAt)
SELECT u.id, CONCAT('HS', LPAD(3, 6, '0')), 'Lê Quang Cường', '2006-08-10', 'Nam', '001234567892', 'ATTT', 'THPT Lê Hồng Phong', 18.5, 'tuChoi', 'Điểm thi không đạt ngưỡng tối thiểu', '2025-03-03'
FROM users u WHERE u.username = 'student01' LIMIT 1;
