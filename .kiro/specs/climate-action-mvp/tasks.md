# Implementation Plan

- [x] 1. Set up project structure and development environment
  - Create monorepo structure with contracts, backend, and frontend directories
  - Initialize package.json files with necessary dependencies
  - Configure TypeScript for backend and frontend
  - Set up Hardhat for smart contract development
  - _Requirements: All requirements depend on proper project setup_

- [ ] 2. Implement core smart contracts
- [ ] 2.1 Create CarbonActionToken (ERC-20) contract
  - Implement mint, transfer, and balanceOf functions
  - Add access control for minting
  - Set up initial token supply and reserve pool (1M tokens)
  - _Requirements: 2.1, 2.3, 2.4_

- [ ] 2.2 Create RewardEngine smart contract
  - Implement calculateReward function based on CO2 reduction (0.1 tokens per kg minimum)
  - Implement distributeReward function with 60-second execution target
  - Add reward pool management functions
  - Emit events for all reward distributions
  - _Requirements: 2.1, 2.2, 2.3, 2.5_

- [ ] 2.3 Create CarbonCreditNFT (ERC-721) contract
  - Implement mint function with metadata storage
  - Add retire function to mark NFTs as permanently retired
  - Implement updateMetadata for dynamic attributes
  - Store immutable metadata (location, verification date, offset amount, project type)
  - _Requirements: 3.1, 3.2, 3.3, 3.5_

- [ ] 2.4 Create FractionalNFT wrapper (ERC-1155)
  - Implement fractional ownership with 0.01 ton minimum
  - Add functions to split and combine NFT fractions
  - _Requirements: 3.4_

- [ ] 2.5 Create Marketplace smart contract
  - Implement createOrder, fillOrder, and cancelOrder functions
  - Add support for market, limit, and bulk order types
  - Implement 2.5% platform fee calculation
  - Add order book data structures
  - Emit events for all marketplace activities
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

- [ ] 2.6 Write smart contract tests
  - Create unit tests for all contract functions
  - Test access control and security features
  - Test gas optimization
  - _Requirements: 2.1, 2.2, 3.1, 3.5, 4.1, 4.5_

- [ ] 3. Implement backend data models and database schema
- [ ] 3.1 Create TypeScript interfaces and types
  - Define User, CarbonAction, CarbonCreditNFT, Project, Challenge, and MarketOrder interfaces
  - Create enums for ActionType, ProjectType, OrderStatus, ChallengeType
  - _Requirements: 1.4, 2.1, 3.1, 6.3_

- [ ] 3.2 Set up MongoDB schemas
  - Create Mongoose schemas for all data models
  - Add indexes for common queries
  - Implement validation rules
  - _Requirements: All requirements_

- [ ] 4. Implement verification service
- [ ] 4.1 Create carbon impact calculation engine
  - Implement calculateCarbonImpact function with 90% accuracy target
  - Support 8 action types (transit, cycling, renewable energy, recycling, plant-based meals, energy conservation, water conservation, tree planting)
  - Calculate CO2 reduction in kilograms
  - _Requirements: 1.3, 1.4_

- [ ] 4.2 Implement duplicate detection system
  - Create action fingerprinting based on timestamp, type, and source
  - Implement deduplication logic across multiple verification sources
  - _Requirements: 1.5_

- [ ] 4.3 Create action verification workflow
  - Implement verifyAction function with 5-minute processing target
  - Integrate with blockchain for reward distribution
  - Store verification results in database
  - _Requirements: 1.2, 2.1_

- [ ] 5. Implement IoT integration service
- [ ] 5.1 Create device connection framework
  - Implement connectDevice function with authentication
  - Support 5+ device types (smart home, EV chargers, transit cards, smart meters, fitness trackers)
  - Add retry logic for failed connections (3 attempts)
  - _Requirements: 1.1_

- [ ] 5.2 Implement data fetching and parsing
  - Create fetchDeviceData function for each device type
  - Parse device-specific data formats
  - Transform data into CarbonAction format
  - _Requirements: 1.1, 1.2_

- [ ] 6. Implement AI prediction engine
- [ ] 6.1 Create carbon impact prediction model
  - Implement predictCarbonImpact function with 3-second response time
  - Consider 6 factors (distance, transport mode, energy source, time of day, weather, regional carbon intensity)
  - Achieve 85% accuracy target
  - Provide comparisons for 5+ alternative choices
  - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [ ] 6.2 Implement impact display formatting
  - Convert predictions to multiple units (kg CO2, tree plantings, car miles)
  - _Requirements: 5.5_

- [ ] 7. Implement satellite verification service
- [ ] 7.1 Integrate satellite data sources
  - Connect to 2+ satellite data providers
  - Implement image fetching and storage
  - _Requirements: 7.1_

- [ ] 7.2 Create verification analysis engine
  - Implement satellite imagery analysis with 90% accuracy
  - Detect forest cover changes, solar installations, and environmental improvements
  - Generate verification reports within 48 hours
  - _Requirements: 7.2, 7.3_

- [ ] 7.3 Implement ongoing monitoring system
  - Schedule quarterly verification checks
  - Flag suspicious projects within 24 hours
  - _Requirements: 7.4, 7.5_

- [ ] 8. Implement REST API endpoints
- [ ] 8.1 Create user management endpoints
  - POST /api/users/register
  - POST /api/users/login (JWT authentication)
  - GET /api/users/profile
  - PUT /api/users/devices (connect IoT devices)
  - _Requirements: 1.1, 2.5_

- [ ] 8.2 Create carbon action endpoints
  - POST /api/actions/verify
  - GET /api/actions/history
  - GET /api/actions/predict
  - _Requirements: 1.2, 1.3, 5.1_

- [ ] 8.3 Create marketplace endpoints
  - GET /api/marketplace/nfts
  - POST /api/marketplace/orders
  - PUT /api/marketplace/orders/:id
  - DELETE /api/marketplace/orders/:id
  - GET /api/marketplace/orderbook
  - _Requirements: 4.1, 4.3, 4.4_

- [ ] 8.4 Create challenge endpoints
  - POST /api/challenges
  - GET /api/challenges
  - POST /api/challenges/:id/join
  - GET /api/challenges/:id/leaderboard
  - _Requirements: 6.1, 6.2, 6.5_

- [ ] 8.5 Create project verification endpoints
  - POST /api/projects
  - POST /api/projects/:id/verify
  - GET /api/projects/:id/status
  - _Requirements: 7.1, 7.2_

- [ ] 9. Implement WebSocket for real-time updates
- [ ] 9.1 Set up WebSocket server
  - Configure Socket.io or native WebSocket
  - Implement connection authentication
  - _Requirements: 4.3, 6.2_

- [ ] 9.2 Create real-time event handlers
  - Emit leaderboard updates (30-second target)
  - Emit marketplace price updates
  - Emit reward notifications
  - _Requirements: 4.3, 6.2_

- [ ] 10. Implement frontend Impact Dashboard
- [ ] 10.1 Create dashboard layout and navigation
  - Set up React Router
  - Create main dashboard component
  - Implement responsive layout
  - _Requirements: 8.1, 8.2_

- [ ] 10.2 Implement carbon metrics display
  - Show total carbon reduction with daily/weekly/monthly/yearly breakdowns
  - Create interactive charts using Chart.js or D3.js
  - Display trend visualizations
  - _Requirements: 8.1, 8.2_

- [ ] 10.3 Create comparison and equivalents display
  - Show comparison to regional/global averages
  - Display equivalent impacts (trees planted, car miles avoided, homes powered)
  - _Requirements: 8.3, 8.4_

- [ ] 10.4 Implement goal tracking
  - Create goal setting interface
  - Display progress indicators with percentage completion
  - _Requirements: 8.5_

- [ ] 11. Implement frontend Marketplace interface
- [ ] 11.1 Create NFT browsing and filtering
  - Display NFT grid with metadata
  - Implement search and filter functionality
  - Show NFT details modal
  - _Requirements: 3.1, 3.2, 3.3_

- [ ] 11.2 Create order book display
  - Show real-time bid/ask prices
  - Display order history
  - _Requirements: 4.3, 4.5_

- [ ] 11.3 Implement trading interface
  - Create order forms for market/limit/bulk orders
  - Add transaction confirmation dialogs
  - Display transaction status and history
  - _Requirements: 4.1, 4.2, 4.4_

- [ ] 12. Implement frontend Challenge system
- [ ] 12.1 Create challenge creation interface
  - Build form for customizable goals, duration, and participant limits
  - Support 10+ challenge types
  - _Requirements: 6.1, 6.3_

- [ ] 12.2 Implement leaderboard display
  - Show real-time rankings with 30-second updates
  - Display participant progress
  - _Requirements: 6.2_

- [ ] 12.3 Create social sharing functionality
  - Generate unique referral links
  - Implement social media share buttons
  - _Requirements: 6.5_

- [ ] 13. Implement blockchain integration layer
- [ ] 13.1 Set up Web3 provider
  - Configure ethers.js or web3.js
  - Implement wallet connection (MetaMask, WalletConnect)
  - Handle network switching to Polygon
  - _Requirements: 2.1, 2.5, 3.1, 4.1_

- [ ] 13.2 Create contract interaction utilities
  - Write wrapper functions for all smart contract calls
  - Implement transaction signing and submission
  - Add transaction status monitoring
  - Handle gas estimation
  - _Requirements: 2.1, 2.5, 3.1, 3.5, 4.1, 4.5_

- [ ] 14. Implement authentication and authorization
- [ ] 14.1 Create JWT authentication system
  - Implement token generation and validation
  - Add refresh token mechanism
  - _Requirements: All API endpoints_

- [ ] 14.2 Implement wallet-based authentication
  - Add signature verification for wallet login
  - Link wallet addresses to user accounts
  - _Requirements: 2.5, 3.1, 4.1_

- [ ] 15. Set up deployment configuration
- [ ] 15.1 Create Docker configuration
  - Write Dockerfile for backend services
  - Create docker-compose.yml for local development
  - _Requirements: All requirements_

- [ ] 15.2 Configure deployment scripts
  - Create Hardhat deployment scripts for smart contracts
  - Set up environment configuration for different networks (testnet/mainnet)
  - _Requirements: 2.1, 2.2, 3.1, 4.1_

- [ ] 15.3 Set up frontend build and deployment
  - Configure build scripts for production
  - Set up environment variables
  - _Requirements: All frontend requirements_

- [ ] 16. Integration and end-to-end testing
- [ ] 16.1 Wire all components together
  - Connect frontend to backend APIs
  - Connect backend to smart contracts
  - Verify all data flows work correctly
  - _Requirements: All requirements_

- [ ]* 16.2 Create end-to-end test scenarios
  - Test complete user journey: action → verification → reward → marketplace
  - Test challenge participation and completion
  - Test NFT minting and trading
  - _Requirements: 1.2, 2.1, 3.1, 4.1, 6.1_
