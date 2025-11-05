import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWeb3 } from '../contexts/Web3Context';
import { useAuth } from '../contexts/AuthContext';
import '../styles/Landing.css';

const Landing: React.FC = () => {
  const navigate = useNavigate();
  const { connectWallet, account, signMessage, isConnecting } = useWeb3();
  const { login } = useAuth();
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConnect = async () => {
    try {
      setError(null);
      setIsAuthenticating(true);

      // Connect wallet
      await connectWallet();

      // Wait for account to be set
      if (!account) {
        throw new Error('Failed to connect wallet');
      }

      // Generate message to sign
      const message = `Sign this message to authenticate with Climate Action Platform.\n\nWallet: ${account}\nTimestamp: ${Date.now()}`;

      // Sign message
      const signature = await signMessage(message);

      // Authenticate with backend
      await login(account, signature, message);

      // Navigate to dashboard
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Failed to connect');
      console.error('Connection error:', err);
    } finally {
      setIsAuthenticating(false);
    }
  };

  return (
    <div className="landing">
      <section className="hero">
        <div className="hero-content">
          <h1 className="hero-title">
            Take Climate Action,
            <br />
            <span className="gradient-text">Earn Rewards</span>
          </h1>
          <p className="hero-subtitle">
            Join the world's first blockchain-powered platform for verified carbon reduction.
            Track your impact, earn tokens, and trade carbon credit NFTs.
          </p>
          <div className="hero-actions">
            <button
              className="btn btn-primary btn-large"
              onClick={handleConnect}
              disabled={isConnecting || isAuthenticating}
            >
              {isConnecting || isAuthenticating ? (
                <>
                  <span className="spinner-small"></span>
                  Connecting...
                </>
              ) : (
                <>
                  <span className="icon">🔗</span>
                  Connect Wallet
                </>
              )}
            </button>
            <button className="btn btn-secondary btn-large">
              Learn More
            </button>
          </div>
          {error && <div className="error-message">{error}</div>}
        </div>
        <div className="hero-visual">
          <div className="floating-card card-1">
            <div className="card-icon">🌍</div>
            <div className="card-text">
              <div className="card-value">2.5M kg</div>
              <div className="card-label">CO₂ Reduced</div>
            </div>
          </div>
          <div className="floating-card card-2">
            <div className="card-icon">👥</div>
            <div className="card-text">
              <div className="card-value">50K+</div>
              <div className="card-label">Active Users</div>
            </div>
          </div>
          <div className="floating-card card-3">
            <div className="card-icon">🏆</div>
            <div className="card-text">
              <div className="card-value">1,200</div>
              <div className="card-label">Challenges</div>
            </div>
          </div>
        </div>
      </section>

      <section className="features">
        <h2 className="section-title">How It Works</h2>
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">📊</div>
            <h3>Track Your Impact</h3>
            <p>
              Connect IoT devices and manually log your carbon-reducing actions.
              AI-powered verification ensures accuracy.
            </p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">🪙</div>
            <h3>Earn Rewards</h3>
            <p>
              Get rewarded with tokens for every verified action. The more you reduce,
              the more you earn.
            </p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">🎨</div>
            <h3>Trade NFTs</h3>
            <p>
              Buy and sell carbon credit NFTs representing real offset projects.
              Support verified climate initiatives.
            </p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">🏅</div>
            <h3>Join Challenges</h3>
            <p>
              Compete with others in climate challenges. Climb leaderboards and
              win bonus rewards.
            </p>
          </div>
        </div>
      </section>

      <section className="stats-section">
        <h2 className="section-title">Platform Impact</h2>
        <div className="stats-showcase">
          <div className="stat-item">
            <div className="stat-value">2.5M+</div>
            <div className="stat-label">kg CO₂ Reduced</div>
          </div>
          <div className="stat-item">
            <div className="stat-value">50K+</div>
            <div className="stat-label">Active Users</div>
          </div>
          <div className="stat-item">
            <div className="stat-value">15K+</div>
            <div className="stat-label">NFTs Minted</div>
          </div>
          <div className="stat-item">
            <div className="stat-value">1,200+</div>
            <div className="stat-label">Challenges Completed</div>
          </div>
        </div>
      </section>

      <section className="action-types">
        <h2 className="section-title">Supported Actions</h2>
        <div className="action-types-grid">
          <div className="action-type">
            <span className="action-icon">🚴</span>
            <span className="action-name">Cycling</span>
          </div>
          <div className="action-type">
            <span className="action-icon">🚌</span>
            <span className="action-name">Public Transport</span>
          </div>
          <div className="action-type">
            <span className="action-icon">⚡</span>
            <span className="action-name">EV Charging</span>
          </div>
          <div className="action-type">
            <span className="action-icon">☀️</span>
            <span className="action-name">Solar Energy</span>
          </div>
          <div className="action-type">
            <span className="action-icon">🌳</span>
            <span className="action-name">Tree Planting</span>
          </div>
          <div className="action-type">
            <span className="action-icon">♻️</span>
            <span className="action-name">Recycling</span>
          </div>
          <div className="action-type">
            <span className="action-icon">💧</span>
            <span className="action-name">Water Conservation</span>
          </div>
          <div className="action-type">
            <span className="action-icon">🌾</span>
            <span className="action-name">Composting</span>
          </div>
        </div>
      </section>

      <section className="cta-section">
        <div className="cta-content">
          <h2>Ready to Make an Impact?</h2>
          <p>Join thousands of users taking action against climate change</p>
          <button
            className="btn btn-primary btn-large"
            onClick={handleConnect}
            disabled={isConnecting || isAuthenticating}
          >
            {isConnecting || isAuthenticating ? 'Connecting...' : 'Get Started Now'}
          </button>
        </div>
      </section>
    </div>
  );
};

export default Landing;
