# Design Document

## Overview

The Climate Action Blockchain Platform MVP is a full-stack decentralized application consisting of:
- Smart contracts (Solidity) for token rewards, NFT carbon credits, and marketplace
- Backend services (Node.js/TypeScript) for IoT integration, AI verification, and API
- Frontend application (React/TypeScript) for user dashboard and marketplace interface
- Blockchain infrastructure using Ethereum-compatible network (Polygon for lower fees)

## Architecture

### System Components

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend (React)                         │
│  - Impact Dashboard  - Marketplace UI  - Challenge System   │
└────────────────────┬────────────────────────────────────────┘
                     │
                     │ REST API / WebSocket
                     │
┌────────────────────▼────────────────────────────────────────┐
│                Backend Services (Node.js)                    │
│  - Verification Service  - IoT Integration  - AI Engine     │
└────────────────────┬────────────────────────────────────────┘
                     │
        ┌────────────┼────────────┐
        │            │            │
┌───────▼──────┐ ┌──▼─────┐ ┌───▼──────────┐
│  Blockchain  │ │Database│ │External APIs │
│ (Polygon)    │ │(MongoDB)│ │(IoT/Satellite)│
└──────────────┘ └────────┘ └──────────────┘
```

## Components and Interfaces

### 1. Smart Contracts

#### CarbonActionToken (ERC-20)
- Token for rewarding verified carbon actions
- Functions: `mint()`, `transfer()`, `balanceOf()`
- Reward calculation based on CO2 reduction

#### CarbonCreditNFT (ERC-721)
- NFT representing carbon offset projects
- Dynamic metadata with project verification status
- Functions: `mint()`, `retire()`, `updateMetadata()`
- Fractional ownership through ERC-1155 wrapper

#### RewardEngine (Smart Contract)
- Distributes tokens for verified actions
- Maintains reward pool and calculation logic
- Functions: `distributeReward()`, `calculateReward()`, `getRewardPool()`

#### Marketplace (Smart Contract)
- P2P trading of carbon credit NFTs
- Order book with market/limit orders
- Functions: `createOrder()`, `fillOrder()`, `cancelOrder()`
- 2.5% platform fee

### 2. Backend Services

#### Verification Service
```typescript
interface VerificationService {
  verifyAction(actionData: ActionData): Promise<VerificationResult>;
  calculateCarbonImpact(action: CarbonAction): number;
  preventDuplicates(action: CarbonAction): boolean;
  predictImpact(plannedActivity: Activity): PredictionResult;
}
```

#### IoT Integration Service
```typescript
interface IoTIntegrationService {
  connectDevice(deviceType: DeviceType, credentials: any): Promise<void>;
  fetchDeviceData(deviceId: string): Promise<DeviceData>;
  supportedDevices: DeviceType[]; // 5+ types
}
```

#### AI Engine
```typescript
interface AIEngine {
  predictCarbonImpact(activity: Activity, context: Context): Prediction;
  verifySatelliteImagery(projectId: string): Promise<VerificationReport>;
  detectAnomalies(project: Project): Promise<Alert[]>;
}
```

#### API Layer
- RESTful endpoints for user actions, marketplace, challenges
- WebSocket for real-time updates (leaderboards, prices)
- Authentication using JWT

### 3. Frontend Application

#### Impact Dashboard
- Real-time carbon reduction metrics
- Interactive charts (Chart.js/D3.js)
- Goal tracking and progress indicators
- Comparison with averages

#### Marketplace Interface
- NFT browsing and filtering
- Order book display
- Trading interface (market/limit orders)
- Transaction history

#### Challenge System
- Challenge creation and management
- Real-time leaderboards
- Social sharing functionality
- Reward distribution UI

## Data Models

### User
```typescript
interface User {
  id: string;
  walletAddress: string;
  connectedDevices: Device[];
  carbonActions: CarbonAction[];
  ownedNFTs: string[]; // NFT token IDs
  challenges: Challenge[];
  totalCarbonReduced: number;
  tokenBalance: number;
}
```

### CarbonAction
```typescript
interface CarbonAction {
  id: string;
  userId: string;
  type: ActionType; // 8 types
  timestamp: Date;
  carbonReduced: number; // kg CO2
  verificationSource: string;
  verified: boolean;
  rewardAmount: number;
  transactionHash: string;
}
```

### CarbonCreditNFT
```typescript
interface CarbonCreditNFT {
  tokenId: string;
  projectId: string;
  metadata: {
    location: string;
    verificationDate: Date;
    offsetAmount: number; // tons
    projectType: string;
    visualAttributes: DynamicAttributes;
  };
  owner: string;
  fractionalOwners?: FractionalOwnership[];
  retired: boolean;
}
```

### Project
```typescript
interface Project {
  id: string;
  name: string;
  type: ProjectType;
  location: GeoLocation;
  totalOffset: number;
  verificationStatus: VerificationStatus;
  satelliteData: SatelliteVerification[];
  nftsMinted: string[];
}
```

### Challenge
```typescript
interface Challenge {
  id: string;
  name: string;
  type: ChallengeType; // 10 types
  goal: number;
  duration: DateRange;
  participants: string[];
  leaderboard: LeaderboardEntry[];
  bonusReward: number;
}
```

### MarketOrder
```typescript
interface MarketOrder {
  id: string;
  nftId: string;
  orderType: 'market' | 'limit' | 'bulk';
  price: number;
  quantity: number; // fractional support
  seller: string;
  buyer?: string;
  status: OrderStatus;
  timestamp: Date;
}
```

## Error Handling

### Smart Contract Errors
- Revert on insufficient balance
- Revert on unauthorized access
- Emit events for all state changes
- Gas optimization to prevent out-of-gas errors

### Backend Service Errors
- Retry logic for IoT device connections (3 attempts)
- Fallback to cached data if external APIs fail
- Queue system for failed verifications
- Rate limiting on API endpoints

### Frontend Error Handling
- User-friendly error messages
- Retry mechanisms for failed transactions
- Loading states and progress indicators
- Offline mode with sync when reconnected

## Testing Strategy

### Smart Contract Testing
- Unit tests for all contract functions using Hardhat
- Integration tests for contract interactions
- Gas optimization tests
- Security audit checklist (reentrancy, overflow, access control)

### Backend Testing
- Unit tests for verification logic
- Integration tests for IoT connections
- Mock external APIs for consistent testing
- Load testing for concurrent users

### Frontend Testing
- Component tests using React Testing Library
- E2E tests for critical user flows (Cypress)
- Accessibility testing (WCAG compliance)
- Cross-browser compatibility

### End-to-End Testing
- Complete user journey: action → verification → reward → marketplace
- Challenge participation and completion
- NFT minting and trading
- Satellite verification workflow

## Security Considerations

- Smart contract audits before deployment
- Secure key management (hardware wallets recommended)
- API rate limiting and DDoS protection
- Input validation on all user inputs
- HTTPS/WSS for all communications
- Regular security updates for dependencies

## Performance Optimization

- Blockchain: Use Polygon for lower gas fees and faster transactions
- Backend: Redis caching for frequently accessed data
- Frontend: Code splitting and lazy loading
- Database: Indexed queries for common lookups
- CDN for static assets

## Deployment Strategy

- Smart contracts deployed to Polygon testnet first
- Backend services containerized with Docker
- Frontend hosted on Vercel/Netlify
- MongoDB Atlas for database
- CI/CD pipeline with automated testing
