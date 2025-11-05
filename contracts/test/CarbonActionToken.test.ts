import { expect } from "chai";
import { ethers } from "hardhat";
import { Contract, Signer } from "ethers";
import { time } from "@nomicfoundation/hardhat-network-helpers";

describe("CarbonActionToken", function () {
  let token: Contract;
  let owner: Signer;
  let addr1: Signer;
  let addr2: Signer;
  let ownerAddress: string;
  let addr1Address: string;
  let addr2Address: string;

  beforeEach(async function () {
    [owner, addr1, addr2] = await ethers.getSigners();
    ownerAddress = await owner.getAddress();
    addr1Address = await addr1.getAddress();
    addr2Address = await addr2.getAddress();

    const CarbonActionToken = await ethers.getContractFactory("CarbonActionToken");
    token = await CarbonActionToken.deploy();
    await token.deployed();
  });

  describe("Deployment", function () {
    it("Should set the right owner", async function () {
      const DEFAULT_ADMIN_ROLE = ethers.utils.hexZeroPad("0x00", 32);
      expect(await token.hasRole(DEFAULT_ADMIN_ROLE, ownerAddress)).to.be.true;
    });

    it("Should assign the initial supply to the owner", async function () {
      const ownerBalance = await token.balanceOf(ownerAddress);
      expect(await token.totalSupply()).to.equal(ownerBalance);
    });

    it("Should have correct name and symbol", async function () {
      expect(await token.name()).to.equal("Carbon Action Token");
      expect(await token.symbol()).to.equal("CAT");
    });
  });

  describe("Minting", function () {
    it("Should allow minter to mint tokens", async function () {
      const MINTER_ROLE = ethers.utils.keccak256(ethers.utils.toUtf8Bytes("MINTER_ROLE"));
      await token.grantRole(MINTER_ROLE, addr1Address);

      const mintAmount = ethers.utils.parseEther("1000");
      await token.connect(addr1).mint(addr2Address, mintAmount);

      expect(await token.balanceOf(addr2Address)).to.equal(mintAmount);
    });

    it("Should not allow non-minter to mint tokens", async function () {
      const mintAmount = ethers.utils.parseEther("1000");
      await expect(
        token.connect(addr1).mint(addr2Address, mintAmount)
      ).to.be.reverted;
    });

    it("Should not exceed max supply", async function () {
      const MINTER_ROLE = ethers.utils.keccak256(ethers.utils.toUtf8Bytes("MINTER_ROLE"));
      await token.grantRole(MINTER_ROLE, ownerAddress);

      const maxSupply = await token.MAX_SUPPLY();
      const currentSupply = await token.totalSupply();
      const excessAmount = maxSupply.sub(currentSupply).add(1);

      await expect(token.mint(addr1Address, excessAmount)).to.be.revertedWith(
        "Exceeds max supply"
      );
    });
  });

  describe("Burning", function () {
    it("Should allow burner to burn tokens", async function () {
      const BURNER_ROLE = ethers.utils.keccak256(ethers.utils.toUtf8Bytes("BURNER_ROLE"));
      await token.grantRole(BURNER_ROLE, addr1Address);

      const transferAmount = ethers.utils.parseEther("1000");
      await token.transfer(addr2Address, transferAmount);

      const burnAmount = ethers.utils.parseEther("500");
      await token.connect(addr1).burn(addr2Address, burnAmount);

      expect(await token.balanceOf(addr2Address)).to.equal(
        transferAmount.sub(burnAmount)
      );
    });

    it("Should not allow non-burner to burn tokens", async function () {
      const burnAmount = ethers.utils.parseEther("500");
      await expect(token.connect(addr1).burn(addr2Address, burnAmount)).to.be.reverted;
    });
  });

  describe("Pausing", function () {
    it("Should pause and unpause transfers", async function () {
      const PAUSER_ROLE = ethers.utils.keccak256(ethers.utils.toUtf8Bytes("PAUSER_ROLE"));
      await token.grantRole(PAUSER_ROLE, ownerAddress);

      await token.pause();
      await expect(
        token.transfer(addr1Address, ethers.utils.parseEther("100"))
      ).to.be.revertedWith("Pausable: paused");

      await token.unpause();
      await expect(token.transfer(addr1Address, ethers.utils.parseEther("100"))).to.not.be
        .reverted;
    });
  });

  describe("Blacklisting", function () {
    it("Should blacklist and prevent transfers", async function () {
      await token.blacklistAddress(addr1Address);

      await expect(
        token.transfer(addr1Address, ethers.utils.parseEther("100"))
      ).to.be.revertedWith("Recipient is blacklisted");
    });

    it("Should whitelist and allow transfers again", async function () {
      await token.blacklistAddress(addr1Address);
      await token.whitelistAddress(addr1Address);

      await expect(token.transfer(addr1Address, ethers.utils.parseEther("100"))).to.not.be
        .reverted;
    });
  });

  describe("Vesting", function () {
    it("Should create vesting schedule", async function () {
      const vestAmount = ethers.utils.parseEther("1000");
      const releaseTime = (await time.latest()) + 86400; // 1 day from now

      await token.createVestingSchedule(addr1Address, vestAmount, releaseTime);

      expect(await token.vestingSchedules(addr1Address)).to.equal(releaseTime);
      expect(await token.vestedAmount(addr1Address)).to.equal(vestAmount);
    });

    it("Should not allow claiming before vesting period", async function () {
      const vestAmount = ethers.utils.parseEther("1000");
      const releaseTime = (await time.latest()) + 86400;

      await token.createVestingSchedule(addr1Address, vestAmount, releaseTime);

      await expect(token.connect(addr1).claimVestedTokens()).to.be.revertedWith(
        "Tokens not yet vested"
      );
    });

    it("Should allow claiming after vesting period", async function () {
      const vestAmount = ethers.utils.parseEther("1000");
      const releaseTime = (await time.latest()) + 86400;

      await token.createVestingSchedule(addr1Address, vestAmount, releaseTime);

      await time.increaseTo(releaseTime);

      await token.connect(addr1).claimVestedTokens();
      expect(await token.balanceOf(addr1Address)).to.equal(vestAmount);
    });
  });

  describe("Transfers", function () {
    it("Should transfer tokens between accounts", async function () {
      const transferAmount = ethers.utils.parseEther("100");
      await token.transfer(addr1Address, transferAmount);

      expect(await token.balanceOf(addr1Address)).to.equal(transferAmount);
    });

    it("Should fail if sender doesn't have enough tokens", async function () {
      const initialBalance = await token.balanceOf(ownerAddress);
      await expect(
        token.connect(addr1).transfer(ownerAddress, ethers.utils.parseEther("1"))
      ).to.be.reverted;
    });

    it("Should update balances after transfers", async function () {
      const initialOwnerBalance = await token.balanceOf(ownerAddress);
      const transferAmount = ethers.utils.parseEther("100");

      await token.transfer(addr1Address, transferAmount);
      await token.transfer(addr2Address, transferAmount);

      const finalOwnerBalance = await token.balanceOf(ownerAddress);
      expect(finalOwnerBalance).to.equal(
        initialOwnerBalance.sub(transferAmount.mul(2))
      );

      const addr1Balance = await token.balanceOf(addr1Address);
      expect(addr1Balance).to.equal(transferAmount);

      const addr2Balance = await token.balanceOf(addr2Address);
      expect(addr2Balance).to.equal(transferAmount);
    });
  });
});
