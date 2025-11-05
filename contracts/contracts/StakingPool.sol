// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/Pausable.sol";

/**
 * @title StakingPool
 * @dev Staking contract for earning rewards on locked tokens
 * Supports multiple reward tiers and flexible lock periods
 */
contract StakingPool is ReentrancyGuard, Ownable, Pausable {
    using SafeERC20 for IERC20;

    IERC20 public stakingToken;
    IERC20 public rewardToken;

    uint256 public constant REWARD_PRECISION = 1e18;
    uint256 public constant MIN_STAKE_AMOUNT = 100 * 10**18;
    uint256 public constant MAX_STAKE_AMOUNT = 1_000_000 * 10**18;

    struct StakeInfo {
        uint256 amount;
        uint256 startTime;
        uint256 lockPeriod;
        uint256 rewardDebt;
        uint256 pendingRewards;
        bool isActive;
    }

    struct PoolInfo {
        uint256 totalStaked;
        uint256 rewardPerSecond;
        uint256 lastRewardTime;
        uint256 accRewardPerShare;
        uint256 lockPeriod;
        uint256 rewardMultiplier;
    }

    mapping(address => mapping(uint256 => StakeInfo)) public stakes;
    mapping(address => uint256) public stakeCount;
    mapping(uint256 => PoolInfo) public pools;
    
    uint256 public poolCount;
    uint256 public totalRewardsDistributed;
    uint256 public emergencyWithdrawPenalty = 10; // 10%

    event Staked(address indexed user, uint256 indexed poolId, uint256 amount, uint256 lockPeriod);
    event Unstaked(address indexed user, uint256 indexed poolId, uint256 amount);
    event RewardClaimed(address indexed user, uint256 amount);
    event EmergencyWithdraw(address indexed user, uint256 amount, uint256 penalty);
    event PoolCreated(uint256 indexed poolId, uint256 lockPeriod, uint256 rewardMultiplier);
    event RewardRateUpdated(uint256 indexed poolId, uint256 newRate);

    constructor(address _stakingToken, address _rewardToken) {
        stakingToken = IERC20(_stakingToken);
        rewardToken = IERC20(_rewardToken);
        
        // Create default pools
        _createPool(0, 100); // No lock, 1x rewards
        _createPool(30 days, 150); // 30 days, 1.5x rewards
        _createPool(90 days, 200); // 90 days, 2x rewards
        _createPool(180 days, 300); // 180 days, 3x rewards
    }

    /**
     * @dev Creates a new staking pool
     */
    function _createPool(uint256 _lockPeriod, uint256 _rewardMultiplier) internal {
        pools[poolCount] = PoolInfo({
            totalStaked: 0,
            rewardPerSecond: 1 * 10**18, // 1 token per second base rate
            lastRewardTime: block.timestamp,
            accRewardPerShare: 0,
            lockPeriod: _lockPeriod,
            rewardMultiplier: _rewardMultiplier
        });
        
        emit PoolCreated(poolCount, _lockPeriod, _rewardMultiplier);
        poolCount++;
    }

    /**
     * @dev Stakes tokens in a specific pool
     */
    function stake(uint256 poolId, uint256 amount) external nonReentrant whenNotPaused {
        require(poolId < poolCount, "Invalid pool");
        require(amount >= MIN_STAKE_AMOUNT, "Amount too low");
        require(amount <= MAX_STAKE_AMOUNT, "Amount too high");

        PoolInfo storage pool = pools[poolId];
        updatePool(poolId);

        stakingToken.safeTransferFrom(msg.sender, address(this), amount);

        uint256 stakeId = stakeCount[msg.sender];
        stakes[msg.sender][stakeId] = StakeInfo({
            amount: amount,
            startTime: block.timestamp,
            lockPeriod: pool.lockPeriod,
            rewardDebt: (amount * pool.accRewardPerShare) / REWARD_PRECISION,
            pendingRewards: 0,
            isActive: true
        });

        stakeCount[msg.sender]++;
        pool.totalStaked += amount;

        emit Staked(msg.sender, poolId, amount, pool.lockPeriod);
    }

    /**
     * @dev Unstakes tokens from a specific stake
     */
    function unstake(uint256 poolId, uint256 stakeId) external nonReentrant {
        require(poolId < poolCount, "Invalid pool");
        StakeInfo storage stakeInfo = stakes[msg.sender][stakeId];
        require(stakeInfo.isActive, "Stake not active");
        require(
            block.timestamp >= stakeInfo.startTime + stakeInfo.lockPeriod,
            "Lock period not ended"
        );

        updatePool(poolId);
        PoolInfo storage pool = pools[poolId];

        uint256 pending = ((stakeInfo.amount * pool.accRewardPerShare) / REWARD_PRECISION) -
            stakeInfo.rewardDebt +
            stakeInfo.pendingRewards;

        uint256 amount = stakeInfo.amount;
        stakeInfo.isActive = false;
        stakeInfo.amount = 0;
        pool.totalStaked -= amount;

        if (pending > 0) {
            _safeRewardTransfer(msg.sender, pending);
            totalRewardsDistributed += pending;
            emit RewardClaimed(msg.sender, pending);
        }

        stakingToken.safeTransfer(msg.sender, amount);
        emit Unstaked(msg.sender, poolId, amount);
    }

    /**
     * @dev Claims pending rewards without unstaking
     */
    function claimRewards(uint256 poolId, uint256 stakeId) external nonReentrant {
        require(poolId < poolCount, "Invalid pool");
        StakeInfo storage stakeInfo = stakes[msg.sender][stakeId];
        require(stakeInfo.isActive, "Stake not active");

        updatePool(poolId);
        PoolInfo storage pool = pools[poolId];

        uint256 pending = ((stakeInfo.amount * pool.accRewardPerShare) / REWARD_PRECISION) -
            stakeInfo.rewardDebt +
            stakeInfo.pendingRewards;

        if (pending > 0) {
            stakeInfo.pendingRewards = 0;
            stakeInfo.rewardDebt = (stakeInfo.amount * pool.accRewardPerShare) / REWARD_PRECISION;
            
            _safeRewardTransfer(msg.sender, pending);
            totalRewardsDistributed += pending;
            emit RewardClaimed(msg.sender, pending);
        }
    }

    /**
     * @dev Emergency withdraw with penalty
     */
    function emergencyWithdraw(uint256 poolId, uint256 stakeId) external nonReentrant {
        require(poolId < poolCount, "Invalid pool");
        StakeInfo storage stakeInfo = stakes[msg.sender][stakeId];
        require(stakeInfo.isActive, "Stake not active");

        uint256 amount = stakeInfo.amount;
        uint256 penalty = (amount * emergencyWithdrawPenalty) / 100;
        uint256 amountAfterPenalty = amount - penalty;

        stakeInfo.isActive = false;
        stakeInfo.amount = 0;
        pools[poolId].totalStaked -= amount;

        stakingToken.safeTransfer(msg.sender, amountAfterPenalty);
        stakingToken.safeTransfer(owner(), penalty);

        emit EmergencyWithdraw(msg.sender, amountAfterPenalty, penalty);
    }

    /**
     * @dev Updates pool reward variables
     */
    function updatePool(uint256 poolId) public {
        PoolInfo storage pool = pools[poolId];
        
        if (block.timestamp <= pool.lastRewardTime) {
            return;
        }

        if (pool.totalStaked == 0) {
            pool.lastRewardTime = block.timestamp;
            return;
        }

        uint256 timeElapsed = block.timestamp - pool.lastRewardTime;
        uint256 reward = (timeElapsed * pool.rewardPerSecond * pool.rewardMultiplier) / 100;
        
        pool.accRewardPerShare += (reward * REWARD_PRECISION) / pool.totalStaked;
        pool.lastRewardTime = block.timestamp;
    }

    /**
     * @dev Returns pending rewards for a stake
     */
    function pendingReward(address user, uint256 poolId, uint256 stakeId)
        external
        view
        returns (uint256)
    {
        PoolInfo memory pool = pools[poolId];
        StakeInfo memory stakeInfo = stakes[user][stakeId];

        if (!stakeInfo.isActive) {
            return 0;
        }

        uint256 accRewardPerShare = pool.accRewardPerShare;
        
        if (block.timestamp > pool.lastRewardTime && pool.totalStaked > 0) {
            uint256 timeElapsed = block.timestamp - pool.lastRewardTime;
            uint256 reward = (timeElapsed * pool.rewardPerSecond * pool.rewardMultiplier) / 100;
            accRewardPerShare += (reward * REWARD_PRECISION) / pool.totalStaked;
        }

        return ((stakeInfo.amount * accRewardPerShare) / REWARD_PRECISION) -
            stakeInfo.rewardDebt +
            stakeInfo.pendingRewards;
    }

    /**
     * @dev Safe reward transfer function
     */
    function _safeRewardTransfer(address to, uint256 amount) internal {
        uint256 rewardBalance = rewardToken.balanceOf(address(this));
        if (amount > rewardBalance) {
            rewardToken.safeTransfer(to, rewardBalance);
        } else {
            rewardToken.safeTransfer(to, amount);
        }
    }

    /**
     * @dev Updates reward rate for a pool
     */
    function updateRewardRate(uint256 poolId, uint256 newRate) external onlyOwner {
        require(poolId < poolCount, "Invalid pool");
        updatePool(poolId);
        pools[poolId].rewardPerSecond = newRate;
        emit RewardRateUpdated(poolId, newRate);
    }

    /**
     * @dev Updates emergency withdraw penalty
     */
    function updateEmergencyWithdrawPenalty(uint256 newPenalty) external onlyOwner {
        require(newPenalty <= 50, "Penalty too high");
        emergencyWithdrawPenalty = newPenalty;
    }

    /**
     * @dev Pauses the contract
     */
    function pause() external onlyOwner {
        _pause();
    }

    /**
     * @dev Unpauses the contract
     */
    function unpause() external onlyOwner {
        _unpause();
    }

    /**
     * @dev Withdraws excess reward tokens
     */
    function withdrawExcessRewards(uint256 amount) external onlyOwner {
        rewardToken.safeTransfer(owner(), amount);
    }
}
