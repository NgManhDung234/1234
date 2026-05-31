import React, { useState, useEffect } from 'react';
import {
  Card,
  Row,
  Col,
  Select,
  Typography,
  Spin,
  Table,
  Progress,
  message,
} from 'antd';
import ReactApexChart from 'react-apexcharts';
import { getThongKe } from '../services/manager';
import styles from './ThongKe.less';

const { Title, Text } = Typography;
const { Option } = Select;

const ThongKe = () => {
  const [loading, setLoading] = useState(true);
  const [namHoc, setNamHoc] = useState(new Date().getFullYear().toString());
  const [thongKe, setThongKe] = useState(null);

  useEffect(() => {
    fetchThongKe();
  }, [namHoc]);

  const fetchThongKe = async () => {
    setLoading(true);
    try {
      const res = await getThongKe({ namHoc });
      if (res?.success) {
        setThongKe(res.data);
      }
    } catch {
      message.error('Không thể tải dữ liệu thống kê');
    } finally {
      setLoading(false);
    }
  };

  // Biểu đồ tròn trạng thái
  const buildPieOptions = () => ({
    chart: { type: 'donut', toolbar: { show: false } },
    labels: ['Đã duyệt', 'Từ chối', 'Chờ duyệt'],
    colors: ['#52c41a', '#ff4d4f', '#faad14'],
    legend: { position: 'bottom' },
    dataLabels: { enabled: true },
    responsive: [{ breakpoint: 480, options: { chart: { width: 200 } } }],
  });

  const buildPieSeries = () => {
    if (!thongKe) return [0, 0, 0];
    return [
      thongKe.daDuyet || 0,
      thongKe.tuChoi || 0,
      thongKe.dangCho || 0,
    ];
  };

  // Biểu đồ cột theo ngành
  const buildBarOptions = () => ({
    chart: { type: 'bar', toolbar: { show: false } },
    plotOptions: {
      bar: { horizontal: false, columnWidth: '55%', borderRadius: 4 },
    },
    dataLabels: { enabled: false },
    colors: ['#CC0D00'],
    xaxis: {
      categories: thongKe?.theoNganh?.map((n) => n.nganh) || [],
    },
    yaxis: { title: { text: 'Số lượng hồ sơ' } },
    tooltip: { y: { formatter: (v) => `${v} hồ sơ` } },
  });

  const buildBarSeries = () => [
    {
      name: 'Hồ sơ',
      data: thongKe?.theoNganh?.map((n) => n.soLuong) || [],
    },
  ];

  // Biểu đồ đường theo tháng
  const buildLineOptions = () => ({
    chart: { type: 'line', toolbar: { show: false }, zoom: { enabled: false } },
    stroke: { curve: 'smooth', width: 2 },
    colors: ['#1890ff', '#52c41a', '#ff4d4f'],
    xaxis: {
      categories: ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'],
    },
    legend: { position: 'top' },
    tooltip: { y: { formatter: (v) => `${v} hồ sơ` } },
  });

  const buildLineSeries = () => {
    const theo = thongKe?.theoThang || {};
    const months = Array.from({ length: 12 }, (_, i) => i + 1);
    return [
      {
        name: 'Nộp mới',
        data: months.map((m) => theo[m]?.nopMoi || 0),
      },
      {
        name: 'Đã duyệt',
        data: months.map((m) => theo[m]?.daDuyet || 0),
      },
      {
        name: 'Từ chối',
        data: months.map((m) => theo[m]?.tuChoi || 0),
      },
    ];
  };

  // Bảng xếp hạng ngành
  const nganhColumns = [
    { title: 'STT', key: 'stt', width: 50, render: (_, __, i) => i + 1 },
    { title: 'Ngành học', dataIndex: 'nganh', key: 'nganh' },
    {
      title: 'Số hồ sơ',
      dataIndex: 'soLuong',
      key: 'soLuong',
      sorter: (a, b) => a.soLuong - b.soLuong,
    },
    {
      title: 'Tỷ lệ',
      key: 'tyLe',
      render: (_, record) => {
        const total = thongKe?.theoNganh?.reduce((s, n) => s + n.soLuong, 0) || 1;
        const pct = Math.round((record.soLuong / total) * 100);
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Progress percent={pct} size="small" style={{ flex: 1, margin: 0 }} strokeColor="#CC0D00" />
            <Text style={{ whiteSpace: 'nowrap' }}>{pct}%</Text>
          </div>
        );
      },
    },
  ];

  if (loading) {
    return (
      <div className={styles.loadingWrapper}>
        <Spin size="large" tip="Đang tải thống kê..." />
      </div>
    );
  }

  return (
    <div className={styles.thongKe}>
      <div className={styles.pageHeader}>
        <Title level={4} style={{ margin: 0 }}>Thống kê tuyển sinh</Title>
        <Select
          value={namHoc}
          onChange={setNamHoc}
          style={{ width: 120, marginLeft: 16 }}
        >
          {[2026, 2025, 2024, 2023].map((y) => (
            <Option key={y} value={String(y)}>Năm {y}</Option>
          ))}
        </Select>
      </div>

      <Row gutter={[16, 16]}>
        {/* Tổng quan nhanh */}
        <Col xs={24} sm={8}>
          <Card className={styles.miniStat}>
            <Text type="secondary">Tổng hồ sơ</Text>
            <div className={styles.miniStatNumber} style={{ color: '#1890ff' }}>
              {(thongKe?.tongHoSo || 0).toLocaleString()}
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card className={styles.miniStat}>
            <Text type="secondary">Tỷ lệ duyệt</Text>
            <div className={styles.miniStatNumber} style={{ color: '#52c41a' }}>
              {thongKe?.tongHoSo
                ? Math.round((thongKe.daDuyet / thongKe.tongHoSo) * 100)
                : 0}%
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card className={styles.miniStat}>
            <Text type="secondary">Chờ xử lý</Text>
            <div className={styles.miniStatNumber} style={{ color: '#faad14' }}>
              {(thongKe?.dangCho || 0).toLocaleString()}
            </div>
          </Card>
        </Col>

        {/* Biểu đồ donut trạng thái */}
        <Col xs={24} md={10}>
          <Card title="Phân bố trạng thái hồ sơ">
            <ReactApexChart
              type="donut"
              options={buildPieOptions()}
              series={buildPieSeries()}
              height={300}
            />
          </Card>
        </Col>

        {/* Biểu đồ cột theo ngành */}
        <Col xs={24} md={14}>
          <Card title="Số hồ sơ theo ngành học">
            <ReactApexChart
              type="bar"
              options={buildBarOptions()}
              series={buildBarSeries()}
              height={300}
            />
          </Card>
        </Col>

        {/* Biểu đồ đường theo tháng */}
        <Col xs={24}>
          <Card title={`Biến động hồ sơ theo tháng — Năm ${namHoc}`}>
            <ReactApexChart
              type="line"
              options={buildLineOptions()}
              series={buildLineSeries()}
              height={280}
            />
          </Card>
        </Col>

        {/* Bảng xếp hạng ngành */}
        <Col xs={24}>
          <Card title="Bảng xếp hạng ngành học theo số lượng hồ sơ">
            <Table
              columns={nganhColumns}
              dataSource={thongKe?.theoNganh || []}
              rowKey="nganh"
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default ThongKe;
