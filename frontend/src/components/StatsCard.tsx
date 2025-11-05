import React from 'react';
import '../styles/StatsCard.css';

interface StatsCardProps {
  title: string;
  value: string | number;
  unit?: string;
  icon?: string;
  trend?: {
    value: number;
    direction: 'up' | 'down';
  };
  color?: string;
}

export const StatsCard: React.FC<StatsCardProps> = ({
  title,
  value,
  unit,
  icon,
  trend,
  color = '#4CAF50'
}) => {
  return (
    <div className="stats-card" style={{ borderLeftColor: color }}>
      <div className="stats-card-header">
        {icon && <span className="stats-icon">{icon}</span>}
        <h3 className="stats-title">{title}</h3>
      </div>
      
      <div className="stats-value">
        <span className="value">{value}</span>
        {unit && <span className="unit">{unit}</span>}
      </div>
      
      {trend && (
        <div className={`stats-trend ${trend.direction}`}>
          <span className="trend-icon">
            {trend.direction === 'up' ? '↑' : '↓'}
          </span>
          <span className="trend-value">{Math.abs(trend.value)}%</span>
          <span className="trend-label">vs last month</span>
        </div>
      )}
    </div>
  );
};
