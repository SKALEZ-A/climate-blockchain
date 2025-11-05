import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import ProfileStats from '../components/ProfileStats';
import BadgesDisplay from '../components/BadgesDisplay';
import DevicesList from '../components/DevicesList';
import NFTGallery from '../components/NFTGallery';
import '../styles/Profile.css';

interface UserProfile {
  walletAddress: string;
  username: string;
  email?: string;
  profileImage?: string;
  totalCarbonReduced: number;
  tokenBalance: number;
  level: number;
  experience: number;
  badges: string[];
  connectedDevices: any[];
  ownedNFTs: string[];
  preferences: {
    notifications: boolean;
    publicProfile: boolean;
    dataSharing: boolean;
  };
}

const Profile: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    profileImage: ''
  });

  const { data: profile, isLoading } = useQuery<UserProfile>({
    queryKey: ['profile'],
    queryFn: async () => {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/users/profile`);
      return response.data;
    },
    onSuccess: (data) => {
      setFormData({
        username: data.username,
        email: data.email || '',
        profileImage: data.profileImage || ''
      });
    }
  });

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await axios.put(
        `${import.meta.env.VITE_API_URL}/api/users/profile`,
        data
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      refreshUser();
      setIsEditing(false);
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate(formData);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading profile...</p>
      </div>
    );
  }

  if (!profile) {
    return <div>Profile not found</div>;
  }

  return (
    <div className="profile-page">
      <div className="profile-header">
        <div className="profile-banner"></div>
        <div className="profile-info">
          <div className="profile-avatar">
            {profile.profileImage ? (
              <img src={profile.profileImage} alt={profile.username} />
            ) : (
              <div className="avatar-placeholder">
                {profile.username.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="level-badge">Lvl {profile.level}</div>
          </div>
          <div className="profile-details">
            <h1>{profile.username}</h1>
            <p className="wallet-address">
              {profile.walletAddress.slice(0, 6)}...{profile.walletAddress.slice(-4)}
            </p>
            <div className="profile-stats-inline">
              <div className="stat">
                <span className="value">{profile.totalCarbonReduced.toFixed(2)}</span>
                <span className="label">kg CO₂ Reduced</span>
              </div>
              <div className="stat">
                <span className="value">{profile.tokenBalance}</span>
                <span className="label">Tokens</span>
              </div>
              <div className="stat">
                <span className="value">{profile.badges.length}</span>
                <span className="label">Badges</span>
              </div>
            </div>
          </div>
          <button
            className="btn btn-secondary"
            onClick={() => setIsEditing(!isEditing)}
          >
            {isEditing ? 'Cancel' : 'Edit Profile'}
          </button>
        </div>
      </div>

      {isEditing && (
        <div className="edit-form-container">
          <form onSubmit={handleSubmit} className="edit-form">
            <div className="form-group">
              <label>Username</label>
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label>Profile Image URL</label>
              <input
                type="url"
                name="profileImage"
                value={formData.profileImage}
                onChange={handleChange}
              />
            </div>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={updateMutation.isPending}
            >
              {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>
      )}

      <div className="profile-content">
        <div className="profile-section">
          <h2>Statistics</h2>
          <ProfileStats />
        </div>

        <div className="profile-section">
          <h2>Badges & Achievements</h2>
          <BadgesDisplay badges={profile.badges} />
        </div>

        <div className="profile-section">
          <h2>Connected Devices</h2>
          <DevicesList devices={profile.connectedDevices} />
        </div>

        <div className="profile-section">
          <h2>My NFTs</h2>
          <NFTGallery nftIds={profile.ownedNFTs} />
        </div>

        <div className="profile-section">
          <h2>Preferences</h2>
          <div className="preferences">
            <div className="preference-item">
              <label>
                <input
                  type="checkbox"
                  checked={profile.preferences.notifications}
                  onChange={() => {}}
                />
                <span>Enable notifications</span>
              </label>
            </div>
            <div className="preference-item">
              <label>
                <input
                  type="checkbox"
                  checked={profile.preferences.publicProfile}
                  onChange={() => {}}
                />
                <span>Public profile</span>
              </label>
            </div>
            <div className="preference-item">
              <label>
                <input
                  type="checkbox"
                  checked={profile.preferences.dataSharing}
                  onChange={() => {}}
                />
                <span>Share data for research</span>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
