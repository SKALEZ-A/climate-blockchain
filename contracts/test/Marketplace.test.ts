import { expect } from 'chai';
import { ethers } from 'hardhat';
import { Marketplace, CarbonCreditNFT } from '../typechain-types';
import { SignerWithAddress } from '@nomiclabs/hardhat-ethers/signers';

describe('Marketplace', function () {
  let marketplace: Marketplace;
  let nft: CarbonCreditNFT;
  let owner: SignerWithAddress;
  let seller: SignerWithAddress;
  let buyer: SignerWithAddress;

  beforeEach(async function () {
    [owner, seller, buyer] = await ethers.getSigners();
    
    const NFTFactory = await ethers.getContractFactory('CarbonCreditNFT');
    nft = await NFTFactory.deploy();
    await nft.deployed();
    
    const MarketplaceFactory = await ethers.getContractFactory('Marketplace');
    marketplace = await MarketplaceFactory.deploy(nft.address);
    await marketplace.deployed();
    
    await nft.mint(seller.address, 'uri', 100);
    await nft.connect(seller).approve(marketplace.address, 1);
  });

  describe('Listing', function () {
    it('Should create a listing', async function () {
      const price = ethers.utils.parseEther('1');
      
      await marketplace.connect(seller).createListing(1, price);
      
      const listing = await marketplace.getListing(1);
      expect(listing.seller).to.equal(seller.address);
      expect(listing.price).to.equal(price);
      expect(listing.active).to.be.true;
    });

    it('Should emit ListingCreated event', async function () {
      const price = ethers.utils.parseEther('1');
      
      await expect(
        marketplace.connect(seller).createListing(1, price)
      ).to.emit(marketplace, 'ListingCreated')
        .withArgs(1, seller.address, price);
    });

    it('Should not allow non-owner to list', async function () {
      const price = ethers.utils.parseEther('1');
      
      await expect(
        marketplace.connect(buyer).createListing(1, price)
      ).to.be.revertedWith('Not token owner');
    });
  });

  describe('Purchasing', function () {
    beforeEach(async function () {
      const price = ethers.utils.parseEther('1');
      await marketplace.connect(seller).createListing(1, price);
    });

    it('Should allow purchase with correct price', async function () {
      const price = ethers.utils.parseEther('1');
      
      await marketplace.connect(buyer).purchase(1, { value: price });
      
      expect(await nft.ownerOf(1)).to.equal(buyer.address);
    });

    it('Should transfer funds to seller', async function () {
      const price = ethers.utils.parseEther('1');
      const sellerBalanceBefore = await seller.getBalance();
      
      await marketplace.connect(buyer).purchase(1, { value: price });
      
      const sellerBalanceAfter = await seller.getBalance();
      expect(sellerBalanceAfter).to.be.gt(sellerBalanceBefore);
    });

    it('Should revert if price is incorrect', async function () {
      const wrongPrice = ethers.utils.parseEther('0.5');
      
      await expect(
        marketplace.connect(buyer).purchase(1, { value: wrongPrice })
      ).to.be.revertedWith('Incorrect price');
    });

    it('Should mark listing as inactive after purchase', async function () {
      const price = ethers.utils.parseEther('1');
      
      await marketplace.connect(buyer).purchase(1, { value: price });
      
      const listing = await marketplace.getListing(1);
      expect(listing.active).to.be.false;
    });
  });

  describe('Canceling', function () {
    beforeEach(async function () {
      const price = ethers.utils.parseEther('1');
      await marketplace.connect(seller).createListing(1, price);
    });

    it('Should allow seller to cancel listing', async function () {
      await marketplace.connect(seller).cancelListing(1);
      
      const listing = await marketplace.getListing(1);
      expect(listing.active).to.be.false;
    });

    it('Should not allow non-seller to cancel', async function () {
      await expect(
        marketplace.connect(buyer).cancelListing(1)
      ).to.be.revertedWith('Not seller');
    });
  });

  describe('Marketplace Fee', function () {
    it('Should collect marketplace fee', async function () {
      const price = ethers.utils.parseEther('1');
      await marketplace.connect(seller).createListing(1, price);
      
      const marketplaceBalanceBefore = await ethers.provider.getBalance(marketplace.address);
      
      await marketplace.connect(buyer).purchase(1, { value: price });
      
      const marketplaceBalanceAfter = await ethers.provider.getBalance(marketplace.address);
      expect(marketplaceBalanceAfter).to.be.gt(marketplaceBalanceBefore);
    });
  });
});
