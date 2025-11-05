import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import ImpactDashboard from '../components/ImpactDashboard';
import RecentActions from '../components/RecentActions';
import ChallengesList from '../components/ChallengesList';
import StatsCard from '../components/StatsCard';
import '../styles/Dashboard.css';

interface UserStats {
  totalCarbonReduced: number;
  totalActions: number;
  tokenBalance: number;
  level: number;
  experience: number;
  badges: string[];
  actionsByType: Array<{
    _id: string;
    count: number;
    totalReduction: number;
  }>;
  recentActions: any[];
  monthlyReduction: any[];
  connectedDevices: number;
  ownedNFTs: number;
}

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { socket, subscribeToActions, unsubscribeFromActions } = useSocket();
  const [notifications, setNotifications] = useState<any[]>([]);

  const { data: stats, isLoading, refetch } = useQuery<UserStats>({
    queryKey: ['userStats'],
    queryFn: async () => {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/users/stats`);
      return response.data;
    }
  });

  useEffect(() => {
    subscribeToActions();

    if (socket) {
      socket.on('action:verified', (data) => {
        setNotifications((prev) => [...prev, {
          type: 'success',
          message: `Action verified! You earned ${data.rewardAmount} tokens`,
          timestamp: new Date()
        }]);
        refetch();
      });

      socket.on('notification', (notification) => {
        setNotifications((prev) => [...prev, notification]);
      });
    }

    return () => {
      unsubscribeFromActions();
    };
  }, [socket]);

  if (isLoading) {
    return (
      <div className="dashboard-loading">
        <div className="spinner"></div>
        <p>Loading your dashboard...</p>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Welcome back, {user?.username}!</h1>
        <p className="dashboard-subtitle">Track your climate impact and earn rewards</p>
      </div>

      {notifications.length > 0 && (
        <div className="notifications">
          {notifications.slice(-3).map((notif, index) => (
            <div key={index} className={`notification notification-${notif.type}`}>
              {notif.message}
            </div>
          ))}
        </div>
      )}

      <div className="stats-grid">
        <StatsCard
          title="Carbon Reduced"
          value={`${stats?.totalCarbonReduced.toFixed(2)} kg`}
          icon="🌱"
          trend="+12%"
        />
        <StatsCard
          title="Total Actions"
          value={stats?.totalActions || 0}
          icon="⚡"
          trend="+5"
        />
        <StatsCard
          title="Token Balance"
          value={stats?.tokenBalance || 0}
          icon="🪙"
          trend="+150"
        />
        <StatsCard
          title="Level"
          value={stats?.level || 1}
          icon="🏆"
          subtitle={`${stats?.experience || 0} XP`}
        />
      </div>

      <div className="dashboard-content">
        <div className="dashboard-main">
          <ImpactDashboard
            monthlyData={stats?.monthlyReduction || []}
            actionsByType={stats?.actionsByType || []}
          />
          
          <div className="quick-actions">
            <h2>Quick Actions</h2>
            <div className="action-buttons">
              <button className="action-btn primary">
                <span className="icon">📊</span>
                Submit Action
              </button>
              <button className="action-btn secondary">
                <span className="icon">🛒</span>
                Browse Marketplace
              </button>
              <button className="action-btn secondary">
                <span className="icon">🏅</span>
                Join Challenge
              </button>
              <button className="action-btn secondary">
                <span className="icon">🔗</span>
                Connect Device
              </button>
            </div>
          </div>
        </div>

        <div className="dashboard-sidebar">
          <div className="sidebar-section">
            <h3>Recent Actions</h3>
            <RecentActions actions={stats?.recentActions || []} />
          </div>

          <div className="sidebar-section">
            <h3>Active Challenges</h3>
            <ChallengesList limit={3} />
          </div>

          <div className="sidebar-section">
            <h3>Achievements</h3>
            <div className="badges-preview">
              {stats?.badges.slice(0, 6).map((badge, index) => (
                <div key={index} className="badge-icon" title={badge}>
                  🏅
                </div>
              ))}
              {stats && stats.badges.length > 6 && (
                <div className="badge-more">+{stats.badges.length - 6}</div>
              )}
            </div>
          </div>

          <div className="sidebar-section">
            <h3>Connected Devices</h3>
            <div className="devices-count">
              <span className="count">{stats?.connectedDevices || 0}</span>
              <span className="label">devices</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
