import React, { useState } from 'react';
import { NFT, NFTStatus } from '../types';
import { formatNumber, formatCurrency, formatDate } from '../utils/formatters';

interface NFTCardProps {
  nft: NFT;
  onBuy?: (nftId: string) => void;
  onSell?: (nftId: string) => void;
  onTransfer?: (nftId: string) => void;
  onViewDetails?: (nftId: string) => void;
  showActions?: boolean;
  isOwned?: boolean;
}

export const NFTCard: React.FC<NFTCardProps> = ({
  nft,
  onBuy,
  onSell,
  onTransfer,
  onViewDetails,
  showActions = true,
  isOwned = false,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const handleBuy = async () => {
    if (!onBuy) return;
    setIsLoading(true);
    try {
      await onBuy(nft.id);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSell = async () => {
    if (!onSell) return;
    setIsLoading(true);
    try {
      await onSell(nft.id);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTransfer = async () => {
    if (!onTransfer) return;
    setIsLoading(true);
    try {
      await onTransfer(nft.id);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = () => {
    const statusConfig = {
      [NFTStatus.MINTED]: { color: 'bg-green-500', text: 'Minted' },
      [NFTStatus.LISTED]: { color: 'bg-blue-500', text: 'For Sale' },
      [NFTStatus.SOLD]: { color: 'bg-gray-500', text: 'Sold' },
      [NFTStatus.TRANSFERRED]: { color: 'bg-purple-500', text: 'Transferred' },
      [NFTStatus.BURNED]: { color: 'bg-red-500', text: 'Burned' },
    };

    const config = statusConfig[nft.status] || statusConfig[NFTStatus.MINTED];

    return (
      <span className={`${config.color} text-white text-xs px-2 py-1 rounded-full font-semibold`}>
        {config.text}
      </span>
    );
  };

  const getRarityColor = () => {
    const rarityColors: Record<string, string> = {
      common: 'text-gray-600',
      uncommon: 'text-green-600',
      rare: 'text-blue-600',
      epic: 'text-purple-600',
      legendary: 'text-yellow-600',
    };
    return rarityColors[nft.rarity?.toLowerCase() || 'common'] || 'text-gray-600';
  };

  return (
    <div
      className="nft-card bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Image Container */}
      <div className="relative h-64 bg-gradient-to-br from-green-100 to-blue-100 overflow-hidden">
        {!imageError ? (
          <img
            src={nft.image}
            alt={nft.name}
            className={`w-full h-full object-cover transition-transform duration-500 ${
              isHovered ? 'scale-110' : 'scale-100'
            }`}
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <div className="text-center">
              <div className="text-6xl mb-2">🌱</div>
              <p className="text-gray-500">Image not available</p>
            </div>
          </div>
        )}

        {/* Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 right-3 flex justify-between items-start">
          {getStatusBadge()}
          {nft.verified && (
            <span className="bg-blue-500 text-white text-xs px-2 py-1 rounded-full font-semibold flex items-center">
              <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                  clipRule="evenodd"
                />
              </svg>
              Verified
            </span>
          )}
        </div>

        {/* Bottom Info */}
        <div className="absolute bottom-3 left-3 right-3">
          <h3 className="text-white text-xl font-bold mb-1 truncate">{nft.name}</h3>
          <p className="text-white/90 text-sm">Token #{nft.tokenId}</p>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        {/* Description */}
        <p className="text-gray-600 text-sm mb-4 line-clamp-2">{nft.description}</p>

        {/* Carbon Offset */}
        <div className="mb-4 p-3 bg-green-50 rounded-lg border border-green-200">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-green-900">Carbon Offset</span>
            <span className="text-lg font-bold text-green-600">
              {formatNumber(nft.carbonOffset)} kg CO₂
            </span>
          </div>
        </div>

        {/* Attributes Grid */}
        {nft.attributes && nft.attributes.length > 0 && (
          <div className="mb-4 grid grid-cols-2 gap-2">
            {nft.attributes.slice(0, 4).map((attr, index) => (
              <div key={index} className="p-2 bg-gray-50 rounded text-center">
                <div className="text-xs text-gray-500">{attr.trait_type}</div>
                <div className="text-sm font-semibold text-gray-800">{attr.value}</div>
              </div>
            ))}
          </div>
        )}

        {/* Rarity */}
        {nft.rarity && (
          <div className="mb-4 text-center">
            <span className={`${getRarityColor()} font-bold text-sm uppercase tracking-wide`}>
              ✨ {nft.rarity}
            </span>
          </div>
        )}

        {/* Price */}
        {nft.price && nft.status === NFTStatus.LISTED && (
          <div className="mb-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-blue-900">Price</span>
              <div className="text-right">
                <div className="text-xl font-bold text-blue-600">
                  {formatCurrency(nft.price)} {nft.currency || 'ETH'}
                </div>
                {nft.priceUSD && (
                  <div className="text-xs text-blue-500">≈ ${formatNumber(nft.priceUSD)}</div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Owner Info */}
        <div className="mb-4 flex items-center justify-between text-xs text-gray-500">
          <div>
            <span className="font-medium">Owner:</span>
            <span className="ml-1">{nft.owner.slice(0, 6)}...{nft.owner.slice(-4)}</span>
          </div>
          {nft.mintedAt && (
            <div>
              <span className="font-medium">Minted:</span>
              <span className="ml-1">{formatDate(nft.mintedAt)}</span>
            </div>
          )}
        </div>

        {/* Actions */}
        {showActions && (
          <div className="flex gap-2">
            {!isOwned && nft.status === NFTStatus.LISTED && onBuy && (
              <button
                onClick={handleBuy}
                disabled={isLoading}
                className="flex-1 bg-gradient-to-r from-green-500 to-blue-500 text-white py-2 px-4 rounded-lg font-semibold hover:from-green-600 hover:to-blue-600 transition-all duration-300 disabled:opacity-50"
              >
                {isLoading ? 'Processing...' : 'Buy Now'}
              </button>
            )}

            {isOwned && nft.status === NFTStatus.MINTED && onSell && (
              <button
                onClick={handleSell}
                disabled={isLoading}
                className="flex-1 bg-blue-500 text-white py-2 px-4 rounded-lg font-semibold hover:bg-blue-600 transition-all duration-300 disabled:opacity-50"
              >
                {isLoading ? 'Processing...' : 'List for Sale'}
              </button>
            )}

            {isOwned && onTransfer && (
              <button
                onClick={handleTransfer}
                disabled={isLoading}
                className="flex-1 bg-purple-500 text-white py-2 px-4 rounded-lg font-semibold hover:bg-purple-600 transition-all duration-300 disabled:opacity-50"
              >
                Transfer
              </button>
            )}

            {onViewDetails && (
              <button
                onClick={() => onViewDetails(nft.id)}
                className="flex-1 bg-gray-200 text-gray-800 py-2 px-4 rounded-lg font-semibold hover:bg-gray-300 transition-all duration-300"
              >
                Details
              </button>
            )}
          </div>
        )}

        {/* Fractional Ownership */}
        {nft.isFractional && (
          <div className="mt-4 p-2 bg-purple-50 rounded-lg border border-purple-200 text-center">
            <span className="text-xs font-semibold text-purple-700">
              🔷 Fractional Ownership Available
            </span>
          </div>
        )}
      </div>

      {/* Footer Stats */}
      <div className="px-4 py-3 bg-gray-50 border-t border-gray-200">
        <div className="flex items-center justify-between text-xs text-gray-600">
          <div className="flex items-center">
            <span className="mr-3">👁️ {formatNumber(nft.views || 0)}</span>
            <span>❤️ {formatNumber(nft.likes || 0)}</span>
          </div>
          {nft.lastSalePrice && (
            <div>
              Last Sale: {formatCurrency(nft.lastSalePrice)} {nft.currency || 'ETH'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NFTCard;
