import React, { useState } from 'react';
import { Challenge, ChallengeStatus } from '../types';
import { formatDate, formatNumber } from '../utils/formatters';
import { calculateProgress, getDaysRemaining } from '../utils/helpers';

interface ChallengeCardProps {
  challenge: Challenge;
  onJoin?: (challengeId: string) => void;
  onLeave?: (challengeId: string) => void;
  onViewDetails?: (challengeId: string) => void;
  isParticipating?: boolean;
  userProgress?: number;
}

export const ChallengeCard: React.FC<ChallengeCardProps> = ({
  challenge,
  onJoin,
  onLeave,
  onViewDetails,
  isParticipating = false,
  userProgress = 0,
}) => {
  const [isLoading, setIsLoading] = useState(false);

  const progress = calculateProgress(challenge.currentAmount, challenge.targetAmount);
  const daysRemaining = getDaysRemaining(challenge.endDate);
  const isActive = challenge.status === ChallengeStatus.ACTIVE;
  const isCompleted = challenge.status === ChallengeStatus.COMPLETED;

  const handleJoin = async () => {
    if (!onJoin) return;
    setIsLoading(true);
    try {
      await onJoin(challenge.id);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLeave = async () => {
    if (!onLeave) return;
    setIsLoading(true);
    try {
      await onLeave(challenge.id);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusColor = () => {
    switch (challenge.status) {
      case ChallengeStatus.ACTIVE:
        return 'bg-green-500';
      case ChallengeStatus.COMPLETED:
        return 'bg-blue-500';
      case ChallengeStatus.EXPIRED:
        return 'bg-gray-500';
      default:
        return 'bg-yellow-500';
    }
  };

  const getChallengeTypeIcon = () => {
    switch (challenge.type) {
      case 'daily':
        return '📅';
      case 'weekly':
        return '📆';
      case 'monthly':
        return '🗓️';
      case 'special':
        return '⭐';
      case 'community':
        return '👥';
      default:
        return '🎯';
    }
  };

  return (
    <div className="challenge-card bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
      {/* Header */}
      <div className="relative h-48 bg-gradient-to-br from-green-400 to-blue-500">
        <div className="absolute top-4 right-4">
          <span className={`px-3 py-1 rounded-full text-white text-sm font-semibold ${getStatusColor()}`}>
            {challenge.status}
          </span>
        </div>
        <div className="absolute bottom-4 left-4 text-white">
          <div className="text-4xl mb-2">{getChallengeTypeIcon()}</div>
          <h3 className="text-2xl font-bold">{challenge.title}</h3>
          <p className="text-sm opacity-90">{challenge.type.toUpperCase()} CHALLENGE</p>
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        <p className="text-gray-700 mb-4 line-clamp-3">{challenge.description}</p>

        {/* Progress Bar */}
        <div className="mb-4">
          <div className="flex justify-between text-sm text-gray-600 mb-2">
            <span>Progress</span>
            <span className="font-semibold">{progress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
            <div
              className="bg-gradient-to-r from-green-400 to-blue-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(progress, 100)}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>{formatNumber(challenge.currentAmount)} kg CO₂</span>
            <span>{formatNumber(challenge.targetAmount)} kg CO₂</span>
          </div>
        </div>

        {/* User Progress (if participating) */}
        {isParticipating && (
          <div className="mb-4 p-3 bg-blue-50 rounded-lg">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-blue-900">Your Contribution</span>
              <span className="text-lg font-bold text-blue-600">
                {formatNumber(userProgress)} kg CO₂
              </span>
            </div>
            <div className="w-full bg-blue-200 rounded-full h-2 mt-2">
              <div
                className="bg-blue-600 h-full rounded-full"
                style={{ width: `${(userProgress / challenge.targetAmount) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="text-center p-3 bg-gray-50 rounded-lg">
            <div className="text-2xl font-bold text-gray-800">
              {formatNumber(challenge.participants)}
            </div>
            <div className="text-xs text-gray-600">Participants</div>
          </div>
          <div className="text-center p-3 bg-gray-50 rounded-lg">
            <div className="text-2xl font-bold text-green-600">
              {formatNumber(challenge.rewardAmount)}
            </div>
            <div className="text-xs text-gray-600">CAT Reward</div>
          </div>
        </div>

        {/* Time Remaining */}
        {isActive && (
          <div className="mb-4 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-yellow-900">
                ⏰ Time Remaining
              </span>
              <span className="text-sm font-bold text-yellow-700">
                {daysRemaining > 0 ? `${daysRemaining} days` : 'Ending soon'}
              </span>
            </div>
          </div>
        )}

        {/* Date Range */}
        <div className="flex justify-between text-xs text-gray-500 mb-4">
          <span>Start: {formatDate(challenge.startDate)}</span>
          <span>End: {formatDate(challenge.endDate)}</span>
        </div>

        {/* Max Participants Warning */}
        {challenge.maxParticipants && challenge.participants >= challenge.maxParticipants * 0.9 && (
          <div className="mb-4 p-2 bg-red-50 rounded text-xs text-red-700 text-center">
            ⚠️ Almost full! {challenge.maxParticipants - challenge.participants} spots left
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2">
          {isActive && !isParticipating && (
            <button
              onClick={handleJoin}
              disabled={isLoading || (challenge.maxParticipants !== undefined && challenge.participants >= challenge.maxParticipants)}
              className="flex-1 bg-gradient-to-r from-green-500 to-blue-500 text-white py-3 px-4 rounded-lg font-semibold hover:from-green-600 hover:to-blue-600 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Joining...' : 'Join Challenge'}
            </button>
          )}

          {isActive && isParticipating && (
            <button
              onClick={handleLeave}
              disabled={isLoading}
              className="flex-1 bg-red-500 text-white py-3 px-4 rounded-lg font-semibold hover:bg-red-600 transition-all duration-300 disabled:opacity-50"
            >
              {isLoading ? 'Leaving...' : 'Leave Challenge'}
            </button>
          )}

          {onViewDetails && (
            <button
              onClick={() => onViewDetails(challenge.id)}
              className="flex-1 bg-gray-200 text-gray-800 py-3 px-4 rounded-lg font-semibold hover:bg-gray-300 transition-all duration-300"
            >
              View Details
            </button>
          )}
        </div>

        {/* Completion Badge */}
        {isCompleted && isParticipating && (
          <div className="mt-4 p-3 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-lg text-center">
            <span className="text-white font-bold">🏆 Challenge Completed!</span>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-6 py-3 bg-gray-50 border-t border-gray-200">
        <div className="flex items-center justify-between text-xs text-gray-600">
          <span>Created by {challenge.creator}</span>
          {challenge.verified && (
            <span className="flex items-center text-blue-600">
              <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                  clipRule="evenodd"
                />
              </svg>
              Verified
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChallengeCard;
