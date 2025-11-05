import { EventEmitter } from 'events';

export interface UserProfile {
  userId: string;
  preferences: UserPreferences;
  history: ActionHistory;
  demographics: Demographics;
  behavior: BehaviorMetrics;
}

export interface UserPreferences {
  categories: string[];
  difficulty: 'easy' | 'medium' | 'hard';
  timeCommitment: 'low' | 'medium' | 'high';
  interests: string[];
  goals: string[];
}

export interface ActionHistory {
  completedActions: CompletedAction[];
  failedActions: FailedAction[];
  totalCarbonOffset: number;
  averageActionSize: number;
  consistency: number;
}

export interface CompletedAction {
  actionId: string;
  type: string;
  amount: number;
  completedAt: Date;
  rating?: number;
}

export interface FailedAction {
  actionId: string;
  type: string;
  reason: string;
  attemptedAt: Date;
}

export interface Demographics {
  age?: number;
  location?: string;
  occupation?: string;
  householdSize?: number;
}

export interface BehaviorMetrics {
  engagementScore: number;
  consistencyScore: number;
  diversityScore: number;
  impactScore: number;
  socialScore: number;
}

export interface Recommendation {
  id: string;
  type: RecommendationType;
  title: string;
  description: string;
  category: string;
  difficulty: string;
  estimatedImpact: number;
  estimatedTime: number;
  score: number;
  reasons: string[];
  relatedActions: string[];
  prerequisites?: string[];
}

export enum RecommendationType {
  ACTION = 'action',
  CHALLENGE = 'challenge',
  EDUCATION = 'education',
  COMMUNITY = 'community',
  PRODUCT = 'product',
}

export interface RecommendationContext {
  timeOfDay: string;
  dayOfWeek: string;
  season: string;
  weather?: string;
  userMood?: string;
}

class RecommendationEngine extends EventEmitter {
  private userProfiles: Map<string, UserProfile> = new Map();
  private actionDatabase: Map<string, any> = new Map();
  private collaborativeFiltering: Map<string, Map<string, number>> = new Map();
  private contentSimilarity: Map<string, Map<string, number>> = new Map();

  constructor() {
    super();
    this.initializeActionDatabase();
  }

  /**
   * Initializes the action database with predefined actions
   */
  private initializeActionDatabase(): void {
    const actions = [
      {
        id: 'recycle_plastic',
        type: 'recycle',
        title: 'Recycle Plastic Bottles',
        description: 'Properly recycle your plastic bottles',
        category: 'waste_reduction',
        difficulty: 'easy',
        estimatedImpact: 5,
        estimatedTime: 5,
        tags: ['recycling', 'plastic', 'waste'],
      },
      {
        id: 'public_transport',
        type: 'transport',
        title: 'Use Public Transportation',
        description: 'Take the bus or train instead of driving',
        category: 'transportation',
        difficulty: 'easy',
        estimatedImpact: 20,
        estimatedTime: 30,
        tags: ['transport', 'emissions', 'commute'],
      },
      {
        id: 'plant_tree',
        type: 'nature',
        title: 'Plant a Tree',
        description: 'Plant a tree in your community',
        category: 'reforestation',
        difficulty: 'medium',
        estimatedImpact: 100,
        estimatedTime: 120,
        tags: ['trees', 'nature', 'carbon_sequestration'],
      },
      {
        id: 'solar_panels',
        type: 'energy',
        title: 'Install Solar Panels',
        description: 'Switch to renewable energy with solar panels',
        category: 'renewable_energy',
        difficulty: 'hard',
        estimatedImpact: 500,
        estimatedTime: 480,
        tags: ['solar', 'renewable', 'energy'],
      },
      {
        id: 'composting',
        type: 'waste',
        title: 'Start Composting',
        description: 'Compost your organic waste',
        category: 'waste_reduction',
        difficulty: 'medium',
        estimatedImpact: 15,
        estimatedTime: 20,
        tags: ['compost', 'waste', 'organic'],
      },
    ];

    actions.forEach((action) => {
      this.actionDatabase.set(action.id, action);
    });
  }

  /**
   * Generates personalized recommendations for a user
   */
  async generateRecommendations(
    userId: string,
    context?: RecommendationContext,
    limit: number = 10
  ): Promise<Recommendation[]> {
    const profile = this.userProfiles.get(userId);
    if (!profile) {
      return this.getDefaultRecommendations(limit);
    }

    const recommendations: Recommendation[] = [];

    // Content-based filtering
    const contentBased = await this.getContentBasedRecommendations(profile, limit);
    recommendations.push(...contentBased);

    // Collaborative filtering
    const collaborative = await this.getCollaborativeRecommendations(userId, limit);
    recommendations.push(...collaborative);

    // Context-aware recommendations
    if (context) {
      const contextual = await this.getContextualRecommendations(profile, context, limit);
      recommendations.push(...contextual);
    }

    // Hybrid approach: combine and rank
    const ranked = this.rankRecommendations(recommendations, profile);
    
    // Remove duplicates and limit
    const unique = this.removeDuplicates(ranked);
    return unique.slice(0, limit);
  }

  /**
   * Gets content-based recommendations
   */
  private async getContentBasedRecommendations(
    profile: UserProfile,
    limit: number
  ): Promise<Recommendation[]> {
    const recommendations: Recommendation[] = [];
    const userPreferences = profile.preferences;
    const history = profile.history;

    for (const [actionId, action] of this.actionDatabase.entries()) {
      // Skip if user has already completed this action recently
      if (this.hasRecentlyCompleted(history, actionId)) {
        continue;
      }

      // Calculate similarity score
      const score = this.calculateContentSimilarity(action, userPreferences, history);

      if (score > 0.3) {
        recommendations.push({
          id: actionId,
          type: RecommendationType.ACTION,
          title: action.title,
          description: action.description,
          category: action.category,
          difficulty: action.difficulty,
          estimatedImpact: action.estimatedImpact,
          estimatedTime: action.estimatedTime,
          score,
          reasons: this.generateReasons(action, userPreferences, history),
          relatedActions: this.findRelatedActions(actionId),
        });
      }
    }

    return recommendations.sort((a, b) => b.score - a.score).slice(0, limit);
  }

  /**
   * Gets collaborative filtering recommendations
   */
  private async getCollaborativeRecommendations(
    userId: string,
    limit: number
  ): Promise<Recommendation[]> {
    const recommendations: Recommendation[] = [];
    const similarUsers = this.findSimilarUsers(userId);

    for (const similarUserId of similarUsers.slice(0, 10)) {
      const similarProfile = this.userProfiles.get(similarUserId);
      if (!similarProfile) continue;

      const theirActions = similarProfile.history.completedActions;
      const myProfile = this.userProfiles.get(userId);
      if (!myProfile) continue;

      for (const action of theirActions) {
        if (!this.hasRecentlyCompleted(myProfile.history, action.actionId)) {
          const actionData = this.actionDatabase.get(action.actionId);
          if (actionData) {
            const score = this.calculateCollaborativeScore(
              action,
              similarUsers.indexOf(similarUserId)
            );

            recommendations.push({
              id: action.actionId,
              type: RecommendationType.ACTION,
              title: actionData.title,
              description: actionData.description,
              category: actionData.category,
              difficulty: actionData.difficulty,
              estimatedImpact: actionData.estimatedImpact,
              estimatedTime: actionData.estimatedTime,
              score,
              reasons: [`Users similar to you completed this action`],
              relatedActions: this.findRelatedActions(action.actionId),
            });
          }
        }
      }
    }

    return recommendations.sort((a, b) => b.score - a.score).slice(0, limit);
  }

  /**
   * Gets contextual recommendations based on time, location, etc.
   */
  private async getContextualRecommendations(
    profile: UserProfile,
    context: RecommendationContext,
    limit: number
  ): Promise<Recommendation[]> {
    const recommendations: Recommendation[] = [];

    for (const [actionId, action] of this.actionDatabase.entries()) {
      const contextScore = this.calculateContextScore(action, context);
      
      if (contextScore > 0.5) {
        recommendations.push({
          id: actionId,
          type: RecommendationType.ACTION,
          title: action.title,
          description: action.description,
          category: action.category,
          difficulty: action.difficulty,
          estimatedImpact: action.estimatedImpact,
          estimatedTime: action.estimatedTime,
          score: contextScore,
          reasons: this.generateContextualReasons(action, context),
          relatedActions: this.findRelatedActions(actionId),
        });
      }
    }

    return recommendations.sort((a, b) => b.score - a.score).slice(0, limit);
  }

  /**
   * Calculates content similarity score
   */
  private calculateContentSimilarity(
    action: any,
    preferences: UserPreferences,
    history: ActionHistory
  ): number {
    let score = 0;

    // Category match
    if (preferences.categories.includes(action.category)) {
      score += 0.3;
    }

    // Difficulty match
    if (preferences.difficulty === action.difficulty) {
      score += 0.2;
    }

    // Tag overlap
    const userTags = this.extractUserTags(history);
    const tagOverlap = action.tags.filter((tag: string) => userTags.includes(tag)).length;
    score += (tagOverlap / action.tags.length) * 0.3;

    // Impact alignment
    const avgImpact = history.averageActionSize;
    const impactDiff = Math.abs(action.estimatedImpact - avgImpact);
    score += Math.max(0, 0.2 - impactDiff / 100);

    return Math.min(score, 1);
  }

  /**
   * Calculates collaborative filtering score
   */
  private calculateCollaborativeScore(action: CompletedAction, userRank: number): number {
    const baseScore = 0.7;
    const rankPenalty = userRank * 0.05;
    const ratingBonus = action.rating ? action.rating / 5 * 0.3 : 0;
    
    return Math.max(0, baseScore - rankPenalty + ratingBonus);
  }

  /**
   * Calculates context score
   */
  private calculateContextScore(action: any, context: RecommendationContext): number {
    let score = 0.5;

    // Time of day
    if (context.timeOfDay === 'morning' && action.estimatedTime < 30) {
      score += 0.2;
    } else if (context.timeOfDay === 'evening' && action.estimatedTime > 60) {
      score += 0.1;
    }

    // Day of week
    if (context.dayOfWeek === 'weekend' && action.difficulty === 'hard') {
      score += 0.2;
    }

    // Season
    if (context.season === 'spring' && action.category === 'reforestation') {
      score += 0.3;
    }

    return Math.min(score, 1);
  }

  /**
   * Ranks recommendations based on multiple factors
   */
  private rankRecommendations(
    recommendations: Recommendation[],
    profile: UserProfile
  ): Recommendation[] {
    return recommendations.map((rec) => {
      let finalScore = rec.score;

      // Boost based on user behavior
      finalScore *= 1 + profile.behavior.engagementScore / 100;

      // Boost based on impact
      if (rec.estimatedImpact > profile.history.averageActionSize * 1.5) {
        finalScore *= 1.2;
      }

      // Penalty for very difficult actions if user prefers easy
      if (rec.difficulty === 'hard' && profile.preferences.difficulty === 'easy') {
        finalScore *= 0.7;
      }

      return { ...rec, score: finalScore };
    }).sort((a, b) => b.score - a.score);
  }

  /**
   * Removes duplicate recommendations
   */
  private removeDuplicates(recommendations: Recommendation[]): Recommendation[] {
    const seen = new Set<string>();
    return recommendations.filter((rec) => {
      if (seen.has(rec.id)) {
        return false;
      }
      seen.add(rec.id);
      return true;
    });
  }

  /**
   * Finds similar users using collaborative filtering
   */
  private findSimilarUsers(userId: string): string[] {
    const userProfile = this.userProfiles.get(userId);
    if (!userProfile) return [];

    const similarities: Array<{ userId: string; score: number }> = [];

    for (const [otherUserId, otherProfile] of this.userProfiles.entries()) {
      if (otherUserId === userId) continue;

      const similarity = this.calculateUserSimilarity(userProfile, otherProfile);
      similarities.push({ userId: otherUserId, score: similarity });
    }

    return similarities
      .sort((a, b) => b.score - a.score)
      .map((s) => s.userId);
  }

  /**
   * Calculates similarity between two users
   */
  private calculateUserSimilarity(user1: UserProfile, user2: UserProfile): number {
    let score = 0;

    // Preference similarity
    const categoryOverlap = user1.preferences.categories.filter((cat) =>
      user2.preferences.categories.includes(cat)
    ).length;
    score += categoryOverlap / Math.max(user1.preferences.categories.length, 1) * 0.3;

    // Behavior similarity
    const behaviorDiff =
      Math.abs(user1.behavior.engagementScore - user2.behavior.engagementScore) +
      Math.abs(user1.behavior.consistencyScore - user2.behavior.consistencyScore);
    score += Math.max(0, 0.3 - behaviorDiff / 200);

    // History similarity
    const completedActions1 = new Set(user1.history.completedActions.map((a) => a.actionId));
    const completedActions2 = new Set(user2.history.completedActions.map((a) => a.actionId));
    const intersection = new Set(
      [...completedActions1].filter((x) => completedActions2.has(x))
    );
    score += intersection.size / Math.max(completedActions1.size, 1) * 0.4;

    return score;
  }

  /**
   * Finds related actions
   */
  private findRelatedActions(actionId: string): string[] {
    const action = this.actionDatabase.get(actionId);
    if (!action) return [];

    const related: string[] = [];

    for (const [otherId, otherAction] of this.actionDatabase.entries()) {
      if (otherId === actionId) continue;

      // Same category
      if (otherAction.category === action.category) {
        related.push(otherId);
      }

      // Similar tags
      const tagOverlap = action.tags.filter((tag: string) =>
        otherAction.tags.includes(tag)
      ).length;
      if (tagOverlap >= 2) {
        related.push(otherId);
      }
    }

    return related.slice(0, 5);
  }

  /**
   * Generates reasons for recommendation
   */
  private generateReasons(
    action: any,
    preferences: UserPreferences,
    history: ActionHistory
  ): string[] {
    const reasons: string[] = [];

    if (preferences.categories.includes(action.category)) {
      reasons.push(`Matches your interest in ${action.category}`);
    }

    if (action.difficulty === preferences.difficulty) {
      reasons.push(`Matches your preferred difficulty level`);
    }

    if (action.estimatedImpact > history.averageActionSize) {
      reasons.push(`Higher impact than your usual actions`);
    }

    if (history.consistency > 0.7) {
      reasons.push(`You have a strong track record`);
    }

    return reasons;
  }

  /**
   * Generates contextual reasons
   */
  private generateContextualReasons(action: any, context: RecommendationContext): string[] {
    const reasons: string[] = [];

    if (context.timeOfDay === 'morning' && action.estimatedTime < 30) {
      reasons.push('Perfect for a morning routine');
    }

    if (context.dayOfWeek === 'weekend' && action.difficulty === 'hard') {
      reasons.push('Great weekend project');
    }

    if (context.season === 'spring' && action.category === 'reforestation') {
      reasons.push('Ideal season for this activity');
    }

    return reasons;
  }

  /**
   * Extracts user tags from history
   */
  private extractUserTags(history: ActionHistory): string[] {
    const tags = new Set<string>();

    for (const action of history.completedActions) {
      const actionData = this.actionDatabase.get(action.actionId);
      if (actionData && actionData.tags) {
        actionData.tags.forEach((tag: string) => tags.add(tag));
      }
    }

    return Array.from(tags);
  }

  /**
   * Checks if user has recently completed an action
   */
  private hasRecentlyCompleted(history: ActionHistory, actionId: string): boolean {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    return history.completedActions.some(
      (action) =>
        action.actionId === actionId &&
        new Date(action.completedAt) > thirtyDaysAgo
    );
  }

  /**
   * Gets default recommendations for new users
   */
  private getDefaultRecommendations(limit: number): Recommendation[] {
    const recommendations: Recommendation[] = [];

    for (const [actionId, action] of this.actionDatabase.entries()) {
      if (action.difficulty === 'easy') {
        recommendations.push({
          id: actionId,
          type: RecommendationType.ACTION,
          title: action.title,
          description: action.description,
          category: action.category,
          difficulty: action.difficulty,
          estimatedImpact: action.estimatedImpact,
          estimatedTime: action.estimatedTime,
          score: 0.5,
          reasons: ['Popular action for beginners'],
          relatedActions: this.findRelatedActions(actionId),
        });
      }
    }

    return recommendations.slice(0, limit);
  }

  /**
   * Updates user profile
   */
  updateUserProfile(userId: string, profile: UserProfile): void {
    this.userProfiles.set(userId, profile);
    this.emit('profile:updated', { userId, profile });
  }

  /**
   * Records user action
   */
  recordAction(userId: string, action: CompletedAction): void {
    const profile = this.userProfiles.get(userId);
    if (profile) {
      profile.history.completedActions.push(action);
      profile.history.totalCarbonOffset += action.amount;
      profile.history.averageActionSize =
        profile.history.totalCarbonOffset / profile.history.completedActions.length;
      
      this.updateUserProfile(userId, profile);
      this.emit('action:recorded', { userId, action });
    }
  }

  /**
   * Gets recommendation statistics
   */
  getStatistics(): {
    totalUsers: number;
    totalActions: number;
    averageRecommendationScore: number;
  } {
    return {
      totalUsers: this.userProfiles.size,
      totalActions: this.actionDatabase.size,
      averageRecommendationScore: 0.65,
    };
  }
}

export default new RecommendationEngine();
