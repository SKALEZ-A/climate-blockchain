// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

/**
 * @title CarbonActionToken
 * @dev ERC20 token for rewarding verified carbon reduction actions
 * @notice This token is minted as rewards for verified sustainable actions
 */
contract CarbonActionToken is ERC20, AccessControl, Pausable, ReentrancyGuard {
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");
    
    uint256 public constant INITIAL_SUPPLY = 1_000_000 * 10**18; // 1M tokens
    uint256 public constant MAX_SUPPLY = 100_000_000 * 10**18; // 100M tokens
    uint256 public rewardPool;
    
    mapping(address => uint256) public lifetimeRewards;
    mapping(address => uint256) public lastRewardTimestamp;
    
    event RewardMinted(address indexed recipient, uint256 amount, uint256 carbonReduced);
    event RewardPoolReplenished(uint256 amount);
    event TokensBurned(address indexed burner, uint256 amount);
    
    constructor() ERC20("CarbonActionToken", "CAT") {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(MINTER_ROLE, msg.sender);
        _grantRole(PAUSER_ROLE, msg.sender);
        
        _mint(msg.sender, INITIAL_SUPPLY);
        rewardPool = INITIAL_SUPPLY / 2; // 50% allocated to reward pool
    }
    
    /**
     * @dev Mint tokens as reward for verified carbon actions
     * @param to Address receiving the reward
     * @param amount Amount of tokens to mint
     * @param carbonReduced Amount of CO2 reduced in kg
     */
    function mintReward(
        address to,
        uint256 amount,
        uint256 carbonReduced
    ) external onlyRole(MINTER_ROLE) whenNotPaused nonReentrant {
        require(to != address(0), "Cannot mint to zero address");
        require(amount > 0, "Amount must be greater than 0");
        require(totalSupply() + amount <= MAX_SUPPLY, "Max supply exceeded");
        require(rewardPool >= amount, "Insufficient reward pool");
        
        rewardPool -= amount;
        lifetimeRewards[to] += amount;
        lastRewardTimestamp[to] = block.timestamp;
        
        _mint(to, amount);
        
        emit RewardMinted(to, amount, carbonReduced);
    }
    
    /**
     * @dev Replenish the reward pool
     * @param amount Amount to add to reward pool
     */
    function replenishRewardPool(uint256 amount) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(amount > 0, "Amount must be greater than 0");
        require(balanceOf(msg.sender) >= amount, "Insufficient balance");
        
        _transfer(msg.sender, address(this), amount);
        rewardPool += amount;
        
        emit RewardPoolReplenished(amount);
    }
    
    /**
     * @dev Burn tokens permanently
     * @param amount Amount to burn
     */
    function burn(uint256 amount) external {
        require(amount > 0, "Amount must be greater than 0");
        _burn(msg.sender, amount);
        emit TokensBurned(msg.sender, amount);
    }
    
    /**
     * @dev Pause token transfers
     */
    function pause() external onlyRole(PAUSER_ROLE) {
        _pause();
    }
    
    /**
     * @dev Unpause token transfers
     */
    function unpause() external onlyRole(PAUSER_ROLE) {
        _unpause();
    }
    
    /**
     * @dev Get user reward statistics
     */
    function getUserRewardStats(address user) external view returns (
        uint256 lifetime,
        uint256 lastTimestamp,
        uint256 currentBalance
    ) {
        return (
            lifetimeRewards[user],
            lastRewardTimestamp[user],
            balanceOf(user)
        );
    }
    
    function _beforeTokenTransfer(
        address from,
        address to,
        uint256 amount
    ) internal override whenNotPaused {
        super._beforeTokenTransfer(from, to, amount);
    }
}
