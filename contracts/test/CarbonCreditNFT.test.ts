import { expect } from 'chai';
import { ethers } from 'hardhat';
import { CarbonCreditNFT } from '../typechain-types';
import { SignerWithAddress } from '@nomiclabs/hardhat-ethers/signers';

describe('CarbonCreditNFT', function () {
  let carbonCreditNFT: CarbonCreditNFT;
  let owner: SignerWithAddress;
  let addr1: SignerWithAddress;
  let addr2: SignerWithAddress;

  beforeEach(async function () {
    [owner, addr1, addr2] = await ethers.getSigners();
    
    const CarbonCreditNFTFactory = await ethers.getContractFactory('CarbonCreditNFT');
    carbonCreditNFT = await CarbonCreditNFTFactory.deploy();
    await carbonCreditNFT.deployed();
  });

  describe('Deployment', function () {
    it('Should set the right owner', async function () {
      expect(await carbonCreditNFT.owner()).to.equal(owner.address);
    });

    it('Should have correct name and symbol', async function () {
      expect(await carbonCreditNFT.name()).to.equal('Carbon Credit NFT');
      expect(await carbonCreditNFT.symbol()).to.equal('CCNFT');
    });
  });

  describe('Minting', function () {
    it('Should mint a new NFT', async function () {
      const tokenURI = 'ipfs://QmTest123';
      const carbonOffset = ethers.utils.parseEther('100');
      
      await carbonCreditNFT.mint(addr1.address, tokenURI, carbonOffset);
      
      expect(await carbonCreditNFT.ownerOf(1)).to.equal(addr1.address);
      expect(await carbonCreditNFT.tokenURI(1)).to.equal(tokenURI);
    });

    it('Should increment token IDs', async function () {
      await carbonCreditNFT.mint(addr1.address, 'uri1', 100);
      await carbonCreditNFT.mint(addr2.address, 'uri2', 200);
      
      expect(await carbonCreditNFT.ownerOf(1)).to.equal(addr1.address);
      expect(await carbonCreditNFT.ownerOf(2)).to.equal(addr2.address);
    });

    it('Should only allow owner to mint', async function () {
      await expect(
        carbonCreditNFT.connect(addr1).mint(addr2.address, 'uri', 100)
      ).to.be.revertedWith('Ownable: caller is not the owner');
    });
  });

  describe('Transfers', function () {
    beforeEach(async function () {
      await carbonCreditNFT.mint(addr1.address, 'uri', 100);
    });

    it('Should transfer NFT between accounts', async function () {
      await carbonCreditNFT.connect(addr1).transferFrom(addr1.address, addr2.address, 1);
      expect(await carbonCreditNFT.ownerOf(1)).to.equal(addr2.address);
    });

    it('Should emit Transfer event', async function () {
      await expect(
        carbonCreditNFT.connect(addr1).transferFrom(addr1.address, addr2.address, 1)
      ).to.emit(carbonCreditNFT, 'Transfer')
        .withArgs(addr1.address, addr2.address, 1);
    });
  });

  describe('Burning', function () {
    beforeEach(async function () {
      await carbonCreditNFT.mint(addr1.address, 'uri', 100);
    });

    it('Should burn NFT', async function () {
      await carbonCreditNFT.connect(addr1).burn(1);
      
      await expect(
        carbonCreditNFT.ownerOf(1)
      ).to.be.revertedWith('ERC721: invalid token ID');
    });

    it('Should only allow owner to burn', async function () {
      await expect(
        carbonCreditNFT.connect(addr2).burn(1)
      ).to.be.revertedWith('Not token owner');
    });
  });

  describe('Carbon Offset Tracking', function () {
    it('Should track carbon offset for each NFT', async function () {
      const offset1 = ethers.utils.parseEther('100');
      const offset2 = ethers.utils.parseEther('250');
      
      await carbonCreditNFT.mint(addr1.address, 'uri1', offset1);
      await carbonCreditNFT.mint(addr2.address, 'uri2', offset2);
      
      expect(await carbonCreditNFT.getCarbonOffset(1)).to.equal(offset1);
      expect(await carbonCreditNFT.getCarbonOffset(2)).to.equal(offset2);
    });

    it('Should calculate total carbon offset', async function () {
      await carbonCreditNFT.mint(addr1.address, 'uri1', 100);
      await carbonCreditNFT.mint(addr1.address, 'uri2', 200);
      await carbonCreditNFT.mint(addr2.address, 'uri3', 150);
      
      expect(await carbonCreditNFT.getTotalCarbonOffset()).to.equal(450);
    });
  });
});
