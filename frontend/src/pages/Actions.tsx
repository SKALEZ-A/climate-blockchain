import React, { useState, useEffect } from 'react';
import '../styles/Actions.css';

interface Action {
  id: string;
  title: string;
  description: string;
  category: string;
  carbonSaved: number;
  points: number;
  completed: boolean;
}

export const Actions: React.FC = () => {
  const [actions, setActions] = useState<Action[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  const categories = ['all', 'transport', 'energy', 'food', 'waste', 'water'];

  useEffect(() => {
    fetchActions();
  }, [selectedCategory]);

  const fetchActions = async () => {
    try {
      const url = selectedCategory === 'all' 
        ? '/api/actions' 
        : `/api/actions/category/${selectedCategory}`;
      const response = await fetch(url);
      const data = await response.json();
      setActions(data);
    } catch (error) {
      console.error('Failed to fetch actions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteAction = async (actionId: string) => {
    try {
      await fetch(`/api/actions/${actionId}/complete`, { method: 'POST' });
      fetchActions();
    } catch (error) {
      console.error('Failed to complete action:', error);
    }
  };

  return (
    <div className="actions-page">
      <header className="actions-header">
        <h1>Climate Actions</h1>
        <p>Take action and earn rewards</p>
      </header>

      <div className="category-filter">
        {categories.map(category => (
          <button
            key={category}
            className={selectedCategory === category ? 'active' : ''}
            onClick={() => setSelectedCategory(category)}
          >
            {category.charAt(0).toUpperCase() + category.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="loading">Loading actions...</div>
      ) : (
        <div className="actions-list">
          {actions.map(action => (
            <div key={action.id} className={`action-card ${action.completed ? 'completed' : ''}`}>
              <div className="action-header">
                <h3>{action.title}</h3>
                <span className="category-badge">{action.category}</span>
              </div>
              <p className="action-description">{action.description}</p>
              <div className="action-stats">
                <div className="stat">
                  <span className="label">Carbon Saved</span>
                  <span className="value">{action.carbonSaved} kg CO₂</span>
                </div>
                <div className="stat">
                  <span className="label">Points</span>
                  <span className="value">{action.points}</span>
                </div>
              </div>
              {!action.completed && (
                <button 
                  className="complete-btn"
                  onClick={() => handleCompleteAction(action.id)}
                >
                  Complete Action
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
