import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { useSocket } from '../contexts/SocketContext';
import { useAuth } from '../contexts/AuthContext';
import '../styles/Leaderboard.css';

interface LeaderboardEntry {
  rank: number;
  _id: string;
  username: string;
  profileImage?: string;
  totalCarbonReduced: number;
  level: number;
  badges: string[];
  walletAddress: string;
}

const Leaderboard: React.FC = () => {
  const { user } = useAuth();
  const { socket, subscribeToLeaderboard, unsubscribeFromLeaderboard } = useSocket();
  const [timeframe, setTimeframe] = useState<'all' | 'month' | 'week'>('all');

  const { data: leaderboard, isLoading, refetch } = useQuery<LeaderboardEntry[]>({
    queryKey: ['leaderboard', timeframe],
    queryFn: async () => {
      const response = await axios.get(
        `${import.meta.env.VITE_API_URL}/api/users/leaderboard`,
        {
          params: { timeframe, limit: 100 }
        }
      );
      return response.data;
    }
  });

  useEffect(() => {
    subscribeToLeaderboard();

    if (socket) {
      socket.on('leaderboard:update', () => {
        refetch();
      });
    }

    return () => {
      unsubscribeFromLeaderboard();
    };
  }, [socket]);

  const getRankClass = (rank: number) => {
    if (rank === 1) return 'gold';
    if (rank === 2) return 'silver';
    if (rank === 3) return 'bronze';
    return '';
  };

  const getRankIcon = (rank: number) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return rank;
  };

  const userEntry = leaderboard?.find(
    (entry) => entry.walletAddress.toLowerCase() === user?.walletAddress.toLowerCase()
  );

  return (
    <div className="leaderboard-page">
      <div className="leaderboard-header">
        <h1>Leaderboard</h1>
        <p>See how you rank against other climate champions</p>
      </div>

      <div className="timeframe-selector">
        <button
          className={`timeframe-btn ${timeframe === 'all' ? 'active' : ''}`}
          onClick={() => setTimeframe('all')}
        >
          All Time
        </button>
        <button
          className={`timeframe-btn ${timeframe === 'month' ? 'active' : ''}`}
          onClick={() => setTimeframe('month')}
        >
          This Month
        </button>
        <button
          className={`timeframe-btn ${timeframe === 'week' ? 'active' : ''}`}
          onClick={() => setTimeframe('week')}
        >
          This Week
        </button>
      </div>

      {userEntry && (
        <div className="user-rank-card">
          <div className="rank-badge">
            <span className="rank-number">{userEntry.rank}</span>
            <span className="rank-label">Your Rank</span>
          </div>
          <div className="user-info">
            <div className="avatar">
              {userEntry.profileImage ? (
                <img src={userEntry.profileImage} alt={userEntry.username} />
              ) : (
                <div className="avatar-placeholder">
                  {userEntry.username.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div className="details">
              <div className="username">{userEntry.username}</div>
              <div className="carbon-reduced">
                {userEntry.totalCarbonReduced.toFixed(2)} kg CO₂
              </div>
            </div>
          </div>
          <div className="level-badge">Level {userEntry.level}</div>
        </div>
      )}

      {isLoading ? (
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading leaderboard...</p>
        </div>
      ) : leaderboard && leaderboard.length > 0 ? (
        <div className="leaderboard-list">
          <div className="leaderboard-table">
            <div className="table-header">
              <div className="col-rank">Rank</div>
              <div className="col-user">User</div>
              <div className="col-carbon">CO₂ Reduced</div>
              <div className="col-level">Level</div>
              <div className="col-badges">Badges</div>
            </div>
            {leaderboard.map((entry) => (
              <div
                key={entry._id}
                className={`table-row ${getRankClass(entry.rank)} ${
                  entry.walletAddress.toLowerCase() === user?.walletAddress.toLowerCase()
                    ? 'current-user'
                    : ''
                }`}
              >
                <div className="col-rank">
                  <span className="rank-display">{getRankIcon(entry.rank)}</span>
                </div>
                <div className="col-user">
                  <div className="user-cell">
                    <div className="avatar-small">
                      {entry.profileImage ? (
                        <img src={entry.profileImage} alt={entry.username} />
                      ) : (
                        <div className="avatar-placeholder-small">
                          {entry.username.charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <span className="username">{entry.username}</span>
                  </div>
                </div>
                <div className="col-carbon">
                  <span className="carbon-value">
                    {entry.totalCarbonReduced.toFixed(2)} kg
                  </span>
                </div>
                <div className="col-level">
                  <span className="level-badge-small">Lvl {entry.level}</span>
                </div>
                <div className="col-badges">
                  <span className="badges-count">{entry.badges.length} 🏅</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="empty-state">
          <div className="empty-icon">🏆</div>
          <h3>No leaderboard data</h3>
          <p>Start taking climate actions to appear on the leaderboard</p>
        </div>
      )}
    </div>
  );
};

export default Leaderboard;
