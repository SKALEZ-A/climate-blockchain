import { ethers } from 'ethers';
import { logger } from '../utils/logger';

export class BlockchainService {
  private provider: ethers.JsonRpcProvider;
  private wallet: ethers.Wallet;
  private tokenContract: ethers.Contract;
  private nftContract: ethers.Contract;
  private rewardContract: ethers.Contract;
  private marketplaceContract: ethers.Contract;

  constructor() {
    const rpcUrl = process.env.RPC_URL || 'https://polygon-mumbai.g.alchemy.com/v2/your-api-key';
    const privateKey = process.env.PRIVATE_KEY || '';

    this.provider = new ethers.JsonRpcProvider(rpcUrl);
    this.wallet = new ethers.Wallet(privateKey, this.provider);

    // Contract ABIs (simplified for demonstration)
    const tokenABI = [
      'function mint(address to, uint256 amount) public',
      'function balanceOf(address account) public view returns (uint256)',
      'function transfer(address to, uint256 amount) public returns (bool)'
    ];

    const nftABI = [
      'function mint(address to, string memory uri) public returns (uint256)',
      'function ownerOf(uint256 tokenId) public view returns (address)',
      'function transferFrom(address from, address to, uint256 tokenId) public'
    ];

    const rewardABI = [
      'function distributeReward(address user, uint256 amount, bytes32 actionId) public',
      'function calculateReward(uint256 carbonReduced) public view returns (uint256)'
    ];

    const marketplaceABI = [
      'function createOrder(uint256 tokenId, uint256 price) public',
      'function fillOrder(uint256 orderId) public payable',
      'function cancelOrder(uint256 orderId) public'
    ];

    const tokenAddress = process.env.TOKEN_CONTRACT_ADDRESS || '';
    const nftAddress = process.env.NFT_CONTRACT_ADDRESS || '';
    const rewardAddress = process.env.REWARD_CONTRACT_ADDRESS || '';
    const marketplaceAddress = process.env.MARKETPLACE_CONTRACT_ADDRESS || '';

    this.tokenContract = new ethers.Contract(tokenAddress, tokenABI, this.wallet);
    this.nftContract = new ethers.Contract(nftAddress, nftABI, this.wallet);
    this.rewardContract = new ethers.Contract(rewardAddress, rewardABI, this.wallet);
    this.marketplaceContract = new ethers.Contract(marketplaceAddress, marketplaceABI, this.wallet);
  }

  async mintRewardTokens(userAddress: string, amount: number): Promise<string> {
    try {
      logger.info('Minting reward tokens', { userAddress, amount });

      const amountInWei = ethers.parseUnits(amount.toString(), 18);
      const tx = await this.tokenContract.mint(userAddress, amountInWei);
      const receipt = await tx.wait();

      logger.info('Tokens minted successfully', {
        transactionHash: receipt.hash,
        userAddress,
        amount
      });

      return receipt.hash;
    } catch (error) {
      logger.error('Error minting tokens:', error);
      throw new Error('Failed to mint reward tokens');
    }
  }

  async getTokenBalance(userAddress: string): Promise<number> {
    try {
      const balance = await this.tokenContract.balanceOf(userAddress);
      return Number(ethers.formatUnits(balance, 18));
    } catch (error) {
      logger.error('Error getting token balance:', error);
      throw new Error('Failed to get token balance');
    }
  }

  async mintNFT(userAddress: string, tokenURI: string): Promise<{ tokenId: string; txHash: string }> {
    try {
      logger.info('Minting NFT', { userAddress, tokenURI });

      const tx = await this.nftContract.mint(userAddress, tokenURI);
      const receipt = await tx.wait();

      // Extract tokenId from event logs
      const tokenId = receipt.logs[0].topics[3];

      logger.info('NFT minted successfully', {
        transactionHash: receipt.hash,
        tokenId,
        userAddress
      });

      return {
        tokenId: tokenId.toString(),
        txHash: receipt.hash
      };
    } catch (error) {
      logger.error('Error minting NFT:', error);
      throw new Error('Failed to mint NFT');
    }
  }

  async getNFTOwner(tokenId: string): Promise<string> {
    try {
      const owner = await this.nftContract.ownerOf(tokenId);
      return owner;
    } catch (error) {
      logger.error('Error getting NFT owner:', error);
      throw new Error('Failed to get NFT owner');
    }
  }

  async transferNFT(from: string, to: string, tokenId: string): Promise<string> {
    try {
      logger.info('Transferring NFT', { from, to, tokenId });

      const tx = await this.nftContract.transferFrom(from, to, tokenId);
      const receipt = await tx.wait();

      logger.info('NFT transferred successfully', {
        transactionHash: receipt.hash,
        from,
        to,
        tokenId
      });

      return receipt.hash;
    } catch (error) {
      logger.error('Error transferring NFT:', error);
      throw new Error('Failed to transfer NFT');
    }
  }

  async distributeReward(userAddress: string, carbonReduced: number, actionId: string): Promise<string> {
    try {
      logger.info('Distributing reward', { userAddress, carbonReduced, actionId });

      const actionIdBytes = ethers.id(actionId);
      const tx = await this.rewardContract.distributeReward(
        userAddress,
        carbonReduced,
        actionIdBytes
      );
      const receipt = await tx.wait();

      logger.info('Reward distributed successfully', {
        transactionHash: receipt.hash,
        userAddress,
        carbonReduced
      });

      return receipt.hash;
    } catch (error) {
      logger.error('Error distributing reward:', error);
      throw new Error('Failed to distribute reward');
    }
  }

  async calculateReward(carbonReduced: number): Promise<number> {
    try {
      const reward = await this.rewardContract.calculateReward(carbonReduced);
      return Number(ethers.formatUnits(reward, 18));
    } catch (error) {
      logger.error('Error calculating reward:', error);
      throw new Error('Failed to calculate reward');
    }
  }

  async createMarketplaceOrder(tokenId: string, price: number): Promise<string> {
    try {
      logger.info('Creating marketplace order', { tokenId, price });

      const priceInWei = ethers.parseEther(price.toString());
      const tx = await this.marketplaceContract.createOrder(tokenId, priceInWei);
      const receipt = await tx.wait();

      logger.info('Marketplace order created', {
        transactionHash: receipt.hash,
        tokenId,
        price
      });

      return receipt.hash;
    } catch (error) {
      logger.error('Error creating marketplace order:', error);
      throw new Error('Failed to create marketplace order');
    }
  }

  async fillMarketplaceOrder(orderId: string, price: number): Promise<string> {
    try {
      logger.info('Filling marketplace order', { orderId, price });

      const priceInWei = ethers.parseEther(price.toString());
      const tx = await this.marketplaceContract.fillOrder(orderId, { value: priceInWei });
      const receipt = await tx.wait();

      logger.info('Marketplace order filled', {
        transactionHash: receipt.hash,
        orderId
      });

      return receipt.hash;
    } catch (error) {
      logger.error('Error filling marketplace order:', error);
      throw new Error('Failed to fill marketplace order');
    }
  }

  async getGasPrice(): Promise<string> {
    try {
      const feeData = await this.provider.getFeeData();
      return ethers.formatUnits(feeData.gasPrice || 0, 'gwei');
    } catch (error) {
      logger.error('Error getting gas price:', error);
      throw new Error('Failed to get gas price');
    }
  }

  async getBlockNumber(): Promise<number> {
    try {
      return await this.provider.getBlockNumber();
    } catch (error) {
      logger.error('Error getting block number:', error);
      throw new Error('Failed to get block number');
    }
  }

  async getTransactionReceipt(txHash: string): Promise<any> {
    try {
      return await this.provider.getTransactionReceipt(txHash);
    } catch (error) {
      logger.error('Error getting transaction receipt:', error);
      throw new Error('Failed to get transaction receipt');
    }
  }
}
