import React, { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';

interface NFT {
  tokenId: string;
  projectId: string;
  owner: string;
  metadata: {
    location: string;
    verificationDate: Date;
    offsetAmount: number;
    projectType: string;
    description: string;
    imageUrl: string;
  };
  dynamicAttributes: {
    currentProgress: number;
    impactScore: number;
    verificationCount: number;
    visualTier: string;
  };
  retired: boolean;
  price?: number;
  orderId?: string;
}

interface Order {
  id: string;
  orderId: string;
  nftId: string;
  orderType: 'market' | 'limit' | 'bulk';
  price: number;
  seller: string;
  buyer?: string;
  status: 'active' | 'filled' | 'cancelled' | 'expired';
  timestamp: Date;
  expiresAt?: Date;
}

interface OrderBookEntry {
  price: number;
  quantity: number;
  orders: Order[];
}

export const Marketplace: React.FC = () => {
  const [nfts, setNfts] = useState<NFT[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderBook, setOrderBook] = useState<{
    bids: OrderBookEntry[];
    asks: OrderBookEntry[];
  }>({ bids: [], asks: [] });
  const [selectedNFT, setSelectedNFT] = useState<NFT | null>(null);
  const [filter, setFilter] = useState({
    projectType: 'all',
    priceRange: [0, 1000],
    tier: 'all',
    sortBy: 'price-asc'
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [orderForm, setOrderForm] = useState({
    type: 'market' as 'market' | 'limit' | 'bulk',
    price: 0,
    duration: 7
  });

  useEffect(() => {
    fetchMarketplaceData();
    const interval = setInterval(fetchMarketplaceData, 30000); // Update every 30s
    return () => clearInterval(interval);
  }, [filter]);

  const fetchMarketplaceData = async () => {
    try {
      // Fetch NFTs
      const nftsResponse = await fetch('/api/marketplace/nfts?' + new URLSearchParams({
        projectType: filter.projectType,
        minPrice: filter.priceRange[0].toString(),
        maxPrice: filter.priceRange[1].toString(),
        tier: filter.tier,
        sortBy: filter.sortBy
      }));
      const nftsData = await nftsResponse.json();
      setNfts(nftsData);

      // Fetch orders
      const ordersResponse = await fetch('/api/marketplace/orders');
      const ordersData = await ordersResponse.json();
      setOrders(ordersData);

      // Fetch order book
      const orderBookResponse = await fetch('/api/marketplace/orderbook');
      const orderBookData = await orderBookResponse.json();
      setOrderBook(orderBookData);

      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch marketplace data:', error);
      setLoading(false);
    }
  };

  const handleCreateOrder = async () => {
    if (!selectedNFT) return;

    try {
      const response = await fetch('/api/marketplace/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nftId: selectedNFT.tokenId,
          orderType: orderForm.type,
          price: orderForm.price,
          duration: orderForm.duration
        })
      });

      if (response.ok) {
        setShowOrderModal(false);
        fetchMarketplaceData();
      }
    } catch (error) {
      console.error('Failed to create order:', error);
    }
  };

  const handleFillOrder = async (orderId: string) => {
    try {
      const response = await fetch(`/api/marketplace/orders/${orderId}/fill`, {
        method: 'POST'
      });

      if (response.ok) {
        fetchMarketplaceData();
      }
    } catch (error) {
      console.error('Failed to fill order:', error);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    try {
      const response = await fetch(`/api/marketplace/orders/${orderId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        fetchMarketplaceData();
      }
    } catch (error) {
      console.error('Failed to cancel order:', error);
    }
  };

  const filteredNFTs = nfts.filter(nft => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        nft.metadata.location.toLowerCase().includes(query) ||
        nft.metadata.projectType.toLowerCase().includes(query) ||
        nft.projectId.toLowerCase().includes(query)
      );
    }
    return true;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Carbon Credit Marketplace</h1>
          <p className="text-gray-600">Trade verified carbon offset NFTs</p>
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <input
                type="text"
                placeholder="Search by location, project type, or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <select
              value={filter.projectType}
              onChange={(e) => setFilter({ ...filter, projectType: e.target.value })}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Project Types</option>
              <option value="reforestation">Reforestation</option>
              <option value="renewable-energy">Renewable Energy</option>
              <option value="ocean-cleanup">Ocean Cleanup</option>
              <option value="soil-carbon">Soil Carbon</option>
              <option value="direct-air-capture">Direct Air Capture</option>
            </select>
            <select
              value={filter.tier}
              onChange={(e) => setFilter({ ...filter, tier: e.target.value })}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Tiers</option>
              <option value="bronze">Bronze</option>
              <option value="silver">Silver</option>
              <option value="gold">Gold</option>
              <option value="platinum">Platinum</option>
            </select>
          </div>
          <div className="mt-4 flex items-center gap-4">
            <label className="text-sm font-medium text-gray-700">Price Range:</label>
            <input
              type="range"
              min="0"
              max="1000"
              value={filter.priceRange[1]}
              onChange={(e) =>
                setFilter({ ...filter, priceRange: [0, parseInt(e.target.value)] })
              }
              className="flex-1"
            />
            <span className="text-sm text-gray-600">
              ${filter.priceRange[0]} - ${filter.priceRange[1]}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* NFT Grid */}
          <div className="lg:col-span-2">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-semibold text-gray-900">
                Available NFTs ({filteredNFTs.length})
              </h2>
              <select
                value={filter.sortBy}
                onChange={(e) => setFilter({ ...filter, sortBy: e.target.value })}
                className="px-4 py-2 border border-gray-300 rounded-lg"
              >
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="impact-desc">Impact Score: High to Low</option>
                <option value="recent">Recently Listed</option>
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredNFTs.map((nft) => (
                <NFTCard
                  key={nft.tokenId}
                  nft={nft}
                  onSelect={setSelectedNFT}
                  onBuy={handleFillOrder}
                />
              ))}
            </div>
          </div>

          {/* Order Book */}
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Order Book</h2>
              
              {/* Asks (Sell Orders) */}
              <div className="mb-6">
                <h3 className="text-sm font-medium text-red-600 mb-2">ASKS (Sell)</h3>
                <div className="space-y-1">
                  {orderBook.asks.slice(0, 10).map((entry, index) => (
                    <div
                      key={index}
                      className="flex justify-between text-sm py-1 border-b border-gray-100"
                    >
                      <span className="text-red-600 font-medium">${entry.price.toFixed(2)}</span>
                      <span className="text-gray-600">{entry.quantity}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Current Price */}
              <div className="py-3 bg-gray-100 rounded text-center mb-6">
                <div className="text-2xl font-bold text-gray-900">
                  ${orderBook.asks[0]?.price.toFixed(2) || '0.00'}
                </div>
                <div className="text-xs text-gray-600">Last Trade Price</div>
              </div>

              {/* Bids (Buy Orders) */}
              <div>
                <h3 className="text-sm font-medium text-green-600 mb-2">BIDS (Buy)</h3>
                <div className="space-y-1">
                  {orderBook.bids.slice(0, 10).map((entry, index) => (
                    <div
                      key={index}
                      className="flex justify-between text-sm py-1 border-b border-gray-100"
                    >
                      <span className="text-green-600 font-medium">${entry.price.toFixed(2)}</span>
                      <span className="text-gray-600">{entry.quantity}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Recent Trades */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Recent Trades</h2>
              <div className="space-y-2">
                {orders
                  .filter((order) => order.status === 'filled')
                  .slice(0, 10)
                  .map((order) => (
                    <div
                      key={order.id}
                      className="flex justify-between text-sm py-2 border-b border-gray-100"
                    >
                      <span className="text-gray-600">
                        {new Date(order.timestamp).toLocaleTimeString()}
                      </span>
                      <span className="font-medium">${order.price.toFixed(2)}</span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>

        {/* NFT Detail Modal */}
        {selectedNFT && (
          <NFTDetailModal
            nft={selectedNFT}
            onClose={() => setSelectedNFT(null)}
            onCreateOrder={() => setShowOrderModal(true)}
            onBuy={handleFillOrder}
          />
        )}

        {/* Create Order Modal */}
        {showOrderModal && selectedNFT && (
          <CreateOrderModal
            nft={selectedNFT}
            orderForm={orderForm}
            setOrderForm={setOrderForm}
            onSubmit={handleCreateOrder}
            onClose={() => setShowOrderModal(false)}
          />
        )}
      </div>
    </div>
  );
};

// Sub-components
interface NFTCardProps {
  nft: NFT;
  onSelect: (nft: NFT) => void;
  onBuy: (orderId: string) => void;
}

const NFTCard: React.FC<NFTCardProps> = ({ nft, onSelect, onBuy }) => {
  const getTierColor = (tier: string) => {
    const colors: Record<string, string> = {
      bronze: 'bg-orange-100 text-orange-800',
      silver: 'bg-gray-100 text-gray-800',
      gold: 'bg-yellow-100 text-yellow-800',
      platinum: 'bg-purple-100 text-purple-800'
    };
    return colors[tier] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div
      className="bg-white rounded-lg shadow-lg overflow-hidden cursor-pointer hover:shadow-xl transition-shadow"
      onClick={() => onSelect(nft)}
    >
      <div className="relative h-48 bg-gradient-to-br from-green-400 to-blue-500">
        {nft.metadata.imageUrl ? (
          <img
            src={nft.metadata.imageUrl}
            alt={nft.projectId}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="flex items-center justify-center h-full text-white text-6xl">
            🌳
          </div>
        )}
        <div className="absolute top-2 right-2">
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold ${getTierColor(
              nft.dynamicAttributes.visualTier
            )}`}
          >
            {nft.dynamicAttributes.visualTier.toUpperCase()}
          </span>
        </div>
      </div>
      <div className="p-4">
        <h3 className="font-semibold text-gray-900 mb-1">{nft.projectId}</h3>
        <p className="text-sm text-gray-600 mb-2">{nft.metadata.location}</p>
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-gray-600">
            {nft.metadata.offsetAmount} tons CO₂
          </span>
          <span className="text-sm font-medium text-green-600">
            Impact: {nft.dynamicAttributes.impactScore}/1000
          </span>
        </div>
        <div className="flex items-center justify-between">
          {nft.price ? (
            <>
              <span className="text-2xl font-bold text-gray-900">${nft.price}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (nft.orderId) onBuy(nft.orderId);
                }}
                className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
              >
                Buy Now
              </button>
            </>
          ) : (
            <span className="text-gray-500">Not for sale</span>
          )}
        </div>
      </div>
    </div>
  );
};

interface NFTDetailModalProps {
  nft: NFT;
  onClose: () => void;
  onCreateOrder: () => void;
  onBuy: (orderId: string) => void;
}

const NFTDetailModal: React.FC<NFTDetailModalProps> = ({
  nft,
  onClose,
  onCreateOrder,
  onBuy
}) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-start mb-6">
            <h2 className="text-3xl font-bold text-gray-900">{nft.projectId}</h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 text-2xl"
            >
              ×
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <div className="h-64 bg-gradient-to-br from-green-400 to-blue-500 rounded-lg mb-4">
                {nft.metadata.imageUrl ? (
                  <img
                    src={nft.metadata.imageUrl}
                    alt={nft.projectId}
                    className="w-full h-full object-cover rounded-lg"
                  />
                ) : (
                  <div className="flex items-center justify-center h-full text-white text-8xl">
                    🌳
                  </div>
                )}
              </div>
              <p className="text-gray-700">{nft.metadata.description}</p>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-medium text-gray-600 mb-1">Location</h3>
                <p className="text-lg text-gray-900">{nft.metadata.location}</p>
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-600 mb-1">Carbon Offset</h3>
                <p className="text-lg text-gray-900">{nft.metadata.offsetAmount} tons CO₂</p>
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-600 mb-1">Project Type</h3>
                <p className="text-lg text-gray-900">{nft.metadata.projectType}</p>
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-600 mb-1">Verification Status</h3>
                <div className="flex items-center gap-2">
                  <span className="text-green-600">✓</span>
                  <span className="text-lg text-gray-900">
                    Verified {nft.dynamicAttributes.verificationCount} times
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-600 mb-1">Progress</h3>
                <div className="w-full bg-gray-200 rounded-full h-3 mb-1">
                  <div
                    className="bg-green-500 h-3 rounded-full"
                    style={{ width: `${nft.dynamicAttributes.currentProgress / 100}%` }}
                  ></div>
                </div>
                <p className="text-sm text-gray-600">
                  {(nft.dynamicAttributes.currentProgress / 100).toFixed(1)}% complete
                </p>
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-600 mb-1">Impact Score</h3>
                <p className="text-2xl font-bold text-green-600">
                  {nft.dynamicAttributes.impactScore}/1000
                </p>
              </div>

              {nft.price && (
                <div className="pt-4 border-t">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-sm font-medium text-gray-600">Price</span>
                    <span className="text-3xl font-bold text-gray-900">${nft.price}</span>
                  </div>
                  <button
                    onClick={() => nft.orderId && onBuy(nft.orderId)}
                    className="w-full px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors font-semibold"
                  >
                    Buy Now
                  </button>
                </div>
              )}

              {!nft.price && (
                <button
                  onClick={onCreateOrder}
                  className="w-full px-6 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors font-semibold"
                >
                  List for Sale
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface CreateOrderModalProps {
  nft: NFT;
  orderForm: any;
  setOrderForm: (form: any) => void;
  onSubmit: () => void;
  onClose: () => void;
}

const CreateOrderModal: React.FC<CreateOrderModalProps> = ({
  nft,
  orderForm,
  setOrderForm,
  onSubmit,
  onClose
}) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Create Sell Order</h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Order Type</label>
            <select
              value={orderForm.type}
              onChange={(e) => setOrderForm({ ...orderForm, type: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
            >
              <option value="market">Market Order</option>
              <option value="limit">Limit Order</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Price ($)</label>
            <input
              type="number"
              value={orderForm.price}
              onChange={(e) => setOrderForm({ ...orderForm, price: parseFloat(e.target.value) })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
              min="0"
              step="0.01"
            />
          </div>

          {orderForm.type === 'limit' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Duration (days)
              </label>
              <input
                type="number"
                value={orderForm.duration}
                onChange={(e) =>
                  setOrderForm({ ...orderForm, duration: parseInt(e.target.value) })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                min="1"
                max="30"
              />
            </div>
          )}

          <div className="pt-4 flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={onSubmit}
              className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
            >
              Create Order
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Marketplace;
