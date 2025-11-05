// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";

/**
 * @title CarbonOffsetRegistry
 * @dev Registry for tracking and verifying carbon offset projects
 * Implements project registration, verification, and retirement tracking
 */
contract CarbonOffsetRegistry is AccessControl, ReentrancyGuard, Pausable {
    bytes32 public constant VERIFIER_ROLE = keccak256("VERIFIER_ROLE");
    bytes32 public constant AUDITOR_ROLE = keccak256("AUDITOR_ROLE");

    enum ProjectStatus {
        Pending,
        Verified,
        Active,
        Suspended,
        Retired
    }

    enum OffsetType {
        Renewable,
        Forestry,
        DirectAirCapture,
        OceanBased,
        SoilCarbon,
        Industrial
    }

    struct Project {
        uint256 id;
        string name;
        string location;
        string methodology;
        OffsetType offsetType;
        address owner;
        uint256 totalCredits;
        uint256 retiredCredits;
        uint256 availableCredits;
        ProjectStatus status;
        uint256 registrationDate;
        uint256 verificationDate;
        string[] verificationDocuments;
        mapping(address => bool) verifiers;
        mapping(uint256 => Vintage) vintages;
        uint256 vintageCount;
    }

    struct Vintage {
        uint256 year;
        uint256 credits;
        uint256 retiredCredits;
        bool isVerified;
        string verificationReport;
    }

    struct RetirementRecord {
        uint256 projectId;
        uint256 amount;
        address beneficiary;
        string reason;
        uint256 timestamp;
        string certificate;
    }

    mapping(uint256 => Project) public projects;
    mapping(address => uint256[]) public ownerProjects;
    mapping(uint256 => RetirementRecord[]) public projectRetirements;
    mapping(address => RetirementRecord[]) public userRetirements;
    
    uint256 public projectCount;
    uint256 public totalCreditsIssued;
    uint256 public totalCreditsRetired;

    event ProjectRegistered(
        uint256 indexed projectId,
        string name,
        address indexed owner,
        OffsetType offsetType
    );
    event ProjectVerified(uint256 indexed projectId, address indexed verifier);
    event CreditsIssued(uint256 indexed projectId, uint256 amount, uint256 vintage);
    event CreditsRetired(
        uint256 indexed projectId,
        uint256 amount,
        address indexed beneficiary,
        string reason
    );
    event ProjectStatusChanged(uint256 indexed projectId, ProjectStatus newStatus);
    event VintageAdded(uint256 indexed projectId, uint256 year, uint256 credits);

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(VERIFIER_ROLE, msg.sender);
        _grantRole(AUDITOR_ROLE, msg.sender);
    }

    /**
     * @dev Registers a new carbon offset project
     */
    function registerProject(
        string memory name,
        string memory location,
        string memory methodology,
        OffsetType offsetType
    ) external whenNotPaused returns (uint256) {
        uint256 projectId = projectCount++;
        
        Project storage project = projects[projectId];
        project.id = projectId;
        project.name = name;
        project.location = location;
        project.methodology = methodology;
        project.offsetType = offsetType;
        project.owner = msg.sender;
        project.status = ProjectStatus.Pending;
        project.registrationDate = block.timestamp;

        ownerProjects[msg.sender].push(projectId);

        emit ProjectRegistered(projectId, name, msg.sender, offsetType);
        return projectId;
    }

    /**
     * @dev Verifies a project
     */
    function verifyProject(uint256 projectId, string memory verificationDoc)
        external
        onlyRole(VERIFIER_ROLE)
    {
        Project storage project = projects[projectId];
        require(project.status == ProjectStatus.Pending, "Invalid status");
        
        project.verifiers[msg.sender] = true;
        project.verificationDocuments.push(verificationDoc);
        project.status = ProjectStatus.Verified;
        project.verificationDate = block.timestamp;

        emit ProjectVerified(projectId, msg.sender);
    }

    /**
     * @dev Activates a verified project
     */
    function activateProject(uint256 projectId) external onlyRole(AUDITOR_ROLE) {
        Project storage project = projects[projectId];
        require(project.status == ProjectStatus.Verified, "Not verified");
        
        project.status = ProjectStatus.Active;
        emit ProjectStatusChanged(projectId, ProjectStatus.Active);
    }

    /**
     * @dev Adds a vintage to a project
     */
    function addVintage(
        uint256 projectId,
        uint256 year,
        uint256 credits,
        string memory verificationReport
    ) external onlyRole(VERIFIER_ROLE) {
        Project storage project = projects[projectId];
        require(project.status == ProjectStatus.Active, "Project not active");
        require(year <= block.timestamp / 365 days + 1970, "Invalid year");

        uint256 vintageId = project.vintageCount++;
        project.vintages[vintageId] = Vintage({
            year: year,
            credits: credits,
            retiredCredits: 0,
            isVerified: true,
            verificationReport: verificationReport
        });

        emit VintageAdded(projectId, year, credits);
    }

    /**
     * @dev Issues carbon credits to a project
     */
    function issueCredits(uint256 projectId, uint256 amount, uint256 vintage)
        external
        onlyRole(VERIFIER_ROLE)
    {
        Project storage project = projects[projectId];
        require(project.status == ProjectStatus.Active, "Project not active");
        require(vintage < project.vintageCount, "Invalid vintage");

        project.totalCredits += amount;
        project.availableCredits += amount;
        project.vintages[vintage].credits += amount;
        totalCreditsIssued += amount;

        emit CreditsIssued(projectId, amount, vintage);
    }

    /**
     * @dev Retires carbon credits
     */
    function retireCredits(
        uint256 projectId,
        uint256 amount,
        address beneficiary,
        string memory reason
    ) external nonReentrant whenNotPaused {
        Project storage project = projects[projectId];
        require(project.status == ProjectStatus.Active, "Project not active");
        require(project.availableCredits >= amount, "Insufficient credits");

        project.availableCredits -= amount;
        project.retiredCredits += amount;
        totalCreditsRetired += amount;

        string memory certificate = string(
            abi.encodePacked(
                "CERT-",
                _toString(projectId),
                "-",
                _toString(block.timestamp)
            )
        );

        RetirementRecord memory record = RetirementRecord({
            projectId: projectId,
            amount: amount,
            beneficiary: beneficiary,
            reason: reason,
            timestamp: block.timestamp,
            certificate: certificate
        });

        projectRetirements[projectId].push(record);
        userRetirements[beneficiary].push(record);

        emit CreditsRetired(projectId, amount, beneficiary, reason);
    }

    /**
     * @dev Suspends a project
     */
    function suspendProject(uint256 projectId) external onlyRole(AUDITOR_ROLE) {
        Project storage project = projects[projectId];
        require(project.status == ProjectStatus.Active, "Project not active");
        
        project.status = ProjectStatus.Suspended;
        emit ProjectStatusChanged(projectId, ProjectStatus.Suspended);
    }

    /**
     * @dev Retires a project
     */
    function retireProject(uint256 projectId) external {
        Project storage project = projects[projectId];
        require(
            msg.sender == project.owner || hasRole(AUDITOR_ROLE, msg.sender),
            "Not authorized"
        );
        
        project.status = ProjectStatus.Retired;
        emit ProjectStatusChanged(projectId, ProjectStatus.Retired);
    }

    /**
     * @dev Returns project details
     */
    function getProject(uint256 projectId)
        external
        view
        returns (
            string memory name,
            string memory location,
            address owner,
            uint256 totalCredits,
            uint256 availableCredits,
            ProjectStatus status
        )
    {
        Project storage project = projects[projectId];
        return (
            project.name,
            project.location,
            project.owner,
            project.totalCredits,
            project.availableCredits,
            project.status
        );
    }

    /**
     * @dev Returns vintage details
     */
    function getVintage(uint256 projectId, uint256 vintageId)
        external
        view
        returns (
            uint256 year,
            uint256 credits,
            uint256 retiredCredits,
            bool isVerified
        )
    {
        Vintage storage vintage = projects[projectId].vintages[vintageId];
        return (vintage.year, vintage.credits, vintage.retiredCredits, vintage.isVerified);
    }

    /**
     * @dev Returns retirement records for a project
     */
    function getProjectRetirements(uint256 projectId)
        external
        view
        returns (RetirementRecord[] memory)
    {
        return projectRetirements[projectId];
    }

    /**
     * @dev Returns retirement records for a user
     */
    function getUserRetirements(address user)
        external
        view
        returns (RetirementRecord[] memory)
    {
        return userRetirements[user];
    }

    /**
     * @dev Returns projects owned by an address
     */
    function getOwnerProjects(address owner) external view returns (uint256[] memory) {
        return ownerProjects[owner];
    }

    /**
     * @dev Converts uint to string
     */
    function _toString(uint256 value) internal pure returns (string memory) {
        if (value == 0) {
            return "0";
        }
        uint256 temp = value;
        uint256 digits;
        while (temp != 0) {
            digits++;
            temp /= 10;
        }
        bytes memory buffer = new bytes(digits);
        while (value != 0) {
            digits -= 1;
            buffer[digits] = bytes1(uint8(48 + uint256(value % 10)));
            value /= 10;
        }
        return string(buffer);
    }

    /**
     * @dev Pauses the contract
     */
    function pause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _pause();
    }

    /**
     * @dev Unpauses the contract
     */
    function unpause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _unpause();
    }
}
