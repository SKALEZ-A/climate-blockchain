// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Counters.sol";

/**
 * @title CarbonCreditNFT
 * @dev NFT representing verified carbon offset projects with dynamic metadata
 */
contract CarbonCreditNFT is 
    ERC721,
    ERC721URIStorage,
    ERC721Enumerable,
    AccessControl,
    ReentrancyGuard
{
    using Counters for Counters.Counter;
    
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    bytes32 public constant VERIFIER_ROLE = keccak256("VERIFIER_ROLE");
    
    Counters.Counter private _tokenIds;
    
    enum ProjectType {
        Reforestation,
        RenewableEnergy,
        OceanCleanup,
        SoilCarbon,
        DirectAirCapture,
        Biodiversity,
        WasteManagement,
        SustainableAgriculture
    }
    
    enum VerificationStatus {
        Pending,
        Verified,
        Active,
        Completed,
        Disputed
    }
    
    struct NFTMetadata {
        string projectId;
        string location;
        uint256 verificationDate;
        uint256 offsetAmount; // in kg CO2
        ProjectType projectType;
        VerificationStatus status;
        uint256 creationDate;
        uint256 lastUpdateDate;
        string[] verificationDocuments;
        bool retired;
    }
    
    struct DynamicAttributes {
        uint256 currentProgress; // percentage (0-10000 for 0-100%)
        uint256 impactScore; // 0-1000
        uint256 verificationCount;
        string visualTier; // "bronze", "silver", "gold", "platinum"
    }
    
    mapping(uint256 => NFTMetadata) public nftMetadata;
    mapping(uint256 => DynamicAttributes) public dynamicAttributes;
    mapping(string => uint256[]) public projectToTokens;
    mapping(uint256 => bool) public isRetired;
    
    event NFTMinted(
        uint256 indexed tokenId,
        address indexed owner,
        string projectId,
        uint256 offsetAmount
    );
    event MetadataUpdated(uint256 indexed tokenId, VerificationStatus status);
    event NFTRetired(uint256 indexed tokenId, address indexed owner);
    event ProgressUpdated(uint256 indexed tokenId, uint256 progress);
    event VerificationAdded(uint256 indexed tokenId, string documentHash);
    
    constructor() ERC721("CarbonCreditNFT", "CCNFT") {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(MINTER_ROLE, msg.sender);
        _grantRole(VERIFIER_ROLE, msg.sender);
    }
    
    /**
     * @dev Mint new carbon credit NFT
     */
    function mint(
        address to,
        string memory projectId,
        string memory location,
        uint256 offsetAmount,
        ProjectType projectType,
        string memory tokenURI
    ) external onlyRole(MINTER_ROLE) nonReentrant returns (uint256) {
        require(to != address(0), "Cannot mint to zero address");
        require(offsetAmount > 0, "Offset amount must be positive");
        require(bytes(projectId).length > 0, "Project ID required");
        
        _tokenIds.increment();
        uint256 newTokenId = _tokenIds.current();
        
        _safeMint(to, newTokenId);
        _setTokenURI(newTokenId, tokenURI);
        
        nftMetadata[newTokenId] = NFTMetadata({
            projectId: projectId,
            location: location,
            verificationDate: block.timestamp,
            offsetAmount: offsetAmount,
            projectType: projectType,
            status: VerificationStatus.Pending,
            creationDate: block.timestamp,
            lastUpdateDate: block.timestamp,
            verificationDocuments: new string[](0),
            retired: false
        });
        
        dynamicAttributes[newTokenId] = DynamicAttributes({
            currentProgress: 0,
            impactScore: 0,
            verificationCount: 0,
            visualTier: "bronze"
        });
        
        projectToTokens[projectId].push(newTokenId);
        
        emit NFTMinted(newTokenId, to, projectId, offsetAmount);
        
        return newTokenId;
    }
    
    /**
     * @dev Update NFT metadata and status
     */
    function updateMetadata(
        uint256 tokenId,
        VerificationStatus newStatus,
        string memory verificationDocument
    ) external onlyRole(VERIFIER_ROLE) {
        require(_exists(tokenId), "Token does not exist");
        require(!isRetired[tokenId], "Cannot update retired NFT");
        
        NFTMetadata storage metadata = nftMetadata[tokenId];
        metadata.status = newStatus;
        metadata.lastUpdateDate = block.timestamp;
        
        if (bytes(verificationDocument).length > 0) {
            metadata.verificationDocuments.push(verificationDocument);
            dynamicAttributes[tokenId].verificationCount += 1;
        }
        
        emit MetadataUpdated(tokenId, newStatus);
        if (bytes(verificationDocument).length > 0) {
            emit VerificationAdded(tokenId, verificationDocument);
        }
    }
    
    /**
     * @dev Update dynamic attributes based on project progress
     */
    function updateProgress(
        uint256 tokenId,
        uint256 progress,
        uint256 impactScore
    ) external onlyRole(VERIFIER_ROLE) {
        require(_exists(tokenId), "Token does not exist");
        require(progress <= 10000, "Progress cannot exceed 100%");
        require(impactScore <= 1000, "Impact score out of range");
        
        DynamicAttributes storage attrs = dynamicAttributes[tokenId];
        attrs.currentProgress = progress;
        attrs.impactScore = impactScore;
        
        // Update visual tier based on progress and impact
        if (progress >= 7500 && impactScore >= 800) {
            attrs.visualTier = "platinum";
        } else if (progress >= 5000 && impactScore >= 600) {
            attrs.visualTier = "gold";
        } else if (progress >= 2500 && impactScore >= 400) {
            attrs.visualTier = "silver";
        } else {
            attrs.visualTier = "bronze";
        }
        
        nftMetadata[tokenId].lastUpdateDate = block.timestamp;
        
        emit ProgressUpdated(tokenId, progress);
    }
    
    /**
     * @dev Retire NFT permanently (carbon offset claimed)
     */
    function retire(uint256 tokenId) external nonReentrant {
        require(_exists(tokenId), "Token does not exist");
        require(ownerOf(tokenId) == msg.sender, "Not token owner");
        require(!isRetired[tokenId], "Already retired");
        
        isRetired[tokenId] = true;
        nftMetadata[tokenId].retired = true;
        nftMetadata[tokenId].lastUpdateDate = block.timestamp;
        
        emit NFTRetired(tokenId, msg.sender);
    }
    
    /**
     * @dev Get complete NFT information
     */
    function getNFTInfo(uint256 tokenId) external view returns (
        NFTMetadata memory metadata,
        DynamicAttributes memory attributes,
        address owner
    ) {
        require(_exists(tokenId), "Token does not exist");
        return (
            nftMetadata[tokenId],
            dynamicAttributes[tokenId],
            ownerOf(tokenId)
        );
    }
    
    /**
     * @dev Get all tokens for a project
     */
    function getProjectTokens(string memory projectId) external view returns (uint256[] memory) {
        return projectToTokens[projectId];
    }
    
    /**
     * @dev Get tokens owned by address
     */
    function getTokensByOwner(address owner) external view returns (uint256[] memory) {
        uint256 balance = balanceOf(owner);
        uint256[] memory tokens = new uint256[](balance);
        
        for (uint256 i = 0; i < balance; i++) {
            tokens[i] = tokenOfOwnerByIndex(owner, i);
        }
        
        return tokens;
    }
    
    // Override required functions
    function _beforeTokenTransfer(
        address from,
        address to,
        uint256 tokenId,
        uint256 batchSize
    ) internal override(ERC721, ERC721Enumerable) {
        require(!isRetired[tokenId], "Cannot transfer retired NFT");
        super._beforeTokenTransfer(from, to, tokenId, batchSize);
    }
    
    function _burn(uint256 tokenId) internal override(ERC721, ERC721URIStorage) {
        super._burn(tokenId);
    }
    
    function tokenURI(uint256 tokenId)
        public
        view
        override(ERC721, ERC721URIStorage)
        returns (string memory)
    {
        return super.tokenURI(tokenId);
    }
    
    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721, ERC721Enumerable, ERC721URIStorage, AccessControl)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
