// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Votes.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/Pausable.sol";

/**
 * @title GovernanceToken
 * @dev ERC20 token with voting capabilities for DAO governance
 * Implements vote delegation, permit functionality, and role-based access control
 */
contract GovernanceToken is ERC20, ERC20Votes, ERC20Permit, AccessControl, Pausable {
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");
    bytes32 public constant BURNER_ROLE = keccak256("BURNER_ROLE");

    uint256 public constant MAX_SUPPLY = 1_000_000_000 * 10**18; // 1 billion tokens
    uint256 public constant INITIAL_SUPPLY = 100_000_000 * 10**18; // 100 million tokens

    mapping(address => bool) public blacklisted;
    mapping(address => uint256) public vestingSchedules;
    mapping(address => uint256) public vestedAmount;

    event TokensMinted(address indexed to, uint256 amount);
    event TokensBurned(address indexed from, uint256 amount);
    event AddressBlacklisted(address indexed account);
    event AddressWhitelisted(address indexed account);
    event VestingScheduleCreated(address indexed beneficiary, uint256 amount, uint256 releaseTime);

    constructor() ERC20("Climate Governance Token", "CGT") ERC20Permit("Climate Governance Token") {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(MINTER_ROLE, msg.sender);
        _grantRole(PAUSER_ROLE, msg.sender);
        _grantRole(BURNER_ROLE, msg.sender);

        _mint(msg.sender, INITIAL_SUPPLY);
    }

    /**
     * @dev Mints new tokens to specified address
     * @param to Address to receive tokens
     * @param amount Amount of tokens to mint
     */
    function mint(address to, uint256 amount) external onlyRole(MINTER_ROLE) whenNotPaused {
        require(totalSupply() + amount <= MAX_SUPPLY, "Exceeds max supply");
        require(!blacklisted[to], "Address is blacklisted");
        _mint(to, amount);
        emit TokensMinted(to, amount);
    }

    /**
     * @dev Burns tokens from specified address
     * @param from Address to burn tokens from
     * @param amount Amount of tokens to burn
     */
    function burn(address from, uint256 amount) external onlyRole(BURNER_ROLE) {
        _burn(from, amount);
        emit TokensBurned(from, amount);
    }

    /**
     * @dev Pauses all token transfers
     */
    function pause() external onlyRole(PAUSER_ROLE) {
        _pause();
    }

    /**
     * @dev Unpauses all token transfers
     */
    function unpause() external onlyRole(PAUSER_ROLE) {
        _unpause();
    }

    /**
     * @dev Blacklists an address from receiving or sending tokens
     * @param account Address to blacklist
     */
    function blacklistAddress(address account) external onlyRole(DEFAULT_ADMIN_ROLE) {
        blacklisted[account] = true;
        emit AddressBlacklisted(account);
    }

    /**
     * @dev Removes an address from blacklist
     * @param account Address to whitelist
     */
    function whitelistAddress(address account) external onlyRole(DEFAULT_ADMIN_ROLE) {
        blacklisted[account] = false;
        emit AddressWhitelisted(account);
    }

    /**
     * @dev Creates a vesting schedule for tokens
     * @param beneficiary Address that will receive vested tokens
     * @param amount Amount of tokens to vest
     * @param releaseTime Timestamp when tokens can be claimed
     */
    function createVestingSchedule(
        address beneficiary,
        uint256 amount,
        uint256 releaseTime
    ) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(releaseTime > block.timestamp, "Release time must be in future");
        require(amount > 0, "Amount must be greater than 0");
        
        vestingSchedules[beneficiary] = releaseTime;
        vestedAmount[beneficiary] += amount;
        
        _transfer(msg.sender, address(this), amount);
        emit VestingScheduleCreated(beneficiary, amount, releaseTime);
    }

    /**
     * @dev Claims vested tokens
     */
    function claimVestedTokens() external {
        require(vestingSchedules[msg.sender] > 0, "No vesting schedule");
        require(block.timestamp >= vestingSchedules[msg.sender], "Tokens not yet vested");
        
        uint256 amount = vestedAmount[msg.sender];
        require(amount > 0, "No tokens to claim");
        
        vestedAmount[msg.sender] = 0;
        vestingSchedules[msg.sender] = 0;
        
        _transfer(address(this), msg.sender, amount);
    }

    /**
     * @dev Hook that is called before any transfer of tokens
     */
    function _beforeTokenTransfer(
        address from,
        address to,
        uint256 amount
    ) internal override whenNotPaused {
        require(!blacklisted[from], "Sender is blacklisted");
        require(!blacklisted[to], "Recipient is blacklisted");
        super._beforeTokenTransfer(from, to, amount);
    }

    /**
     * @dev Required override for _afterTokenTransfer
     */
    function _afterTokenTransfer(
        address from,
        address to,
        uint256 amount
    ) internal override(ERC20, ERC20Votes) {
        super._afterTokenTransfer(from, to, amount);
    }

    /**
     * @dev Required override for _mint
     */
    function _mint(address to, uint256 amount) internal override(ERC20, ERC20Votes) {
        super._mint(to, amount);
    }

    /**
     * @dev Required override for _burn
     */
    function _burn(address account, uint256 amount) internal override(ERC20, ERC20Votes) {
        super._burn(account, amount);
    }
}
