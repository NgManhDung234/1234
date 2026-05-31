import React, { useState, useEffect } from 'react';
import {
  Layout,
  Menu,
  Typography,
  Avatar,
  Dropdown,
  Badge,
  Button,
  message,
} from 'antd';
import {
  DashboardOutlined,
  FileTextOutlined,
  BarChartOutlined,
  BellOutlined,
  LogoutOutlined,
  UserOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
} from '@ant-design/icons';
import { history } from 'umi';
import DashboardOverview from './components/DashboardOverview';
import HoSoList from './components/HoSoList';
import ThongKe from './components/ThongKe';
import GuiThongBao from './components/GuiThongBao';
import styles from './index.less';

const { Header, Sider, Content } = Layout;
const { Title, Text } = Typography;

const Manager = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [currentUser, setCurrentUser] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const userStr = localStorage.getItem('currentUser');
    if (!userStr) {
      history.push('/user/login');
      return;
    }
    const user = JSON.parse(userStr);
    if (user.role !== 'manager') {
      history.push('/user/login');
      return;
    }
    setCurrentUser(user);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
    message.success('Đăng xuất thành công');
    history.push('/user/login');
  };

  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: currentUser?.username || 'Quản lý',
      disabled: true,
    },
    { type: 'divider' },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: 'Đăng xuất',
      danger: true,
      onClick: handleLogout,
    },
  ];

  const menuItems = [
    {
      key: 'dashboard',
      icon: <DashboardOutlined />,
      label: 'Tổng quan',
    },
    {
      key: 'ho-so',
      icon: <FileTextOutlined />,
      label: 'Quản lý hồ sơ',
    },
    {
      key: 'thong-ke',
      icon: <BarChartOutlined />,
      label: 'Thống kê tuyển sinh',
    },
    {
      key: 'thong-bao',
      icon: <BellOutlined />,
      label: 'Gửi thông báo',
    },
  ];

  const renderContent = () => {
    switch (activeMenu) {
      case 'dashboard':
        return <DashboardOverview onNavigate={setActiveMenu} />;
      case 'ho-so':
        return <HoSoList />;
      case 'thong-ke':
        return <ThongKe />;
      case 'thong-bao':
        return <GuiThongBao />;
      default:
        return <DashboardOverview onNavigate={setActiveMenu} />;
    }
  };

  return (
    <Layout className={styles.managerLayout}>
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        className={styles.sider}
        width={240}
      >
        <div className={styles.logo}>
          {collapsed ? (
            <img src="/logo.svg" alt="logo" style={{ width: 32 }} />
          ) : (
            <div className={styles.logoFull}>
              <img src="/logo.svg" alt="logo" style={{ width: 32, marginRight: 8 }} />
              <Text strong style={{ color: '#fff', fontSize: 14 }}>
                RIPT Tuyển Sinh
              </Text>
            </div>
          )}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[activeMenu]}
          items={menuItems}
          onClick={({ key }) => setActiveMenu(key)}
          className={styles.menu}
        />
      </Sider>

      <Layout>
        <Header className={styles.header}>
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed(!collapsed)}
            className={styles.triggerBtn}
          />

          <div className={styles.headerRight}>
            <Badge count={unreadCount} size="small">
              <Button
                type="text"
                icon={<BellOutlined style={{ fontSize: 18 }} />}
                onClick={() => setActiveMenu('thong-bao')}
              />
            </Badge>

            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
              <div className={styles.userInfo}>
                <Avatar
                  icon={<UserOutlined />}
                  style={{ backgroundColor: '#CC0D00' }}
                  size="small"
                />
                {!collapsed && (
                  <Text style={{ marginLeft: 8, cursor: 'pointer' }}>
                    {currentUser?.username}
                  </Text>
                )}
              </div>
            </Dropdown>
          </div>
        </Header>

        <Content className={styles.content}>
          {renderContent()}
        </Content>
      </Layout>
    </Layout>
  );
};

export default Manager;
