import React, { useState, useEffect } from 'react';
import { ChallengeCard } from '../components/ChallengeCard';
import '../styles/Challenges.css';

interface Challenge {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  participants: number;
  reward: number;
  startDate: string;
  endDate: string;
  progress: number;
}

export const Challenges: React.FC = () => {
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchChallenges();
  }, [filter]);

  const fetchChallenges = async () => {
    try {
      const response = await fetch(`/api/challenges?status=${filter}`);
      const data = await response.json();
      setChallenges(data);
    } catch (error) {
      console.error('Failed to fetch challenges:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinChallenge = async (challengeId: string) => {
    try {
      await fetch(`/api/challenges/${challengeId}/join`, { method: 'POST' });
      fetchChallenges();
    } catch (error) {
      console.error('Failed to join challenge:', error);
    }
  };

  return (
    <div className="challenges-page">
      <header className="challenges-header">
        <h1>Climate Challenges</h1>
        <p>Join challenges and make a difference</p>
      </header>

      <div className="challenges-filters">
        <button 
          className={filter === 'all' ? 'active' : ''} 
          onClick={() => setFilter('all')}
        >
          All
        </button>
        <button 
          className={filter === 'active' ? 'active' : ''} 
          onClick={() => setFilter('active')}
        >
          Active
        </button>
        <button 
          className={filter === 'upcoming' ? 'active' : ''} 
          onClick={() => setFilter('upcoming')}
        >
          Upcoming
        </button>
        <button 
          className={filter === 'completed' ? 'active' : ''} 
          onClick={() => setFilter('completed')}
        >
          Completed
        </button>
      </div>

      {loading ? (
        <div className="loading">Loading challenges...</div>
      ) : (
        <div className="challenges-grid">
          {challenges.map(challenge => (
            <ChallengeCard
              key={challenge.id}
              challenge={challenge}
              onJoin={handleJoinChallenge}
            />
          ))}
        </div>
      )}
    </div>
  );
};
