// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC721/IERC721.sol";

/**
 * @title FractionalNFT
 * @dev ERC1155 wrapper for fractional ownership of carbon credit NFTs
 */
contract FractionalNFT is ERC1155, AccessControl, ReentrancyGuard {
    bytes32 public constant FRACTIONALIZER_ROLE = keccak256("FRACTIONALIZER_ROLE");
    
    IERC721 public nftContract;
    
    uint256 public constant FRACTIONS_PER_NFT = 10000; // 100.00% with 2 decimals
    uint256 public constant MIN_FRACTION = 100; // 0.01 ton minimum (1%)
    
    struct FractionalizedNFT {
        uint256 originalTokenId;
        address originalOwner;
        uint256 totalFractions;
        uint256 availableFractions;
        bool isActive;
        uint256 fractionalizedAt;
    }
    
    mapping(uint256 => FractionalizedNFT) public fractionalizedNFTs;
    mapping(uint256 => uint256) public nftToFractionalId; // ERC721 tokenId => ERC1155 id
    mapping(address => mapping(uint256 => uint256)) public userFractions;
    
    uint256 private _fractionalIds;
    
    event NFTFractionalized(
        uint256 indexed fractionalId,
        uint256 indexed originalTokenId,
        address indexed owner,
        uint256 totalFractions
    );
    event FractionsCombined(
        uint256 indexed fractionalId,
        address indexed owner,
        uint256 indexed originalTokenId
    );
    event FractionsTransferred(
        uint256 indexed fractionalId,
        address indexed from,
        address indexed to,
        uint256 amount
    );
    
    constructor(address _nftContract) ERC1155("https://api.climateaction.io/fractional/{id}.json") {
        require(_nftContract != address(0), "Invalid NFT contract");
        nftContract = IERC721(_nftContract);
        
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(FRACTIONALIZER_ROLE, msg.sender);
    }
    
    /**
     * @dev Fractionalize an NFT into ERC1155 tokens
     */
    function fractionalize(uint256 tokenId) external nonReentrant returns (uint256) {
        require(nftContract.ownerOf(tokenId) == msg.sender, "Not NFT owner");
        require(nftToFractionalId[tokenId] == 0, "Already fractionalized");
        
        // Transfer NFT to this contract
        nftContract.transferFrom(msg.sender, address(this), tokenId);
        
        _fractionalIds++;
        uint256 fractionalId = _fractionalIds;
        
        fractionalizedNFTs[fractionalId] = FractionalizedNFT({
            originalTokenId: tokenId,
            originalOwner: msg.sender,
            totalFractions: FRACTIONS_PER_NFT,
            availableFractions: FRACTIONS_PER_NFT,
            isActive: true,
            fractionalizedAt: block.timestamp
        });
        
        nftToFractionalId[tokenId] = fractionalId;
        
        // Mint all fractions to original owner
        _mint(msg.sender, fractionalId, FRACTIONS_PER_NFT, "");
        userFractions[msg.sender][fractionalId] = FRACTIONS_PER_NFT;
        
        emit NFTFractionalized(fractionalId, tokenId, msg.sender, FRACTIONS_PER_NFT);
        
        return fractionalId;
    }
    
    /**
     * @dev Combine all fractions back into original NFT
     */
    function combine(uint256 fractionalId) external nonReentrant {
        FractionalizedNFT storage fractional = fractionalizedNFTs[fractionalId];
        
        require(fractional.isActive, "Not active");
        require(
            balanceOf(msg.sender, fractionalId) == FRACTIONS_PER_NFT,
            "Must own all fractions"
        );
        
        // Burn all fractions
        _burn(msg.sender, fractionalId, FRACTIONS_PER_NFT);
        userFractions[msg.sender][fractionalId] = 0;
        
        // Mark as inactive
        fractional.isActive = false;
        fractional.availableFractions = 0;
        
        // Transfer original NFT back
        nftContract.transferFrom(address(this), msg.sender, fractional.originalTokenId);
        
        emit FractionsCombined(fractionalId, msg.sender, fractional.originalTokenId);
    }
    
    /**
     * @dev Transfer fractions with minimum check
     */
    function transferFractions(
        address to,
        uint256 fractionalId,
        uint256 amount
    ) external {
        require(amount >= MIN_FRACTION, "Below minimum fraction");
        require(fractionalizedNFTs[fractionalId].isActive, "Not active");
        
        safeTransferFrom(msg.sender, to, fractionalId, amount, "");
        
        userFractions[msg.sender][fractionalId] -= amount;
        userFractions[to][fractionalId] += amount;
        
        emit FractionsTransferred(fractionalId, msg.sender, to, amount);
    }
    
    /**
     * @dev Batch transfer fractions
     */
    function batchTransferFractions(
        address to,
        uint256[] memory fractionalIds,
        uint256[] memory amounts
    ) external {
        require(fractionalIds.length == amounts.length, "Length mismatch");
        
        for (uint256 i = 0; i < amounts.length; i++) {
            require(amounts[i] >= MIN_FRACTION, "Below minimum fraction");
            require(fractionalizedNFTs[fractionalIds[i]].isActive, "Not active");
            
            userFractions[msg.sender][fractionalIds[i]] -= amounts[i];
            userFractions[to][fractionalIds[i]] += amounts[i];
        }
        
        safeBatchTransferFrom(msg.sender, to, fractionalIds, amounts, "");
    }
    
    /**
     * @dev Get fraction ownership percentage
     */
    function getOwnershipPercentage(
        address owner,
        uint256 fractionalId
    ) external view returns (uint256) {
        uint256 owned = balanceOf(owner, fractionalId);
        return (owned * 10000) / FRACTIONS_PER_NFT; // Returns basis points
    }
    
    /**
     * @dev Get fractional NFT details
     */
    function getFractionalDetails(uint256 fractionalId) external view returns (
        uint256 originalTokenId,
        address originalOwner,
        uint256 totalFractions,
        uint256 availableFractions,
        bool isActive
    ) {
        FractionalizedNFT memory fractional = fractionalizedNFTs[fractionalId];
        return (
            fractional.originalTokenId,
            fractional.originalOwner,
            fractional.totalFractions,
            fractional.availableFractions,
            fractional.isActive
        );
    }
    
    /**
     * @dev Check if user can combine fractions
     */
    function canCombine(address user, uint256 fractionalId) external view returns (bool) {
        return balanceOf(user, fractionalId) == FRACTIONS_PER_NFT &&
               fractionalizedNFTs[fractionalId].isActive;
    }
    
    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC1155, AccessControl)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
