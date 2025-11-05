import { ethers } from "hardhat";
import { Contract } from "ethers";

interface DeployedContracts {
  carbonActionToken: Contract;
  carbonCreditNFT: Contract;
  governanceToken: Contract;
  rewardEngine: Contract;
  marketplace: Contract;
  fractionalNFT: Contract;
  stakingPool: Contract;
  carbonOffsetRegistry: Contract;
  timelock: Contract;
  governor: Contract;
}

async function main() {
  console.log("Starting deployment...");
  
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", (await deployer.getBalance()).toString());

  const contracts: Partial<DeployedContracts> = {};

  // Deploy CarbonActionToken
  console.log("\n1. Deploying CarbonActionToken...");
  const CarbonActionToken = await ethers.getContractFactory("CarbonActionToken");
  contracts.carbonActionToken = await CarbonActionToken.deploy();
  await contracts.carbonActionToken.deployed();
  console.log("CarbonActionToken deployed to:", contracts.carbonActionToken.address);

  // Deploy GovernanceToken
  console.log("\n2. Deploying GovernanceToken...");
  const GovernanceToken = await ethers.getContractFactory("GovernanceToken");
  contracts.governanceToken = await GovernanceToken.deploy();
  await contracts.governanceToken.deployed();
  console.log("GovernanceToken deployed to:", contracts.governanceToken.address);

  // Deploy CarbonCreditNFT
  console.log("\n3. Deploying CarbonCreditNFT...");
  const CarbonCreditNFT = await ethers.getContractFactory("CarbonCreditNFT");
  contracts.carbonCreditNFT = await CarbonCreditNFT.deploy();
  await contracts.carbonCreditNFT.deployed();
  console.log("CarbonCreditNFT deployed to:", contracts.carbonCreditNFT.address);

  // Deploy RewardEngine
  console.log("\n4. Deploying RewardEngine...");
  const RewardEngine = await ethers.getContractFactory("RewardEngine");
  contracts.rewardEngine = await RewardEngine.deploy(
    contracts.carbonActionToken.address,
    contracts.carbonCreditNFT.address
  );
  await contracts.rewardEngine.deployed();
  console.log("RewardEngine deployed to:", contracts.rewardEngine.address);

  // Deploy Marketplace
  console.log("\n5. Deploying Marketplace...");
  const Marketplace = await ethers.getContractFactory("Marketplace");
  contracts.marketplace = await Marketplace.deploy(
    contracts.carbonCreditNFT.address,
    contracts.carbonActionToken.address
  );
  await contracts.marketplace.deployed();
  console.log("Marketplace deployed to:", contracts.marketplace.address);

  // Deploy FractionalNFT
  console.log("\n6. Deploying FractionalNFT...");
  const FractionalNFT = await ethers.getContractFactory("FractionalNFT");
  contracts.fractionalNFT = await FractionalNFT.deploy(
    contracts.carbonCreditNFT.address
  );
  await contracts.fractionalNFT.deployed();
  console.log("FractionalNFT deployed to:", contracts.fractionalNFT.address);

  // Deploy StakingPool
  console.log("\n7. Deploying StakingPool...");
  const StakingPool = await ethers.getContractFactory("StakingPool");
  contracts.stakingPool = await StakingPool.deploy(
    contracts.carbonActionToken.address,
    contracts.carbonActionToken.address
  );
  await contracts.stakingPool.deployed();
  console.log("StakingPool deployed to:", contracts.stakingPool.address);

  // Deploy CarbonOffsetRegistry
  console.log("\n8. Deploying CarbonOffsetRegistry...");
  const CarbonOffsetRegistry = await ethers.getContractFactory("CarbonOffsetRegistry");
  contracts.carbonOffsetRegistry = await CarbonOffsetRegistry.deploy();
  await contracts.carbonOffsetRegistry.deployed();
  console.log("CarbonOffsetRegistry deployed to:", contracts.carbonOffsetRegistry.address);

  // Deploy TimelockController for governance
  console.log("\n9. Deploying TimelockController...");
  const minDelay = 2 * 24 * 60 * 60; // 2 days
  const proposers = [deployer.address];
  const executors = [deployer.address];
  const TimelockController = await ethers.getContractFactory("TimelockController");
  contracts.timelock = await TimelockController.deploy(
    minDelay,
    proposers,
    executors,
    deployer.address
  );
  await contracts.timelock.deployed();
  console.log("TimelockController deployed to:", contracts.timelock.address);

  // Deploy DAOGovernor
  console.log("\n10. Deploying DAOGovernor...");
  const DAOGovernor = await ethers.getContractFactory("DAOGovernor");
  contracts.governor = await DAOGovernor.deploy(
    contracts.governanceToken.address,
    contracts.timelock.address
  );
  await contracts.governor.deployed();
  console.log("DAOGovernor deployed to:", contracts.governor.address);

  // Setup roles and permissions
  console.log("\n11. Setting up roles and permissions...");
  
  // Grant minter role to RewardEngine
  const MINTER_ROLE = ethers.utils.keccak256(ethers.utils.toUtf8Bytes("MINTER_ROLE"));
  await contracts.carbonActionToken.grantRole(MINTER_ROLE, contracts.rewardEngine.address);
  console.log("Granted MINTER_ROLE to RewardEngine");

  // Grant minter role to CarbonCreditNFT for RewardEngine
  await contracts.carbonCreditNFT.grantRole(MINTER_ROLE, contracts.rewardEngine.address);
  console.log("Granted MINTER_ROLE to RewardEngine for NFTs");

  // Setup timelock roles
  const PROPOSER_ROLE = ethers.utils.keccak256(ethers.utils.toUtf8Bytes("PROPOSER_ROLE"));
  const EXECUTOR_ROLE = ethers.utils.keccak256(ethers.utils.toUtf8Bytes("EXECUTOR_ROLE"));
  await contracts.timelock.grantRole(PROPOSER_ROLE, contracts.governor.address);
  await contracts.timelock.grantRole(EXECUTOR_ROLE, contracts.governor.address);
  console.log("Granted timelock roles to Governor");

  // Transfer initial tokens to staking pool for rewards
  console.log("\n12. Transferring initial rewards to StakingPool...");
  const rewardAmount = ethers.utils.parseEther("10000000"); // 10M tokens
  await contracts.carbonActionToken.transfer(contracts.stakingPool.address, rewardAmount);
  console.log("Transferred 10M tokens to StakingPool");

  // Save deployment addresses
  console.log("\n=== Deployment Summary ===");
  console.log("CarbonActionToken:", contracts.carbonActionToken.address);
  console.log("GovernanceToken:", contracts.governanceToken.address);
  console.log("CarbonCreditNFT:", contracts.carbonCreditNFT.address);
  console.log("RewardEngine:", contracts.rewardEngine.address);
  console.log("Marketplace:", contracts.marketplace.address);
  console.log("FractionalNFT:", contracts.fractionalNFT.address);
  console.log("StakingPool:", contracts.stakingPool.address);
  console.log("CarbonOffsetRegistry:", contracts.carbonOffsetRegistry.address);
  console.log("TimelockController:", contracts.timelock.address);
  console.log("DAOGovernor:", contracts.governor.address);

  // Save to file
  const fs = require("fs");
  const deploymentData = {
    network: (await ethers.provider.getNetwork()).name,
    chainId: (await ethers.provider.getNetwork()).chainId,
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    contracts: {
      CarbonActionToken: contracts.carbonActionToken.address,
      GovernanceToken: contracts.governanceToken.address,
      CarbonCreditNFT: contracts.carbonCreditNFT.address,
      RewardEngine: contracts.rewardEngine.address,
      Marketplace: contracts.marketplace.address,
      FractionalNFT: contracts.fractionalNFT.address,
      StakingPool: contracts.stakingPool.address,
      CarbonOffsetRegistry: contracts.carbonOffsetRegistry.address,
      TimelockController: contracts.timelock.address,
      DAOGovernor: contracts.governor.address,
    },
  };

  fs.writeFileSync(
    "deployment-addresses.json",
    JSON.stringify(deploymentData, null, 2)
  );
  console.log("\nDeployment addresses saved to deployment-addresses.json");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
