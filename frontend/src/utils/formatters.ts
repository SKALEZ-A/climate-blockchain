/**
 * Formats a number with commas and optional decimal places
 */
export function formatNumber(value: number, decimals: number = 2): string {
  if (isNaN(value)) return '0';
  
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  }).format(value);
}

/**
 * Formats a currency value
 */
export function formatCurrency(
  value: number,
  currency: string = 'USD',
  decimals: number = 2
): string {
  if (isNaN(value)) return '$0.00';

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

/**
 * Formats a cryptocurrency value
 */
export function formatCrypto(value: number, symbol: string = 'ETH', decimals: number = 4): string {
  if (isNaN(value)) return `0 ${symbol}`;
  
  return `${formatNumber(value, decimals)} ${symbol}`;
}

/**
 * Formats a date to a readable string
 */
export function formatDate(date: Date | string, format: 'short' | 'long' | 'relative' = 'short'): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;

  if (isNaN(dateObj.getTime())) return 'Invalid date';

  if (format === 'relative') {
    return formatRelativeTime(dateObj);
  }

  const options: Intl.DateTimeFormatOptions =
    format === 'long'
      ? { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }
      : { year: 'numeric', month: 'short', day: 'numeric' };

  return new Intl.DateTimeFormat('en-US', options).format(dateObj);
}

/**
 * Formats a date to relative time (e.g., "2 hours ago")
 */
export function formatRelativeTime(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - dateObj.getTime()) / 1000);

  if (diffInSeconds < 60) return 'just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`;
  if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 604800)} weeks ago`;
  if (diffInSeconds < 31536000) return `${Math.floor(diffInSeconds / 2592000)} months ago`;
  
  return `${Math.floor(diffInSeconds / 31536000)} years ago`;
}

/**
 * Formats a duration in seconds to a readable string
 */
export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  if (seconds < 86400) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
  
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  return `${days}d ${hours}h`;
}

/**
 * Formats a percentage
 */
export function formatPercentage(value: number, decimals: number = 2): string {
  if (isNaN(value)) return '0%';
  
  return `${formatNumber(value, decimals)}%`;
}

/**
 * Formats a file size
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

/**
 * Formats an Ethereum address
 */
export function formatAddress(address: string, startChars: number = 6, endChars: number = 4): string {
  if (!address || address.length < startChars + endChars) return address;
  
  return `${address.slice(0, startChars)}...${address.slice(-endChars)}`;
}

/**
 * Formats a transaction hash
 */
export function formatTxHash(hash: string, startChars: number = 10, endChars: number = 8): string {
  if (!hash || hash.length < startChars + endChars) return hash;
  
  return `${hash.slice(0, startChars)}...${hash.slice(-endChars)}`;
}

/**
 * Formats a large number with K, M, B suffixes
 */
export function formatCompactNumber(value: number): string {
  if (isNaN(value)) return '0';
  
  if (value < 1000) return formatNumber(value, 0);
  if (value < 1000000) return `${formatNumber(value / 1000, 1)}K`;
  if (value < 1000000000) return `${formatNumber(value / 1000000, 1)}M`;
  
  return `${formatNumber(value / 1000000000, 1)}B`;
}

/**
 * Formats carbon offset amount
 */
export function formatCarbonOffset(kg: number): string {
  if (kg < 1000) return `${formatNumber(kg, 2)} kg CO₂`;
  if (kg < 1000000) return `${formatNumber(kg / 1000, 2)} tons CO₂`;
  
  return `${formatNumber(kg / 1000000, 2)} kilotons CO₂`;
}

/**
 * Formats a phone number
 */
export function formatPhoneNumber(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  
  if (cleaned.length === 10) {
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
  }
  
  if (cleaned.length === 11) {
    return `+${cleaned[0]} (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)}-${cleaned.slice(7)}`;
  }
  
  return phone;
}

/**
 * Formats a credit card number
 */
export function formatCreditCard(cardNumber: string): string {
  const cleaned = cardNumber.replace(/\s/g, '');
  const groups = cleaned.match(/.{1,4}/g);
  
  return groups ? groups.join(' ') : cardNumber;
}

/**
 * Formats a URL to display format
 */
export function formatUrl(url: string): string {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname.replace('www.', '');
  } catch {
    return url;
  }
}

/**
 * Formats a username with @ prefix
 */
export function formatUsername(username: string): string {
  return username.startsWith('@') ? username : `@${username}`;
}

/**
 * Formats a list of items with commas and "and"
 */
export function formatList(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

/**
 * Formats a temperature
 */
export function formatTemperature(celsius: number, unit: 'C' | 'F' = 'C'): string {
  if (unit === 'F') {
    const fahrenheit = (celsius * 9) / 5 + 32;
    return `${formatNumber(fahrenheit, 1)}°F`;
  }
  
  return `${formatNumber(celsius, 1)}°C`;
}

/**
 * Formats a distance
 */
export function formatDistance(meters: number, unit: 'metric' | 'imperial' = 'metric'): string {
  if (unit === 'imperial') {
    const miles = meters * 0.000621371;
    if (miles < 0.1) {
      const feet = meters * 3.28084;
      return `${formatNumber(feet, 0)} ft`;
    }
    return `${formatNumber(miles, 2)} mi`;
  }
  
  if (meters < 1000) {
    return `${formatNumber(meters, 0)} m`;
  }
  
  return `${formatNumber(meters / 1000, 2)} km`;
}

/**
 * Formats a weight
 */
export function formatWeight(kg: number, unit: 'metric' | 'imperial' = 'metric'): string {
  if (unit === 'imperial') {
    const pounds = kg * 2.20462;
    return `${formatNumber(pounds, 2)} lbs`;
  }
  
  if (kg < 1) {
    return `${formatNumber(kg * 1000, 0)} g`;
  }
  
  return `${formatNumber(kg, 2)} kg`;
}

/**
 * Formats a time range
 */
export function formatTimeRange(startDate: Date, endDate: Date): string {
  const start = formatDate(startDate, 'short');
  const end = formatDate(endDate, 'short');
  
  return `${start} - ${end}`;
}

/**
 * Formats a score or rating
 */
export function formatScore(score: number, maxScore: number = 100): string {
  return `${formatNumber(score, 0)}/${formatNumber(maxScore, 0)}`;
}

/**
 * Formats a rank
 */
export function formatRank(rank: number): string {
  const suffix = ['th', 'st', 'nd', 'rd'];
  const v = rank % 100;
  
  return rank + (suffix[(v - 20) % 10] || suffix[v] || suffix[0]);
}

/**
 * Formats a boolean to Yes/No
 */
export function formatBoolean(value: boolean): string {
  return value ? 'Yes' : 'No';
}

/**
 * Formats an array to a comma-separated string
 */
export function formatArray(arr: any[], limit: number = 3): string {
  if (arr.length === 0) return 'None';
  if (arr.length <= limit) return arr.join(', ');
  
  return `${arr.slice(0, limit).join(', ')} +${arr.length - limit} more`;
}

/**
 * Formats a JSON object to a pretty string
 */
export function formatJSON(obj: any, indent: number = 2): string {
  try {
    return JSON.stringify(obj, null, indent);
  } catch {
    return String(obj);
  }
}

/**
 * Capitalizes the first letter of a string
 */
export function capitalize(str: string): string {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

/**
 * Converts a string to title case
 */
export function toTitleCase(str: string): string {
  return str
    .toLowerCase()
    .split(' ')
    .map((word) => capitalize(word))
    .join(' ');
}

/**
 * Truncates a string with ellipsis
 */
export function truncate(str: string, maxLength: number = 50): string {
  if (str.length <= maxLength) return str;
  return `${str.slice(0, maxLength)}...`;
}

/**
 * Formats a slug to a readable title
 */
export function slugToTitle(slug: string): string {
  return slug
    .split('-')
    .map((word) => capitalize(word))
    .join(' ');
}

/**
 * Formats a title to a slug
 */
export function titleToSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

export default {
  formatNumber,
  formatCurrency,
  formatCrypto,
  formatDate,
  formatRelativeTime,
  formatDuration,
  formatPercentage,
  formatFileSize,
  formatAddress,
  formatTxHash,
  formatCompactNumber,
  formatCarbonOffset,
  formatPhoneNumber,
  formatCreditCard,
  formatUrl,
  formatUsername,
  formatList,
  formatTemperature,
  formatDistance,
  formatWeight,
  formatTimeRange,
  formatScore,
  formatRank,
  formatBoolean,
  formatArray,
  formatJSON,
  capitalize,
  toTitleCase,
  truncate,
  slugToTitle,
  titleToSlug,
};
