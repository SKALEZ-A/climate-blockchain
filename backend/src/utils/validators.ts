import { z } from 'zod';
import validator from 'validator';

/**
 * Common validation schemas
 */
export const ValidationSchemas = {
  // User schemas
  email: z.string().email('Invalid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number')
    .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character'),
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be at most 30 characters')
    .regex(/^[a-zA-Z0-9_-]+$/, 'Username can only contain letters, numbers, underscores, and hyphens'),
  
  // Blockchain schemas
  ethereumAddress: z
    .string()
    .regex(/^0x[a-fA-F0-9]{40}$/, 'Invalid Ethereum address'),
  transactionHash: z
    .string()
    .regex(/^0x[a-fA-F0-9]{64}$/, 'Invalid transaction hash'),
  
  // Carbon action schemas
  carbonAmount: z
    .number()
    .positive('Carbon amount must be positive')
    .max(1000000, 'Carbon amount too large'),
  
  // Pagination schemas
  pagination: z.object({
    page: z.number().int().positive().default(1),
    limit: z.number().int().positive().max(100).default(20),
  }),

  // Date schemas
  dateRange: z.object({
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
  }).refine((data) => data.endDate > data.startDate, {
    message: 'End date must be after start date',
  }),

  // File upload schemas
  imageFile: z.object({
    mimetype: z.enum(['image/jpeg', 'image/png', 'image/gif', 'image/webp']),
    size: z.number().max(5 * 1024 * 1024, 'File size must be less than 5MB'),
  }),

  // NFT schemas
  nftMetadata: z.object({
    name: z.string().min(1).max(100),
    description: z.string().max(1000),
    image: z.string().url(),
    attributes: z.array(z.object({
      trait_type: z.string(),
      value: z.union([z.string(), z.number()]),
    })).optional(),
  }),

  // Marketplace schemas
  price: z.number().positive('Price must be positive').max(1000000000),
  
  // Challenge schemas
  challengeType: z.enum([
    'daily',
    'weekly',
    'monthly',
    'special',
    'community',
  ]),

  // Action type schemas
  actionType: z.enum([
    'recycle',
    'public_transport',
    'plant_tree',
    'renewable_energy',
    'reduce_waste',
    'water_conservation',
    'energy_efficiency',
    'sustainable_food',
    'carbon_offset',
    'education',
  ]),
};

/**
 * Validates an email address
 */
export function isValidEmail(email: string): boolean {
  return validator.isEmail(email);
}

/**
 * Validates an Ethereum address
 */
export function isValidEthereumAddress(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

/**
 * Validates a transaction hash
 */
export function isValidTransactionHash(hash: string): boolean {
  return /^0x[a-fA-F0-9]{64}$/.test(hash);
}

/**
 * Validates a URL
 */
export function isValidUrl(url: string): boolean {
  return validator.isURL(url, {
    protocols: ['http', 'https'],
    require_protocol: true,
  });
}

/**
 * Validates a phone number
 */
export function isValidPhoneNumber(phone: string): boolean {
  return validator.isMobilePhone(phone, 'any', { strictMode: false });
}

/**
 * Validates a date string
 */
export function isValidDate(date: string): boolean {
  return validator.isISO8601(date);
}

/**
 * Validates a UUID
 */
export function isValidUUID(uuid: string): boolean {
  return validator.isUUID(uuid);
}

/**
 * Validates a MongoDB ObjectId
 */
export function isValidObjectId(id: string): boolean {
  return /^[0-9a-fA-F]{24}$/.test(id);
}

/**
 * Sanitizes HTML input
 */
export function sanitizeHtml(html: string): string {
  return validator.escape(html);
}

/**
 * Validates and sanitizes user input
 */
export function sanitizeInput(input: string): string {
  return validator.trim(validator.escape(input));
}

/**
 * Validates a password strength
 */
export function validatePasswordStrength(password: string): {
  isValid: boolean;
  score: number;
  feedback: string[];
} {
  const feedback: string[] = [];
  let score = 0;

  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[a-z]/.test(password)) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (password.length < 8) {
    feedback.push('Password should be at least 8 characters long');
  }
  if (!/[a-z]/.test(password)) {
    feedback.push('Password should contain lowercase letters');
  }
  if (!/[A-Z]/.test(password)) {
    feedback.push('Password should contain uppercase letters');
  }
  if (!/[0-9]/.test(password)) {
    feedback.push('Password should contain numbers');
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    feedback.push('Password should contain special characters');
  }

  return {
    isValid: score >= 4,
    score,
    feedback,
  };
}

/**
 * Validates carbon action data
 */
export const validateCarbonAction = z.object({
  type: ValidationSchemas.actionType,
  amount: ValidationSchemas.carbonAmount,
  description: z.string().min(10).max(500),
  location: z.string().optional(),
  proof: z.string().url().optional(),
  metadata: z.record(z.any()).optional(),
});

/**
 * Validates user registration data
 */
export const validateUserRegistration = z.object({
  email: ValidationSchemas.email,
  password: ValidationSchemas.password,
  username: ValidationSchemas.username,
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  walletAddress: ValidationSchemas.ethereumAddress.optional(),
});

/**
 * Validates user login data
 */
export const validateUserLogin = z.object({
  email: ValidationSchemas.email,
  password: z.string().min(1),
});

/**
 * Validates NFT creation data
 */
export const validateNFTCreation = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(1000),
  carbonOffset: ValidationSchemas.carbonAmount,
  metadata: ValidationSchemas.nftMetadata,
  projectId: z.string().optional(),
});

/**
 * Validates marketplace listing data
 */
export const validateMarketplaceListing = z.object({
  nftId: z.string(),
  price: ValidationSchemas.price,
  currency: z.enum(['ETH', 'CAT', 'USDC']),
  duration: z.number().int().positive().max(365),
  description: z.string().max(500).optional(),
});

/**
 * Validates challenge creation data
 */
export const validateChallengeCreation = z.object({
  title: z.string().min(5).max(100),
  description: z.string().min(20).max(1000),
  type: ValidationSchemas.challengeType,
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  targetAmount: ValidationSchemas.carbonAmount,
  rewardAmount: z.number().positive(),
  maxParticipants: z.number().int().positive().optional(),
}).refine((data) => data.endDate > data.startDate, {
  message: 'End date must be after start date',
});

/**
 * Validates staking data
 */
export const validateStaking = z.object({
  amount: z.number().positive(),
  poolId: z.number().int().nonnegative(),
  duration: z.number().int().positive().optional(),
});

/**
 * Validates withdrawal data
 */
export const validateWithdrawal = z.object({
  amount: z.number().positive(),
  address: ValidationSchemas.ethereumAddress,
  currency: z.enum(['ETH', 'CAT', 'USDC']),
});

/**
 * Validates query parameters
 */
export const validateQueryParams = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).default('desc'),
  search: z.string().optional(),
  filter: z.record(z.any()).optional(),
});

/**
 * Validates file upload
 */
export const validateFileUpload = z.object({
  fieldname: z.string(),
  originalname: z.string(),
  encoding: z.string(),
  mimetype: z.string(),
  size: z.number().max(10 * 1024 * 1024, 'File size must be less than 10MB'),
  buffer: z.instanceof(Buffer).optional(),
  path: z.string().optional(),
});

/**
 * Custom validator for array of Ethereum addresses
 */
export function validateEthereumAddresses(addresses: string[]): boolean {
  return addresses.every(isValidEthereumAddress);
}

/**
 * Custom validator for date range
 */
export function validateDateRange(startDate: Date, endDate: Date): boolean {
  return endDate > startDate && startDate <= new Date();
}

/**
 * Custom validator for amount range
 */
export function validateAmountRange(
  amount: number,
  min: number,
  max: number
): boolean {
  return amount >= min && amount <= max;
}

/**
 * Validates JSON string
 */
export function isValidJSON(str: string): boolean {
  try {
    JSON.parse(str);
    return true;
  } catch {
    return false;
  }
}

/**
 * Validates hex color
 */
export function isValidHexColor(color: string): boolean {
  return /^#[0-9A-F]{6}$/i.test(color);
}

/**
 * Validates latitude and longitude
 */
export function isValidCoordinates(lat: number, lng: number): boolean {
  return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

/**
 * Validates IPFS hash
 */
export function isValidIPFSHash(hash: string): boolean {
  return /^Qm[1-9A-HJ-NP-Za-km-z]{44}$/.test(hash);
}

/**
 * Rate limit validator
 */
export function validateRateLimit(
  requests: number,
  windowMs: number,
  maxRequests: number
): boolean {
  return requests <= maxRequests;
}

export default {
  ValidationSchemas,
  isValidEmail,
  isValidEthereumAddress,
  isValidTransactionHash,
  isValidUrl,
  isValidPhoneNumber,
  isValidDate,
  isValidUUID,
  isValidObjectId,
  sanitizeHtml,
  sanitizeInput,
  validatePasswordStrength,
  validateCarbonAction,
  validateUserRegistration,
  validateUserLogin,
  validateNFTCreation,
  validateMarketplaceListing,
  validateChallengeCreation,
  validateStaking,
  validateWithdrawal,
  validateQueryParams,
  validateFileUpload,
  validateEthereumAddresses,
  validateDateRange,
  validateAmountRange,
  isValidJSON,
  isValidHexColor,
  isValidCoordinates,
  isValidIPFSHash,
  validateRateLimit,
};
