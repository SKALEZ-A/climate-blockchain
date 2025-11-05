# Climate Action Blockchain Platform MVP

A decentralized platform that gamifies carbon reduction through verified actions, NFT-based carbon credits, and a transparent marketplace.

## Features

- **IoT-Verified Carbon Actions**: Automatic verification through smart devices
- **Blockchain Rewards**: Earn cryptocurrency for sustainable behaviors
- **NFT Carbon Credits**: Trade verified carbon offset credits
- **AI Predictions**: Get carbon impact predictions for activities
- **Gamified Challenges**: Compete with friends and community
- **Satellite Verification**: Verify environmental projects with satellite imagery
- **Impact Dashboard**: Track your carbon reduction progress

## Project Structure

```
climate-action-blockchain-platform/
├── contracts/          # Smart contracts (Solidity)
├── backend/           # Backend services (Node.js/TypeScript)
├── frontend/          # Frontend application (React/TypeScript)
└── package.json       # Root package.json for monorepo
```

## Prerequisites

- Node.js v18 or higher
- npm or yarn
- MongoDB
- Redis (optional, for caching)

## Installation

1. Clone the repository
2. Copy `.env.example` to `.env` and configure
3. Install dependencies:

```bash
npm run install:all
```

## Development

### Start Backend
```bash
npm run dev:backend
```

### Start Frontend
```bash
npm run dev:frontend
```

### Compile Smart Contracts
```bash
npm run build:contracts
```

## Testing

```bash
# Test all
npm test

# Test specific workspace
npm run test:contracts
npm run test:backend
npm run test:frontend
```

## Deployment

### Deploy Smart Contracts to Testnet
```bash
cd contracts
npm run deploy:testnet
```

### Build for Production
```bash
npm run build
```

## License

MIT
# climate-blockchain
