export enum ActionType {
  PublicTransit = 0,
  Cycling = 1,
  RenewableEnergy = 2,
  Recycling = 3,
  PlantBasedMeals = 4,
  EnergyConservation = 5,
  WaterConservation = 6,
  TreePlanting = 7
}

export enum ProjectType {
  Reforestation = 0,
  RenewableEnergy = 1,
  OceanCleanup = 2,
  SoilCarbon = 3,
  DirectAirCapture = 4,
  Biodiversity = 5,
  WasteManagement = 6,
  SustainableAgriculture = 7
}

export enum VerificationStatus {
  Pending = 0,
  Verified = 1,
  Active = 2,
  Completed = 3,
  Disputed = 4
}

export enum OrderStatus {
  Active = 0,
  Filled = 1,
  Cancelled = 2,
  Expired = 3
}

export enum OrderType {
  Market = 0,
  Limit = 1,
  Bulk = 2
}

export enum ChallengeType {
  DailySteps = 0,
  WeeklyTransit = 1,
  MonthlyCarbon = 2,
  TeamCompetition = 3,
  CorporateChallenge = 4,
  CommunityGoal = 5,
  SeasonalEvent = 6,
  MilestoneRace = 7,
  StreakChallenge = 8,
  ImpactMarathon = 9
}

export enum DeviceType {
  SmartHome = 0,
  EVCharger = 1,
  TransitCard = 2,
  SmartMeter = 3,
  FitnessTracker = 4,
  SolarPanel = 5,
  SmartThermostat = 6,
  WaterMeter = 7
}

export interface User {
  id: string;
  walletAddress: string;
  email?: string;
  username?: string;
  connectedDevices: Device[];
  carbonActions: string[]; // Action IDs
  ownedNFTs: string[]; // NFT token IDs
  challenges: string[]; // Challenge IDs
  totalCarbonReduced: number;
  tokenBalance: number;
  createdAt: Date;
  updatedAt: Date;
  profile: UserProfile;
  settings: UserSettings;
}

export interface UserProfile {
  displayName?: string;
  avatar?: string;
  bio?: string;
  location?: string;
  carbonGoal?: number;
  publicProfile: boolean;
}

export interface UserSettings {
  notifications: NotificationSettings;
  privacy: PrivacySettings;
  preferences: UserPreferences;
}

export interface NotificationSettings {
  email: boolean;
  push: boolean;
  rewards: boolean;
  challenges: boolean;
  marketplace: boolean;
}

export interface PrivacySettings {
  showProfile: boolean;
  showStats: boolean;
  showLeaderboard: boolean;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'auto';
  language: string;
  currency: string;
  units: 'metric' | 'imperial';
}

export interface Device {
  id: string;
  userId: string;
  type: DeviceType;
  name: string;
  manufacturer?: string;
  model?: string;
  credentials: Record<string, any>;
  isActive: boolean;
  lastSync: Date;
  connectedAt: Date;
  metadata: Record<string, any>;
}

export interface CarbonAction {
  id: string;
  userId: string;
  type: ActionType;
  timestamp: Date;
  carbonReduced: number; // kg CO2
  verificationSource: string;
  verified: boolean;
  verificationDetails: VerificationDetails;
  rewardAmount: number;
  transactionHash?: string;
  metadata: ActionMetadata;
  createdAt: Date;
}

export interface VerificationDetails {
  method: 'iot' | 'manual' | 'ai' | 'satellite' | 'third-party';
  confidence: number; // 0-100
  verifiedAt?: Date;
  verifierId?: string;
  evidence: string[];
  notes?: string;
}

export interface ActionMetadata {
  distance?: number;
  duration?: number;
  location?: GeoLocation;
  deviceId?: string;
  temperature?: number;
  energyAmount?: number;
  [key: string]: any;
}

export interface GeoLocation {
  latitude: number;
  longitude: number;
  address?: string;
  city?: string;
  country?: string;
}

export interface CarbonCreditNFT {
  tokenId: string;
  projectId: string;
  owner: string;
  metadata: NFTMetadata;
  dynamicAttributes: DynamicAttributes;
  retired: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface NFTMetadata {
  location: string;
  verificationDate: Date;
  offsetAmount: number; // tons CO2
  projectType: ProjectType;
  verificationDocuments: string[];
  description?: string;
  imageUrl?: string;
}

export interface DynamicAttributes {
  currentProgress: number; // 0-10000 (percentage * 100)
  impactScore: number; // 0-1000
  verificationCount: number;
  visualTier: 'bronze' | 'silver' | 'gold' | 'platinum';
}

export interface Project {
  id: string;
  name: string;
  description: string;
  type: ProjectType;
  location: GeoLocation;
  totalOffset: number; // tons CO2
  verificationStatus: VerificationStatus;
  satelliteData: SatelliteVerification[];
  nftsMinted: string[];
  fundingGoal?: number;
  fundingRaised?: number;
  startDate: Date;
  endDate?: Date;
  milestones: ProjectMilestone[];
  images: string[];
  documents: string[];
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface SatelliteVerification {
  id: string;
  projectId: string;
  provider: string;
  imageUrl: string;
  analysisResults: AnalysisResults;
  verifiedAt: Date;
  nextVerification?: Date;
}

export interface AnalysisResults {
  forestCoverChange?: number;
  vegetationIndex?: number;
  carbonSequestration?: number;
  anomaliesDetected: boolean;
  confidence: number;
  details: Record<string, any>;
}

export interface ProjectMilestone {
  id: string;
  title: string;
  description: string;
  targetDate: Date;
  completedDate?: Date;
  status: 'pending' | 'in-progress' | 'completed' | 'delayed';
  verificationRequired: boolean;
}

export interface Challenge {
  id: string;
  name: string;
  description: string;
  type: ChallengeType;
  goal: number;
  duration: DateRange;
  participants: string[]; // User IDs
  leaderboard: LeaderboardEntry[];
  bonusReward: number;
  rules: ChallengeRules;
  status: 'upcoming' | 'active' | 'completed' | 'cancelled';
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface DateRange {
  start: Date;
  end: Date;
}

export interface LeaderboardEntry {
  userId: string;
  username: string;
  avatar?: string;
  score: number;
  rank: number;
  carbonReduced: number;
  actionsCompleted: number;
  lastUpdate: Date;
}

export interface ChallengeRules {
  minParticipants?: number;
  maxParticipants?: number;
  eligibilityCriteria?: string[];
  scoringMethod: 'carbon' | 'actions' | 'points' | 'custom';
  allowTeams: boolean;
  publicLeaderboard: boolean;
}

export interface MarketOrder {
  id: string;
  orderId: string; // Blockchain order ID
  nftId: string;
  orderType: OrderType;
  price: number;
  quantity: number;
  seller: string;
  buyer?: string;
  status: OrderStatus;
  timestamp: Date;
  expiresAt?: Date;
  filledAt?: Date;
  transactionHash?: string;
}

export interface PredictionRequest {
  activity: Activity;
  context: PredictionContext;
}

export interface Activity {
  type: ActionType;
  distance?: number;
  duration?: number;
  energyAmount?: number;
  participants?: number;
  [key: string]: any;
}

export interface PredictionContext {
  location: GeoLocation;
  timeOfDay: Date;
  weather?: WeatherData;
  userHistory?: UserHistory;
}

export interface WeatherData {
  temperature: number;
  conditions: string;
  windSpeed?: number;
  humidity?: number;
}

export interface UserHistory {
  averageCarbonPerDay: number;
  preferredActions: ActionType[];
  totalActions: number;
}

export interface PredictionResult {
  estimatedCarbonReduction: number; // kg CO2
  confidence: number; // 0-100
  alternatives: Alternative[];
  equivalents: CarbonEquivalent[];
  factors: PredictionFactor[];
  responseTime: number; // milliseconds
}

export interface Alternative {
  activity: Activity;
  carbonReduction: number;
  improvement: number; // percentage
  feasibility: number; // 0-100
}

export interface CarbonEquivalent {
  type: 'trees' | 'car-miles' | 'homes-powered' | 'flights' | 'meals';
  value: number;
  description: string;
}

export interface PredictionFactor {
  name: string;
  impact: number; // -100 to 100
  description: string;
}

export interface VerificationResult {
  verified: boolean;
  confidence: number;
  carbonReduced: number;
  method: string;
  timestamp: Date;
  evidence: string[];
  issues?: string[];
}

export interface DeviceData {
  deviceId: string;
  timestamp: Date;
  dataType: string;
  values: Record<string, any>;
  rawData?: any;
}

export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: APIError;
  metadata?: ResponseMetadata;
}

export interface APIError {
  code: string;
  message: string;
  details?: any;
}

export interface ResponseMetadata {
  timestamp: Date;
  requestId: string;
  processingTime: number;
  pagination?: PaginationInfo;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

export interface WebSocketMessage {
  type: 'leaderboard' | 'reward' | 'marketplace' | 'notification';
  payload: any;
  timestamp: Date;
}

export interface RewardNotification {
  userId: string;
  amount: number;
  carbonReduced: number;
  actionType: ActionType;
  transactionHash: string;
}

export interface MarketplaceUpdate {
  orderId: string;
  type: 'created' | 'filled' | 'cancelled' | 'price-change';
  data: any;
}
