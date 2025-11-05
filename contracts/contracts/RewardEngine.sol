// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "./CarbonActionToken.sol";

/**
 * @title RewardEngine
 * @dev Calculates and distributes rewards for verified carbon actions
 */
contract RewardEngine is AccessControl, ReentrancyGuard, Pausable {
    bytes32 public constant VERIFIER_ROLE = keccak256("VERIFIER_ROLE");
    
    CarbonActionToken public token;
    
    // Reward rates per kg CO2 reduced (in token wei)
    uint256 public constant BASE_REWARD_RATE = 100 * 10**15; // 0.1 tokens per kg
    uint256 public constant BONUS_MULTIPLIER = 150; // 1.5x for bonus actions
    uint256 public constant STREAK_MULTIPLIER = 120; // 1.2x for streaks
    
    // Action type multipliers (basis points, 10000 = 1x)
    mapping(uint8 => uint256) public actionMultipliers;
    
    // User statistics
    mapping(address => uint256) public totalCarbonReduced;
    mapping(address => uint256) public actionCount;
    mapping(address => uint256) public currentStreak;
    mapping(address => uint256) public lastActionDate;
    
    // Action verification tracking
    mapping(bytes32 => bool) public processedActions;
    
    struct RewardCalculation {
        uint256 baseReward;
        uint256 multiplier;
        uint256 bonusReward;
        uint256 totalReward;
        uint256 carbonReduced;
    }
    
    event RewardDistributed(
        address indexed user,
        uint256 amount,
        uint256 carbonReduced,
        uint8 actionType,
        bytes32 actionId
    );
    event ActionMultiplierUpdated(uint8 actionType, uint256 multiplier);
    event StreakUpdated(address indexed user, uint256 streak);
    
    constructor(address tokenAddress) {
        require(tokenAddress != address(0), "Invalid token address");
        token = CarbonActionToken(tokenAddress);
        
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(VERIFIER_ROLE, msg.sender);
        
        // Initialize action multipliers (basis points)
        actionMultipliers[0] = 10000; // Public transit - 1x
        actionMultipliers[1] = 12000; // Cycling - 1.2x
        actionMultipliers[2] = 15000; // Renewable energy - 1.5x
        actionMultipliers[3] = 8000;  // Recycling - 0.8x
        actionMultipliers[4] = 11000; // Plant-based meals - 1.1x
        actionMultipliers[5] = 10000; // Energy conservation - 1x
        actionMultipliers[6] = 9000;  // Water conservation - 0.9x
        actionMultipliers[7] = 20000; // Tree planting - 2x
    }
    
    /**
     * @dev Calculate reward for a carbon action
     * @param carbonReduced Amount of CO2 reduced in kg
     * @param actionType Type of action (0-7)
     * @param hasBonus Whether action qualifies for bonus
     * @return calculation Detailed reward calculation
     */
    function calculateReward(
        uint256 carbonReduced,
        uint8 actionType,
        bool hasBonus,
        address user
    ) public view returns (RewardCalculation memory calculation) {
        require(carbonReduced > 0, "Carbon reduced must be positive");
        require(actionType < 8, "Invalid action type");
        
        // Base reward
        calculation.baseReward = carbonReduced * BASE_REWARD_RATE;
        
        // Apply action type multiplier
        calculation.multiplier = actionMultipliers[actionType];
        uint256 adjustedReward = (calculation.baseReward * calculation.multiplier) / 10000;
        
        // Apply streak bonus
        if (currentStreak[user] >= 7) {
            adjustedReward = (adjustedReward * STREAK_MULTIPLIER) / 100;
        }
        
        // Apply bonus multiplier if applicable
        if (hasBonus) {
            calculation.bonusReward = (adjustedReward * (BONUS_MULTIPLIER - 100)) / 100;
        }
        
        calculation.totalReward = adjustedReward + calculation.bonusReward;
        calculation.carbonReduced = carbonReduced;
        
        return calculation;
    }
    
    /**
     * @dev Distribute reward for verified action
     * @param user Address of user performing action
     * @param carbonReduced Amount of CO2 reduced in kg
     * @param actionType Type of action
     * @param hasBonus Whether action has bonus
     * @param actionId Unique identifier for action
     */
    function distributeReward(
        address user,
        uint256 carbonReduced,
        uint8 actionType,
        bool hasBonus,
        bytes32 actionId
    ) external onlyRole(VERIFIER_ROLE) whenNotPaused nonReentrant {
        require(user != address(0), "Invalid user address");
        require(!processedActions[actionId], "Action already processed");
        
        // Mark action as processed
        processedActions[actionId] = true;
        
        // Update user statistics
        totalCarbonReduced[user] += carbonReduced;
        actionCount[user] += 1;
        
        // Update streak
        _updateStreak(user);
        
        // Calculate reward
        RewardCalculation memory calc = calculateReward(
            carbonReduced,
            actionType,
            hasBonus,
            user
        );
        
        // Mint reward tokens
        token.mintReward(user, calc.totalReward, carbonReduced);
        
        emit RewardDistributed(user, calc.totalReward, carbonReduced, actionType, actionId);
    }
    
    /**
     * @dev Update user's action streak
     */
    function _updateStreak(address user) internal {
        uint256 today = block.timestamp / 1 days;
        uint256 lastDay = lastActionDate[user] / 1 days;
        
        if (lastDay == 0) {
            // First action
            currentStreak[user] = 1;
        } else if (today == lastDay) {
            // Same day, no change
            return;
        } else if (today == lastDay + 1) {
            // Consecutive day
            currentStreak[user] += 1;
        } else {
            // Streak broken
            currentStreak[user] = 1;
        }
        
        lastActionDate[user] = block.timestamp;
        emit StreakUpdated(user, currentStreak[user]);
    }
    
    /**
     * @dev Update action type multiplier
     */
    function setActionMultiplier(
        uint8 actionType,
        uint256 multiplier
    ) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(actionType < 8, "Invalid action type");
        require(multiplier > 0 && multiplier <= 50000, "Invalid multiplier");
        
        actionMultipliers[actionType] = multiplier;
        emit ActionMultiplierUpdated(actionType, multiplier);
    }
    
    /**
     * @dev Get user statistics
     */
    function getUserStats(address user) external view returns (
        uint256 carbon,
        uint256 actions,
        uint256 streak,
        uint256 lastAction
    ) {
        return (
            totalCarbonReduced[user],
            actionCount[user],
            currentStreak[user],
            lastActionDate[user]
        );
    }
    
    /**
     * @dev Get reward pool balance
     */
    function getRewardPool() external view returns (uint256) {
        return token.rewardPool();
    }
    
    function pause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _pause();
    }
    
    function unpause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _unpause();
    }
}
