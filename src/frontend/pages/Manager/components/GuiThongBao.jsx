import React, { useState, useEffect } from 'react';
import {
  Card,
  Form,
  Input,
  Select,
  Button,
  Table,
  Tag,
  Typography,
  Row,
  Col,
  Divider,
  message,
  Space,
  Tabs,
} from 'antd';
import {
  SendOutlined,
  HistoryOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { guiThongBao, getLichSuThongBao } from '../services/manager';
import styles from './GuiThongBao.less';

const { Title, Text } = Typography;
const { TextArea } = Input;
const { Option } = Select;

const GuiThongBao = () => {
  const [form] = Form.useForm();
  const [sending, setSending] = useState(false);
  const [lichSu, setLichSu] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [activeTab, setActiveTab] = useState('gui');

  useEffect(() => {
    if (activeTab === 'lichsu') {
      fetchLichSu();
    }
  }, [activeTab]);

  const fetchLichSu = async () => {
    setLoadingHistory(true);
    try {
      const res = await getLichSuThongBao();
      if (res?.success) setLichSu(res.data || []);
    } catch {
      message.error('Không thể tải lịch sử thông báo');
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleSubmit = async (values) => {
    setSending(true);
    try {
      const res = await guiThongBao(values);
      if (res?.success) {
        message.success(`Đã gửi thông báo đến ${res.data?.soNguoiNhan || 0} sinh viên`);
        form.resetFields();
      }
    } catch {
      message.error('Gửi thông báo thất bại');
    } finally {
      setSending(false);
    }
  };

  const loaiThongBaoOptions = [
    { value: 'tatCa', label: 'Tất cả sinh viên', icon: <TeamOutlined /> },
    { value: 'dangCho', label: 'Sinh viên chờ duyệt', icon: <UserOutlined /> },
    { value: 'daDuyet', label: 'Sinh viên đã được duyệt', icon: <UserOutlined /> },
    { value: 'tuChoi', label: 'Sinh viên bị từ chối', icon: <UserOutlined /> },
  ];

  const historyColumns = [
    {
      title: 'Thời gian',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (v) =>
        v
          ? new Date(v).toLocaleString('vi-VN', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })
          : '—',
    },
    { title: 'Tiêu đề', dataIndex: 'tieuDe', key: 'tieuDe' },
    {
      title: 'Đối tượng',
      dataIndex: 'loai',
      key: 'loai',
      width: 180,
      render: (v) => {
        const map = {
          tatCa: 'Tất cả',
          dangCho: 'Chờ duyệt',
          daDuyet: 'Đã duyệt',
          tuChoi: 'Từ chối',
        };
        return <Tag>{map[v] || v}</Tag>;
      },
    },
    {
      title: 'Đã gửi',
      dataIndex: 'soNguoiNhan',
      key: 'soNguoiNhan',
      width: 90,
      render: (v) => <Tag color="blue">{v} người</Tag>,
    },
    {
      title: 'Người gửi',
      dataIndex: 'nguoiGui',
      key: 'nguoiGui',
      width: 130,
    },
  ];

  const tabItems = [
    {
      key: 'gui',
      label: (
        <span>
          <SendOutlined /> Gửi thông báo
        </span>
      ),
      children: (
        <Card bordered={false}>
          <Form
            form={form}
            layout="vertical"
            onFinish={handleSubmit}
            requiredMark={false}
          >
            <Form.Item
              name="loai"
              label="Gửi đến"
              rules={[{ required: true, message: 'Chọn đối tượng nhận' }]}
              initialValue="tatCa"
            >
              <Select placeholder="Chọn đối tượng">
                {loaiThongBaoOptions.map((o) => (
                  <Option key={o.value} value={o.value}>
                    <Space>
                      {o.icon}
                      {o.label}
                    </Space>
                  </Option>
                ))}
              </Select>
            </Form.Item>

            <Form.Item
              name="tieuDe"
              label="Tiêu đề thông báo"
              rules={[
                { required: true, message: 'Nhập tiêu đề' },
                { max: 200, message: 'Tối đa 200 ký tự' },
              ]}
            >
              <Input
                placeholder="Ví dụ: Thông báo kết quả xét tuyển đợt 1"
                showCount
                maxLength={200}
              />
            </Form.Item>

            <Form.Item
              name="noiDung"
              label="Nội dung thông báo"
              rules={[
                { required: true, message: 'Nhập nội dung thông báo' },
                { min: 10, message: 'Nội dung tối thiểu 10 ký tự' },
              ]}
            >
              <TextArea
                rows={6}
                placeholder="Nhập nội dung thông báo sẽ được gửi đến sinh viên qua email..."
                showCount
                maxLength={2000}
              />
            </Form.Item>

            <div className={styles.formNote}>
              <Text type="secondary">
                💡 Thông báo sẽ được gửi qua email đến địa chỉ đăng ký của sinh viên.
              </Text>
            </div>

            <Form.Item style={{ marginBottom: 0, marginTop: 16 }}>
              <Button
                type="primary"
                htmlType="submit"
                icon={<SendOutlined />}
                loading={sending}
                size="large"
                style={{ backgroundColor: '#CC0D00', borderColor: '#CC0D00' }}
              >
                {sending ? 'Đang gửi...' : 'Gửi thông báo'}
              </Button>
            </Form.Item>
          </Form>
        </Card>
      ),
    },
    {
      key: 'lichsu',
      label: (
        <span>
          <HistoryOutlined /> Lịch sử gửi
        </span>
      ),
      children: (
        <Card bordered={false}>
          <Table
            columns={historyColumns}
            dataSource={lichSu}
            rowKey="id"
            loading={loadingHistory}
            pagination={{ pageSize: 10, showTotal: (t) => `Tổng ${t} thông báo` }}
            locale={{ emptyText: 'Chưa có lịch sử gửi thông báo' }}
          />
        </Card>
      ),
    },
  ];

  return (
    <div className={styles.guiThongBao}>
      <div className={styles.pageHeader}>
        <Title level={4} style={{ margin: 0 }}>Gửi thông báo cho sinh viên</Title>
        <Text type="secondary">Gửi email thông báo hàng loạt đến các sinh viên</Text>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <Tabs
            activeKey={activeTab}
            onChange={setActiveTab}
            items={tabItems}
            className={styles.tabs}
          />
        </Col>

        <Col xs={24} lg={8}>
          <Card title="Mẫu thông báo nhanh" size="small">
            {[
              {
                title: 'Đã nhận hồ sơ',
                content:
                  'Chúng tôi xác nhận đã nhận được hồ sơ đăng ký tuyển sinh của bạn. Hồ sơ đang được xem xét, kết quả sẽ được thông báo trong 7-10 ngày làm việc.',
              },
              {
                title: 'Hồ sơ thiếu giấy tờ',
                content:
                  'Hồ sơ của bạn chưa đầy đủ giấy tờ theo yêu cầu. Vui lòng bổ sung và nộp lại trước ngày hết hạn để được xét duyệt.',
              },
              {
                title: 'Nhắc lịch phỏng vấn',
                content:
                  'Bạn có lịch phỏng vấn xét tuyển. Vui lòng chuẩn bị đầy đủ hồ sơ gốc và có mặt đúng giờ theo thông báo.',
              },
            ].map((tmpl) => (
              <div key={tmpl.title} className={styles.template}>
                <Text strong style={{ fontSize: 13 }}>{tmpl.title}</Text>
                <Text
                  type="secondary"
                  ellipsis={{ tooltip: tmpl.content }}
                  style={{ display: 'block', fontSize: 12, marginTop: 2 }}
                >
                  {tmpl.content}
                </Text>
                <Button
                  size="small"
                  type="link"
                  style={{ padding: 0, marginTop: 4 }}
                  onClick={() => {
                    form.setFieldsValue({
                      tieuDe: tmpl.title,
                      noiDung: tmpl.content,
                    });
                    setActiveTab('gui');
                  }}
                >
                  Dùng mẫu này
                </Button>
                <Divider style={{ margin: '8px 0' }} />
              </div>
            ))}
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default GuiThongBao;
