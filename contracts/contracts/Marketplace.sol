// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";

/**
 * @title Marketplace
 * @dev Decentralized marketplace for trading carbon credit NFTs
 */
contract Marketplace is AccessControl, ReentrancyGuard, Pausable {
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    
    IERC721 public nftContract;
    IERC20 public paymentToken;
    
    uint256 public platformFee = 250; // 2.5% in basis points
    uint256 public constant MAX_FEE = 1000; // 10% maximum
    address public feeRecipient;
    
    uint256 private _orderIds;
    
    enum OrderType {
        Market,
        Limit,
        Bulk
    }
    
    enum OrderStatus {
        Active,
        Filled,
        Cancelled,
        Expired
    }
    
    struct Order {
        uint256 orderId;
        address seller;
        address buyer;
        uint256 tokenId;
        uint256 price;
        OrderType orderType;
        OrderStatus status;
        uint256 createdAt;
        uint256 expiresAt;
        uint256 filledAt;
    }
    
    struct BulkOrder {
        uint256[] tokenIds;
        uint256 totalPrice;
        uint256 discountPercent;
    }
    
    mapping(uint256 => Order) public orders;
    mapping(uint256 => BulkOrder) public bulkOrders;
    mapping(uint256 => uint256) public tokenToOrder; // tokenId => orderId
    mapping(address => uint256[]) public userOrders;
    
    // Order book for limit orders
    mapping(uint256 => uint256[]) public buyOrders; // price => orderIds
    mapping(uint256 => uint256[]) public sellOrders; // price => orderIds
    
    event OrderCreated(
        uint256 indexed orderId,
        address indexed seller,
        uint256 indexed tokenId,
        uint256 price,
        OrderType orderType
    );
    event OrderFilled(
        uint256 indexed orderId,
        address indexed buyer,
        uint256 price,
        uint256 fee
    );
    event OrderCancelled(uint256 indexed orderId);
    event BulkOrderCreated(
        uint256 indexed orderId,
        address indexed seller,
        uint256[] tokenIds,
        uint256 totalPrice
    );
    event PlatformFeeUpdated(uint256 newFee);
    
    constructor(
        address _nftContract,
        address _paymentToken,
        address _feeRecipient
    ) {
        require(_nftContract != address(0), "Invalid NFT contract");
        require(_paymentToken != address(0), "Invalid payment token");
        require(_feeRecipient != address(0), "Invalid fee recipient");
        
        nftContract = IERC721(_nftContract);
        paymentToken = IERC20(_paymentToken);
        feeRecipient = _feeRecipient;
        
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
    }
    
    /**
     * @dev Create a market order (immediate sale at current price)
     */
    function createMarketOrder(
        uint256 tokenId,
        uint256 price
    ) external whenNotPaused nonReentrant returns (uint256) {
        require(price > 0, "Price must be positive");
        require(nftContract.ownerOf(tokenId) == msg.sender, "Not token owner");
        require(tokenToOrder[tokenId] == 0, "Token already listed");
        
        _orderIds++;
        uint256 orderId = _orderIds;
        
        orders[orderId] = Order({
            orderId: orderId,
            seller: msg.sender,
            buyer: address(0),
            tokenId: tokenId,
            price: price,
            orderType: OrderType.Market,
            status: OrderStatus.Active,
            createdAt: block.timestamp,
            expiresAt: 0,
            filledAt: 0
        });
        
        tokenToOrder[tokenId] = orderId;
        userOrders[msg.sender].push(orderId);
        
        // Transfer NFT to marketplace
        nftContract.transferFrom(msg.sender, address(this), tokenId);
        
        emit OrderCreated(orderId, msg.sender, tokenId, price, OrderType.Market);
        
        return orderId;
    }
    
    /**
     * @dev Create a limit order (sale at specific price with expiration)
     */
    function createLimitOrder(
        uint256 tokenId,
        uint256 price,
        uint256 duration
    ) external whenNotPaused nonReentrant returns (uint256) {
        require(price > 0, "Price must be positive");
        require(duration > 0 && duration <= 30 days, "Invalid duration");
        require(nftContract.ownerOf(tokenId) == msg.sender, "Not token owner");
        require(tokenToOrder[tokenId] == 0, "Token already listed");
        
        _orderIds++;
        uint256 orderId = _orderIds;
        
        uint256 expiresAt = block.timestamp + duration;
        
        orders[orderId] = Order({
            orderId: orderId,
            seller: msg.sender,
            buyer: address(0),
            tokenId: tokenId,
            price: price,
            orderType: OrderType.Limit,
            status: OrderStatus.Active,
            createdAt: block.timestamp,
            expiresAt: expiresAt,
            filledAt: 0
        });
        
        tokenToOrder[tokenId] = orderId;
        userOrders[msg.sender].push(orderId);
        sellOrders[price].push(orderId);
        
        // Transfer NFT to marketplace
        nftContract.transferFrom(msg.sender, address(this), tokenId);
        
        emit OrderCreated(orderId, msg.sender, tokenId, price, OrderType.Limit);
        
        return orderId;
    }
    
    /**
     * @dev Create bulk order for multiple NFTs with discount
     */
    function createBulkOrder(
        uint256[] memory tokenIds,
        uint256 pricePerToken,
        uint256 discountPercent
    ) external whenNotPaused nonReentrant returns (uint256) {
        require(tokenIds.length >= 3, "Minimum 3 tokens for bulk");
        require(tokenIds.length <= 100, "Maximum 100 tokens per bulk");
        require(pricePerToken > 0, "Price must be positive");
        require(discountPercent <= 50, "Max 50% discount");
        
        _orderIds++;
        uint256 orderId = _orderIds;
        
        uint256 totalPrice = (pricePerToken * tokenIds.length * (100 - discountPercent)) / 100;
        
        for (uint256 i = 0; i < tokenIds.length; i++) {
            require(nftContract.ownerOf(tokenIds[i]) == msg.sender, "Not owner of all tokens");
            require(tokenToOrder[tokenIds[i]] == 0, "Token already listed");
            
            tokenToOrder[tokenIds[i]] = orderId;
            nftContract.transferFrom(msg.sender, address(this), tokenIds[i]);
        }
        
        orders[orderId] = Order({
            orderId: orderId,
            seller: msg.sender,
            buyer: address(0),
            tokenId: 0, // Not used for bulk
            price: totalPrice,
            orderType: OrderType.Bulk,
            status: OrderStatus.Active,
            createdAt: block.timestamp,
            expiresAt: 0,
            filledAt: 0
        });
        
        bulkOrders[orderId] = BulkOrder({
            tokenIds: tokenIds,
            totalPrice: totalPrice,
            discountPercent: discountPercent
        });
        
        userOrders[msg.sender].push(orderId);
        
        emit BulkOrderCreated(orderId, msg.sender, tokenIds, totalPrice);
        
        return orderId;
    }
    
    /**
     * @dev Fill an order (buy NFT)
     */
    function fillOrder(uint256 orderId) external whenNotPaused nonReentrant {
        Order storage order = orders[orderId];
        
        require(order.status == OrderStatus.Active, "Order not active");
        require(order.seller != msg.sender, "Cannot buy own order");
        
        if (order.expiresAt > 0) {
            require(block.timestamp <= order.expiresAt, "Order expired");
        }
        
        uint256 price = order.price;
        uint256 fee = (price * platformFee) / 10000;
        uint256 sellerAmount = price - fee;
        
        // Transfer payment
        require(
            paymentToken.transferFrom(msg.sender, order.seller, sellerAmount),
            "Payment to seller failed"
        );
        require(
            paymentToken.transferFrom(msg.sender, feeRecipient, fee),
            "Fee payment failed"
        );
        
        // Transfer NFT(s)
        if (order.orderType == OrderType.Bulk) {
            BulkOrder memory bulkOrder = bulkOrders[orderId];
            for (uint256 i = 0; i < bulkOrder.tokenIds.length; i++) {
                nftContract.transferFrom(address(this), msg.sender, bulkOrder.tokenIds[i]);
                delete tokenToOrder[bulkOrder.tokenIds[i]];
            }
        } else {
            nftContract.transferFrom(address(this), msg.sender, order.tokenId);
            delete tokenToOrder[order.tokenId];
        }
        
        // Update order
        order.buyer = msg.sender;
        order.status = OrderStatus.Filled;
        order.filledAt = block.timestamp;
        
        userOrders[msg.sender].push(orderId);
        
        emit OrderFilled(orderId, msg.sender, price, fee);
    }
    
    /**
     * @dev Cancel an active order
     */
    function cancelOrder(uint256 orderId) external nonReentrant {
        Order storage order = orders[orderId];
        
        require(order.seller == msg.sender, "Not order creator");
        require(order.status == OrderStatus.Active, "Order not active");
        
        order.status = OrderStatus.Cancelled;
        
        // Return NFT(s) to seller
        if (order.orderType == OrderType.Bulk) {
            BulkOrder memory bulkOrder = bulkOrders[orderId];
            for (uint256 i = 0; i < bulkOrder.tokenIds.length; i++) {
                nftContract.transferFrom(address(this), msg.sender, bulkOrder.tokenIds[i]);
                delete tokenToOrder[bulkOrder.tokenIds[i]];
            }
        } else {
            nftContract.transferFrom(address(this), msg.sender, order.tokenId);
            delete tokenToOrder[order.tokenId];
        }
        
        emit OrderCancelled(orderId);
    }
    
    /**
     * @dev Get active orders for a price point
     */
    function getOrdersAtPrice(uint256 price) external view returns (uint256[] memory) {
        return sellOrders[price];
    }
    
    /**
     * @dev Get user's order history
     */
    function getUserOrders(address user) external view returns (uint256[] memory) {
        return userOrders[user];
    }
    
    /**
     * @dev Update platform fee
     */
    function setPlatformFee(uint256 newFee) external onlyRole(ADMIN_ROLE) {
        require(newFee <= MAX_FEE, "Fee exceeds maximum");
        platformFee = newFee;
        emit PlatformFeeUpdated(newFee);
    }
    
    /**
     * @dev Update fee recipient
     */
    function setFeeRecipient(address newRecipient) external onlyRole(ADMIN_ROLE) {
        require(newRecipient != address(0), "Invalid address");
        feeRecipient = newRecipient;
    }
    
    function pause() external onlyRole(ADMIN_ROLE) {
        _pause();
    }
    
    function unpause() external onlyRole(ADMIN_ROLE) {
        _unpause();
    }
}
