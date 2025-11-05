// User Types
export interface User {
  id: string;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  walletAddress?: string;
  avatar?: string;
  bio?: string;
  location?: string;
  website?: string;
  socialLinks?: SocialLinks;
  stats: UserStats;
  preferences: UserPreferences;
  createdAt: Date;
  updatedAt: Date;
  lastActive: Date;
  verified: boolean;
  role: UserRole;
}

export interface SocialLinks {
  twitter?: string;
  linkedin?: string;
  github?: string;
  instagram?: string;
}

export interface UserStats {
  totalActions: number;
  totalCarbonOffset: number;
  totalRewards: number;
  totalNFTs: number;
  challengesCompleted: number;
  rank: number;
  level: number;
  experience: number;
  streak: number;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'auto';
  language: string;
  currency: string;
  notifications: NotificationPreferences;
  privacy: PrivacySettings;
}

export interface NotificationPreferences {
  email: boolean;
  push: boolean;
  sms: boolean;
  achievements: boolean;
  challenges: boolean;
  marketplace: boolean;
  rewards: boolean;
}

export interface PrivacySettings {
  profileVisibility: 'public' | 'private' | 'friends';
  showStats: boolean;
  showActivity: boolean;
  showNFTs: boolean;
}

export enum UserRole {
  USER = 'user',
  MODERATOR = 'moderator',
  ADMIN = 'admin',
  VERIFIER = 'verifier',
}

// Carbon Action Types
export interface CarbonAction {
  id: string;
  userId: string;
  type: ActionType;
  amount: number;
  description: string;
  location?: string;
  proof?: string;
  metadata?: Record<string, any>;
  status: ActionStatus;
  verifiedBy?: string;
  verifiedAt?: Date;
  rewardAmount: number;
  createdAt: Date;
  updatedAt: Date;
}

export enum ActionType {
  RECYCLE = 'recycle',
  PUBLIC_TRANSPORT = 'public_transport',
  PLANT_TREE = 'plant_tree',
  RENEWABLE_ENERGY = 'renewable_energy',
  REDUCE_WASTE = 'reduce_waste',
  WATER_CONSERVATION = 'water_conservation',
  ENERGY_EFFICIENCY = 'energy_efficiency',
  SUSTAINABLE_FOOD = 'sustainable_food',
  CARBON_OFFSET = 'carbon_offset',
  EDUCATION = 'education',
}

export enum ActionStatus {
  PENDING = 'pending',
  VERIFIED = 'verified',
  REJECTED = 'rejected',
  EXPIRED = 'expired',
}

// NFT Types
export interface NFT {
  id: string;
  tokenId: number;
  name: string;
  description: string;
  image: string;
  carbonOffset: number;
  owner: string;
  creator: string;
  status: NFTStatus;
  price?: number;
  currency?: string;
  priceUSD?: number;
  lastSalePrice?: number;
  attributes?: NFTAttribute[];
  metadata?: NFTMetadata;
  rarity?: string;
  verified: boolean;
  isFractional: boolean;
  views?: number;
  likes?: number;
  mintedAt: Date;
  listedAt?: Date;
  soldAt?: Date;
}

export interface NFTAttribute {
  trait_type: string;
  value: string | number;
  display_type?: string;
}

export interface NFTMetadata {
  external_url?: string;
  animation_url?: string;
  background_color?: string;
  properties?: Record<string, any>;
}

export enum NFTStatus {
  MINTED = 'minted',
  LISTED = 'listed',
  SOLD = 'sold',
  TRANSFERRED = 'transferred',
  BURNED = 'burned',
}

// Challenge Types
export interface Challenge {
  id: string;
  title: string;
  description: string;
  type: ChallengeType;
  status: ChallengeStatus;
  creator: string;
  startDate: Date;
  endDate: Date;
  targetAmount: number;
  currentAmount: number;
  participants: number;
  maxParticipants?: number;
  rewardAmount: number;
  rewardType: 'tokens' | 'nft' | 'badge';
  requirements?: ChallengeRequirement[];
  leaderboard?: LeaderboardEntry[];
  verified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ChallengeRequirement {
  type: string;
  value: number;
  description: string;
}

export interface LeaderboardEntry {
  userId: string;
  username: string;
  avatar?: string;
  amount: number;
  rank: number;
  reward?: number;
}

export enum ChallengeType {
  DAILY = 'daily',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
  SPECIAL = 'special',
  COMMUNITY = 'community',
}

export enum ChallengeStatus {
  UPCOMING = 'upcoming',
  ACTIVE = 'active',
  COMPLETED = 'completed',
  EXPIRED = 'expired',
  CANCELLED = 'cancelled',
}

// Marketplace Types
export interface MarketplaceListing {
  id: string;
  nftId: string;
  nft: NFT;
  seller: string;
  price: number;
  currency: string;
  priceUSD: number;
  status: ListingStatus;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export enum ListingStatus {
  ACTIVE = 'active',
  SOLD = 'sold',
  CANCELLED = 'cancelled',
  EXPIRED = 'expired',
}

export interface MarketplaceOrder {
  id: string;
  listingId: string;
  buyer: string;
  seller: string;
  nftId: string;
  price: number;
  currency: string;
  status: OrderStatus;
  transactionHash?: string;
  createdAt: Date;
  completedAt?: Date;
}

export enum OrderStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

// Transaction Types
export interface Transaction {
  id: string;
  hash: string;
  from: string;
  to: string;
  type: TransactionType;
  amount: number;
  currency: string;
  status: TransactionStatus;
  blockNumber?: number;
  gasUsed?: number;
  gasPrice?: number;
  metadata?: Record<string, any>;
  createdAt: Date;
  confirmedAt?: Date;
}

export enum TransactionType {
  TRANSFER = 'transfer',
  MINT = 'mint',
  BURN = 'burn',
  STAKE = 'stake',
  UNSTAKE = 'unstake',
  REWARD = 'reward',
  PURCHASE = 'purchase',
  SALE = 'sale',
}

export enum TransactionStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  FAILED = 'failed',
}

// Staking Types
export interface StakingPool {
  id: number;
  name: string;
  lockPeriod: number;
  rewardMultiplier: number;
  totalStaked: number;
  rewardPerSecond: number;
  apy: number;
  minStake: number;
  maxStake: number;
}

export interface Stake {
  id: string;
  userId: string;
  poolId: number;
  amount: number;
  startTime: Date;
  endTime: Date;
  pendingRewards: number;
  claimedRewards: number;
  status: StakeStatus;
}

export enum StakeStatus {
  ACTIVE = 'active',
  COMPLETED = 'completed',
  WITHDRAWN = 'withdrawn',
}

// Notification Types
export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, any>;
  actionUrl?: string;
  read: boolean;
  createdAt: Date;
}

export enum NotificationType {
  ACHIEVEMENT = 'achievement',
  REWARD = 'reward',
  CHALLENGE = 'challenge',
  NFT = 'nft',
  TRANSACTION = 'transaction',
  SOCIAL = 'social',
  SYSTEM = 'system',
}

// Achievement Types
export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: AchievementCategory;
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
  requirement: AchievementRequirement;
  reward: AchievementReward;
  unlockedBy?: string[];
  unlockedAt?: Date;
}

export interface AchievementRequirement {
  type: string;
  value: number;
  description: string;
}

export interface AchievementReward {
  type: 'tokens' | 'nft' | 'badge' | 'experience';
  amount: number;
  description: string;
}

export enum AchievementCategory {
  CARBON_OFFSET = 'carbon_offset',
  CHALLENGES = 'challenges',
  SOCIAL = 'social',
  COLLECTION = 'collection',
  SPECIAL = 'special',
}

// Analytics Types
export interface AnalyticsData {
  totalUsers: number;
  activeUsers: number;
  totalCarbonOffset: number;
  totalTransactions: number;
  totalRewardsDistributed: number;
  averageEngagement: number;
  growthRate: number;
  chartData: ChartData[];
}

export interface ChartData {
  date: string;
  value: number;
  label?: string;
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
  message?: string;
  metadata?: ResponseMetadata;
}

export interface ApiError {
  code: string;
  message: string;
  details?: any;
}

export interface ResponseMetadata {
  page?: number;
  limit?: number;
  total?: number;
  hasMore?: boolean;
}

export interface PaginatedResponse<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

// Form Types
export interface LoginForm {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterForm {
  email: string;
  password: string;
  confirmPassword: string;
  username: string;
  firstName: string;
  lastName: string;
  agreeToTerms: boolean;
}

export interface ProfileUpdateForm {
  firstName?: string;
  lastName?: string;
  bio?: string;
  location?: string;
  website?: string;
  avatar?: File;
}

export interface ActionSubmitForm {
  type: ActionType;
  amount: number;
  description: string;
  location?: string;
  proof?: File;
}

export interface ChallengeCreateForm {
  title: string;
  description: string;
  type: ChallengeType;
  startDate: Date;
  endDate: Date;
  targetAmount: number;
  rewardAmount: number;
  maxParticipants?: number;
}

export interface NFTCreateForm {
  name: string;
  description: string;
  image: File;
  carbonOffset: number;
  attributes?: NFTAttribute[];
}

export interface ListingCreateForm {
  nftId: string;
  price: number;
  currency: string;
  duration: number;
}

// Filter and Sort Types
export interface FilterOptions {
  search?: string;
  type?: string;
  status?: string;
  minPrice?: number;
  maxPrice?: number;
  minCarbonOffset?: number;
  maxCarbonOffset?: number;
  verified?: boolean;
  dateFrom?: Date;
  dateTo?: Date;
}

export interface SortOptions {
  field: string;
  order: 'asc' | 'desc';
}

export interface PaginationOptions {
  page: number;
  limit: number;
}

// WebSocket Types
export interface WebSocketMessage {
  type: string;
  data: any;
  timestamp: Date;
}

export interface WebSocketEvent {
  event: string;
  payload: any;
}

// Error Types
export class AppError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500,
    public details?: any
  ) {
    super(message);
    this.name = 'AppError';
  }
}

// Utility Types
export type Nullable<T> = T | null;
export type Optional<T> = T | undefined;
export type AsyncFunction<T = void> = () => Promise<T>;
export type Callback<T = void> = (data: T) => void;
export type ErrorCallback = (error: Error) => void;

// State Types
export interface AppState {
  user: Nullable<User>;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: Nullable<string>;
}

export interface Web3State {
  account: Nullable<string>;
  chainId: Nullable<number>;
  isConnected: boolean;
  provider: any;
  signer: any;
}

export interface UIState {
  theme: 'light' | 'dark';
  sidebarOpen: boolean;
  modalOpen: boolean;
  notifications: Notification[];
}

export default {
  User,
  CarbonAction,
  NFT,
  Challenge,
  MarketplaceListing,
  Transaction,
  StakingPool,
  Notification,
  Achievement,
};
