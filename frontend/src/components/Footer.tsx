import React from 'react';
import { Link } from 'react-router-dom';
import '../styles/Footer.css';

const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-section">
          <h3 className="footer-title">
            <span className="logo-icon">🌍</span>
            Climate Action
          </h3>
          <p className="footer-description">
            Empowering individuals to take climate action through blockchain technology.
            Track your impact, earn rewards, and make a difference.
          </p>
          <div className="social-links">
            <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="social-link">
              <span>𝕏</span>
            </a>
            <a href="https://discord.com" target="_blank" rel="noopener noreferrer" className="social-link">
              <span>💬</span>
            </a>
            <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="social-link">
              <span>🐙</span>
            </a>
          </div>
        </div>

        <div className="footer-section">
          <h4 className="footer-heading">Platform</h4>
          <ul className="footer-links">
            <li><Link to="/dashboard">Dashboard</Link></li>
            <li><Link to="/actions">Actions</Link></li>
            <li><Link to="/marketplace">Marketplace</Link></li>
            <li><Link to="/challenges">Challenges</Link></li>
            <li><Link to="/leaderboard">Leaderboard</Link></li>
          </ul>
        </div>

        <div className="footer-section">
          <h4 className="footer-heading">Resources</h4>
          <ul className="footer-links">
            <li><a href="/docs">Documentation</a></li>
            <li><a href="/api">API</a></li>
            <li><a href="/whitepaper">Whitepaper</a></li>
            <li><a href="/blog">Blog</a></li>
            <li><a href="/faq">FAQ</a></li>
          </ul>
        </div>

        <div className="footer-section">
          <h4 className="footer-heading">Company</h4>
          <ul className="footer-links">
            <li><a href="/about">About Us</a></li>
            <li><a href="/team">Team</a></li>
            <li><a href="/careers">Careers</a></li>
            <li><a href="/contact">Contact</a></li>
            <li><a href="/press">Press Kit</a></li>
          </ul>
        </div>

        <div className="footer-section">
          <h4 className="footer-heading">Legal</h4>
          <ul className="footer-links">
            <li><a href="/privacy">Privacy Policy</a></li>
            <li><a href="/terms">Terms of Service</a></li>
            <li><a href="/cookies">Cookie Policy</a></li>
            <li><a href="/disclaimer">Disclaimer</a></li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="footer-container">
          <p className="copyright">
            © {currentYear} Climate Action Platform. All rights reserved.
          </p>
          <p className="footer-note">
            Built with ❤️ for the planet
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
