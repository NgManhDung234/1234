import React, { useState, useEffect } from 'react';
import {
  Row,
  Col,
  Card,
  Statistic,
  Typography,
  Table,
  Tag,
  Button,
  Spin,
  message,
} from 'antd';
import {
  FileTextOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,
  ArrowUpOutlined,
  EyeOutlined,
} from '@ant-design/icons';
import { getThongKeTongQuan, getDanhSachHoSo } from '../services/manager';
import styles from './DashboardOverview.less';

const { Title, Text } = Typography;

const DashboardOverview = ({ onNavigate }) => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    tongHoSo: 0,
    daDuyet: 0,
    tuChoi: 0,
    dangCho: 0,
  });
  const [recentHoSo, setRecentHoSo] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, hoSoRes] = await Promise.all([
        getThongKeTongQuan(),
        getDanhSachHoSo({ page: 1, pageSize: 5, sortBy: 'createdAt', order: 'desc' }),
      ]);
      if (statsRes?.success) setStats(statsRes.data);
      if (hoSoRes?.success) setRecentHoSo(hoSoRes.data?.hoSoList || []);
    } catch {
      message.error('Không thể tải dữ liệu tổng quan');
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: 'Tổng hồ sơ',
      value: stats.tongHoSo,
      icon: <FileTextOutlined />,
      color: '#1890ff',
      bg: '#e6f7ff',
      key: 'ho-so',
    },
    {
      title: 'Đã duyệt',
      value: stats.daDuyet,
      icon: <CheckCircleOutlined />,
      color: '#52c41a',
      bg: '#f6ffed',
      key: 'ho-so',
    },
    {
      title: 'Từ chối',
      value: stats.tuChoi,
      icon: <CloseCircleOutlined />,
      color: '#ff4d4f',
      bg: '#fff1f0',
      key: 'ho-so',
    },
    {
      title: 'Chờ duyệt',
      value: stats.dangCho,
      icon: <ClockCircleOutlined />,
      color: '#faad14',
      bg: '#fffbe6',
      key: 'ho-so',
    },
  ];

  const recentColumns = [
    {
      title: 'Mã hồ sơ',
      dataIndex: 'maHoSo',
      key: 'maHoSo',
      render: (text) => <Text copyable style={{ fontFamily: 'monospace' }}>{text}</Text>,
    },
    {
      title: 'Họ và tên',
      dataIndex: 'hoTen',
      key: 'hoTen',
    },
    {
      title: 'Ngành đăng ký',
      dataIndex: 'nganhDangKy',
      key: 'nganhDangKy',
    },
    {
      title: 'Trạng thái',
      dataIndex: 'trangThai',
      key: 'trangThai',
      render: (status) => {
        const map = {
          daDuyet: { color: 'success', text: 'Đã duyệt' },
          tuChoi: { color: 'error', text: 'Từ chối' },
          dangCho: { color: 'processing', text: 'Chờ duyệt' },
        };
        const cfg = map[status] || { color: 'default', text: status };
        return <Tag color={cfg.color}>{cfg.text}</Tag>;
      },
    },
    {
      title: '',
      key: 'action',
      render: (_, record) => (
        <Button
          type="link"
          icon={<EyeOutlined />}
          size="small"
          onClick={() => onNavigate('ho-so')}
        >
          Xem
        </Button>
      ),
    },
  ];

  if (loading) {
    return (
      <div className={styles.loadingWrapper}>
        <Spin size="large" tip="Đang tải dữ liệu..." />
      </div>
    );
  }

  const duyet = stats.tongHoSo > 0 ? Math.round((stats.daDuyet / stats.tongHoSo) * 100) : 0;

  return (
    <div className={styles.overview}>
      <div className={styles.pageHeader}>
        <Title level={4} style={{ margin: 0 }}>
          Tổng quan hệ thống tuyển sinh
        </Title>
        <Text type="secondary">Thống kê nhanh tình trạng xét duyệt hồ sơ</Text>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {statCards.map((card) => (
          <Col xs={24} sm={12} lg={6} key={card.title}>
            <Card
              hoverable
              className={styles.statCard}
              onClick={() => onNavigate(card.key)}
              style={{ borderTop: `3px solid ${card.color}` }}
            >
              <div className={styles.statCardInner}>
                <div>
                  <Text type="secondary" style={{ fontSize: 13 }}>{card.title}</Text>
                  <div style={{ fontSize: 32, fontWeight: 700, color: card.color, lineHeight: 1.2 }}>
                    {card.value.toLocaleString()}
                  </div>
                </div>
                <div
                  className={styles.iconWrapper}
                  style={{ background: card.bg, color: card.color }}
                >
                  {card.icon}
                </div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <Card
            title="Hồ sơ mới nhất"
            extra={
              <Button type="link" onClick={() => onNavigate('ho-so')}>
                Xem tất cả →
              </Button>
            }
            className={styles.tableCard}
          >
            <Table
              columns={recentColumns}
              dataSource={recentHoSo}
              rowKey="id"
              pagination={false}
              size="small"
              locale={{ emptyText: 'Chưa có hồ sơ nào' }}
            />
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Card title="Tỷ lệ duyệt hồ sơ" className={styles.rateCard}>
            <div className={styles.rateWrapper}>
              <div className={styles.rateCircle}>
                <div className={styles.rateNumber}>{duyet}%</div>
                <div className={styles.rateLabel}>Đã duyệt</div>
              </div>
              <div className={styles.rateLegend}>
                <div className={styles.legendItem}>
                  <span className={styles.dot} style={{ background: '#52c41a' }} />
                  <Text>Đã duyệt: {stats.daDuyet}</Text>
                </div>
                <div className={styles.legendItem}>
                  <span className={styles.dot} style={{ background: '#ff4d4f' }} />
                  <Text>Từ chối: {stats.tuChoi}</Text>
                </div>
                <div className={styles.legendItem}>
                  <span className={styles.dot} style={{ background: '#faad14' }} />
                  <Text>Chờ duyệt: {stats.dangCho}</Text>
                </div>
              </div>
            </div>

            <Button
              type="primary"
              block
              style={{ marginTop: 16 }}
              onClick={() => onNavigate('thong-ke')}
            >
              Xem thống kê chi tiết
            </Button>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default DashboardOverview;
