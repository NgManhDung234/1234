import React, { useState, useEffect, useCallback } from 'react';
import {
  Card,
  Table,
  Tag,
  Button,
  Input,
  Select,
  Space,
  Modal,
  Descriptions,
  Image,
  Typography,
  Popconfirm,
  message,
  Tooltip,
  Row,
  Col,
  Form,
} from 'antd';
import {
  SearchOutlined,
  EyeOutlined,
  CheckOutlined,
  CloseOutlined,
  DownloadOutlined,
  FilterOutlined,
  ReloadOutlined,
  FilePdfOutlined,
  FileExcelOutlined,
} from '@ant-design/icons';
import {
  getDanhSachHoSo,
  duyetHoSo,
  tuChoiHoSo,
  xuatExcel,
  xuatPDF,
} from '../services/manager';
import styles from './HoSoList.less';

const { Search } = Input;
const { Option } = Select;
const { Title, Text } = Typography;
const { TextArea } = Input;

const STATUS_MAP = {
  daDuyet: { color: 'success', text: 'Đã duyệt' },
  tuChoi: { color: 'error', text: 'Từ chối' },
  dangCho: { color: 'processing', text: 'Chờ duyệt' },
};

const HoSoList = () => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10 });
  const [filters, setFilters] = useState({ keyword: '', trangThai: '', nganh: '' });
  const [selectedHoSo, setSelectedHoSo] = useState(null);
  const [detailVisible, setDetailVisible] = useState(false);
  const [tuChoiVisible, setTuChoiVisible] = useState(false);
  const [tuChoiId, setTuChoiId] = useState(null);
  const [lyDoTuChoi, setLyDoTuChoi] = useState('');
  const [exporting, setExporting] = useState(false);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);

  useEffect(() => {
    fetchData();
  }, [pagination.current, pagination.pageSize, filters]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getDanhSachHoSo({
        page: pagination.current,
        pageSize: pagination.pageSize,
        keyword: filters.keyword,
        trangThai: filters.trangThai,
        nganh: filters.nganh,
      });
      if (res?.success) {
        setData(res.data?.hoSoList || []);
        setTotal(res.data?.total || 0);
      }
    } catch {
      message.error('Không thể tải danh sách hồ sơ');
    } finally {
      setLoading(false);
    }
  }, [pagination.current, pagination.pageSize, filters]);

  const handleDuyet = async (id) => {
    try {
      const res = await duyetHoSo(id);
      if (res?.success) {
        message.success('Duyệt hồ sơ thành công');
        fetchData();
      }
    } catch {
      message.error('Duyệt hồ sơ thất bại');
    }
  };

  const handleTuChoi = async () => {
    if (!lyDoTuChoi.trim()) {
      message.warning('Vui lòng nhập lý do từ chối');
      return;
    }
    try {
      const res = await tuChoiHoSo(tuChoiId, lyDoTuChoi);
      if (res?.success) {
        message.success('Đã từ chối hồ sơ');
        setTuChoiVisible(false);
        setLyDoTuChoi('');
        setTuChoiId(null);
        fetchData();
      }
    } catch {
      message.error('Từ chối hồ sơ thất bại');
    }
  };

  const handleXuatExcel = async () => {
    setExporting(true);
    try {
      await xuatExcel({ ...filters, ids: selectedRowKeys });
      message.success('Xuất Excel thành công');
    } catch {
      message.error('Xuất Excel thất bại');
    } finally {
      setExporting(false);
    }
  };

  const handleXuatPDF = async () => {
    setExporting(true);
    try {
      await xuatPDF({ ...filters, ids: selectedRowKeys });
      message.success('Xuất PDF thành công');
    } catch {
      message.error('Xuất PDF thất bại');
    } finally {
      setExporting(false);
    }
  };

  const openDetail = (record) => {
    setSelectedHoSo(record);
    setDetailVisible(true);
  };

  const columns = [
    {
      title: 'Mã hồ sơ',
      dataIndex: 'maHoSo',
      key: 'maHoSo',
      width: 130,
      render: (text) => (
        <Text copyable={{ text }} style={{ fontFamily: 'monospace', fontSize: 12 }}>
          {text}
        </Text>
      ),
    },
    {
      title: 'Họ và tên',
      dataIndex: 'hoTen',
      key: 'hoTen',
      sorter: true,
    },
    {
      title: 'Ngày sinh',
      dataIndex: 'ngaySinh',
      key: 'ngaySinh',
      width: 110,
    },
    {
      title: 'Số CCCD',
      dataIndex: 'cccd',
      key: 'cccd',
      width: 130,
    },
    {
      title: 'Ngành đăng ký',
      dataIndex: 'nganhDangKy',
      key: 'nganhDangKy',
    },
    {
      title: 'Ngày nộp',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 110,
      sorter: true,
      render: (v) => v ? new Date(v).toLocaleDateString('vi-VN') : '—',
    },
    {
      title: 'Trạng thái',
      dataIndex: 'trangThai',
      key: 'trangThai',
      width: 120,
      filters: [
        { text: 'Chờ duyệt', value: 'dangCho' },
        { text: 'Đã duyệt', value: 'daDuyet' },
        { text: 'Từ chối', value: 'tuChoi' },
      ],
      render: (status) => {
        const cfg = STATUS_MAP[status] || { color: 'default', text: status };
        return <Tag color={cfg.color}>{cfg.text}</Tag>;
      },
    },
    {
      title: 'Hành động',
      key: 'action',
      width: 160,
      fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Tooltip title="Xem chi tiết">
            <Button
              type="text"
              icon={<EyeOutlined />}
              size="small"
              onClick={() => openDetail(record)}
            />
          </Tooltip>
          {record.trangThai === 'dangCho' && (
            <>
              <Tooltip title="Duyệt hồ sơ">
                <Popconfirm
                  title="Xác nhận duyệt hồ sơ này?"
                  onConfirm={() => handleDuyet(record.id)}
                  okText="Duyệt"
                  cancelText="Hủy"
                >
                  <Button
                    type="text"
                    icon={<CheckOutlined />}
                    size="small"
                    style={{ color: '#52c41a' }}
                  />
                </Popconfirm>
              </Tooltip>
              <Tooltip title="Từ chối">
                <Button
                  type="text"
                  icon={<CloseOutlined />}
                  size="small"
                  danger
                  onClick={() => {
                    setTuChoiId(record.id);
                    setTuChoiVisible(true);
                  }}
                />
              </Tooltip>
            </>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className={styles.hoSoList}>
      <div className={styles.pageHeader}>
        <Title level={4} style={{ margin: 0 }}>Quản lý hồ sơ tuyển sinh</Title>
        <Text type="secondary">Xem, duyệt và từ chối hồ sơ sinh viên</Text>
      </div>

      <Card>
        {/* Toolbar tìm kiếm / lọc */}
        <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
          <Col flex="auto">
            <Search
              placeholder="Tìm theo tên, mã hồ sơ, CCCD..."
              allowClear
              onSearch={(v) => {
                setFilters((f) => ({ ...f, keyword: v }));
                setPagination((p) => ({ ...p, current: 1 }));
              }}
              style={{ maxWidth: 320 }}
            />
          </Col>
          <Col>
            <Select
              placeholder="Trạng thái"
              allowClear
              style={{ width: 140 }}
              onChange={(v) => {
                setFilters((f) => ({ ...f, trangThai: v || '' }));
                setPagination((p) => ({ ...p, current: 1 }));
              }}
            >
              <Option value="dangCho">Chờ duyệt</Option>
              <Option value="daDuyet">Đã duyệt</Option>
              <Option value="tuChoi">Từ chối</Option>
            </Select>
          </Col>
          <Col>
            <Select
              placeholder="Ngành học"
              allowClear
              style={{ width: 180 }}
              onChange={(v) => {
                setFilters((f) => ({ ...f, nganh: v || '' }));
                setPagination((p) => ({ ...p, current: 1 }));
              }}
            >
              <Option value="CNTT">Công nghệ thông tin</Option>
              <Option value="DTVT">Điện tử viễn thông</Option>
              <Option value="KTPM">Kỹ thuật phần mềm</Option>
              <Option value="ATTT">An toàn thông tin</Option>
              <Option value="KHMT">Khoa học máy tính</Option>
            </Select>
          </Col>
          <Col>
            <Button icon={<ReloadOutlined />} onClick={fetchData}>Làm mới</Button>
          </Col>
          <Col>
            <Button
              icon={<FileExcelOutlined />}
              onClick={handleXuatExcel}
              loading={exporting}
              style={{ color: '#217346', borderColor: '#217346' }}
            >
              Excel
            </Button>
          </Col>
          <Col>
            <Button
              icon={<FilePdfOutlined />}
              onClick={handleXuatPDF}
              loading={exporting}
              danger
            >
              PDF
            </Button>
          </Col>
        </Row>

        {selectedRowKeys.length > 0 && (
          <div className={styles.selectionBar}>
            <Text>Đã chọn {selectedRowKeys.length} hồ sơ</Text>
            <Button size="small" onClick={() => setSelectedRowKeys([])}>Bỏ chọn</Button>
          </div>
        )}

        <Table
          columns={columns}
          dataSource={data}
          rowKey="id"
          loading={loading}
          scroll={{ x: 900 }}
          rowSelection={{
            selectedRowKeys,
            onChange: setSelectedRowKeys,
          }}
          pagination={{
            current: pagination.current,
            pageSize: pagination.pageSize,
            total,
            showSizeChanger: true,
            showTotal: (tot) => `Tổng ${tot} hồ sơ`,
            onChange: (page, pageSize) => setPagination({ current: page, pageSize }),
          }}
          onChange={(_, __, sorter) => {
            // handle server-side sort if needed
          }}
        />
      </Card>

      {/* Modal xem chi tiết hồ sơ */}
      <Modal
        title={`Chi tiết hồ sơ — ${selectedHoSo?.maHoSo || ''}`}
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={
          selectedHoSo?.trangThai === 'dangCho'
            ? [
                <Button key="cancel" onClick={() => setDetailVisible(false)}>Đóng</Button>,
                <Button
                  key="reject"
                  danger
                  onClick={() => {
                    setTuChoiId(selectedHoSo.id);
                    setTuChoiVisible(true);
                    setDetailVisible(false);
                  }}
                >
                  Từ chối
                </Button>,
                <Popconfirm
                  key="approve"
                  title="Xác nhận duyệt hồ sơ này?"
                  onConfirm={() => {
                    handleDuyet(selectedHoSo.id);
                    setDetailVisible(false);
                  }}
                >
                  <Button type="primary">Duyệt hồ sơ</Button>
                </Popconfirm>,
              ]
            : [<Button key="close" onClick={() => setDetailVisible(false)}>Đóng</Button>]
        }
        width={720}
      >
        {selectedHoSo && (
          <>
            <Descriptions column={2} bordered size="small">
              <Descriptions.Item label="Mã hồ sơ" span={2}>
                <Text copyable>{selectedHoSo.maHoSo}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="Họ và tên">{selectedHoSo.hoTen}</Descriptions.Item>
              <Descriptions.Item label="Ngày sinh">{selectedHoSo.ngaySinh}</Descriptions.Item>
              <Descriptions.Item label="Số CCCD">{selectedHoSo.cccd}</Descriptions.Item>
              <Descriptions.Item label="Giới tính">{selectedHoSo.gioiTinh}</Descriptions.Item>
              <Descriptions.Item label="Email">{selectedHoSo.email}</Descriptions.Item>
              <Descriptions.Item label="Số điện thoại">{selectedHoSo.sdt}</Descriptions.Item>
              <Descriptions.Item label="Địa chỉ" span={2}>{selectedHoSo.diaChi}</Descriptions.Item>
              <Descriptions.Item label="Ngành đăng ký" span={2}>{selectedHoSo.nganhDangKy}</Descriptions.Item>
              <Descriptions.Item label="Trường THPT" span={2}>{selectedHoSo.truongTHPT}</Descriptions.Item>
              <Descriptions.Item label="Điểm thi">{selectedHoSo.diemThi}</Descriptions.Item>
              <Descriptions.Item label="Trạng thái">
                {(() => {
                  const cfg = STATUS_MAP[selectedHoSo.trangThai] || {};
                  return <Tag color={cfg.color}>{cfg.text}</Tag>;
                })()}
              </Descriptions.Item>
              {selectedHoSo.lyDoTuChoi && (
                <Descriptions.Item label="Lý do từ chối" span={2}>
                  <Text type="danger">{selectedHoSo.lyDoTuChoi}</Text>
                </Descriptions.Item>
              )}
            </Descriptions>

            {(selectedHoSo.anhCCCD || selectedHoSo.anhHocBa || selectedHoSo.anhThe) && (
              <div style={{ marginTop: 16 }}>
                <Text strong>Hồ sơ đính kèm:</Text>
                <div style={{ display: 'flex', gap: 12, marginTop: 8, flexWrap: 'wrap' }}>
                  {selectedHoSo.anhCCCD && (
                    <div>
                      <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>CCCD</Text>
                      <Image width={120} src={selectedHoSo.anhCCCD} />
                    </div>
                  )}
                  {selectedHoSo.anhHocBa && (
                    <div>
                      <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>Học bạ</Text>
                      <Image width={120} src={selectedHoSo.anhHocBa} />
                    </div>
                  )}
                  {selectedHoSo.anhThe && (
                    <div>
                      <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>Ảnh thẻ</Text>
                      <Image width={80} src={selectedHoSo.anhThe} />
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </Modal>

      {/* Modal từ chối hồ sơ */}
      <Modal
        title="Từ chối hồ sơ"
        open={tuChoiVisible}
        onOk={handleTuChoi}
        onCancel={() => {
          setTuChoiVisible(false);
          setLyDoTuChoi('');
          setTuChoiId(null);
        }}
        okText="Xác nhận từ chối"
        cancelText="Hủy"
        okButtonProps={{ danger: true }}
      >
        <Text>Nhập lý do từ chối (sẽ được gửi đến sinh viên):</Text>
        <TextArea
          rows={4}
          value={lyDoTuChoi}
          onChange={(e) => setLyDoTuChoi(e.target.value)}
          placeholder="Ví dụ: Hồ sơ thiếu học bạ, điểm không đạt yêu cầu..."
          style={{ marginTop: 8 }}
          maxLength={500}
          showCount
        />
      </Modal>
    </div>
  );
};

export default HoSoList;
