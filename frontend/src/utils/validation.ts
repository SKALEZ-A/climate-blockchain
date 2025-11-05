export const validators = {
  email: (value: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(value);
  },

  password: (value: string): { valid: boolean; errors: string[] } => {
    const errors: string[] = [];
    
    if (value.length < 8) {
      errors.push('Password must be at least 8 characters long');
    }
    if (!/[A-Z]/.test(value)) {
      errors.push('Password must contain at least one uppercase letter');
    }
    if (!/[a-z]/.test(value)) {
      errors.push('Password must contain at least one lowercase letter');
    }
    if (!/[0-9]/.test(value)) {
      errors.push('Password must contain at least one number');
    }
    if (!/[!@#$%^&*]/.test(value)) {
      errors.push('Password must contain at least one special character');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  },

  username: (value: string): boolean => {
    const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
    return usernameRegex.test(value);
  },

  url: (value: string): boolean => {
    try {
      new URL(value);
      return true;
    } catch {
      return false;
    }
  },

  phone: (value: string): boolean => {
    const phoneRegex = /^\+?[\d\s\-()]+$/;
    return phoneRegex.test(value) && value.replace(/\D/g, '').length >= 10;
  },

  required: (value: any): boolean => {
    if (typeof value === 'string') {
      return value.trim().length > 0;
    }
    return value !== null && value !== undefined;
  },

  minLength: (value: string, min: number): boolean => {
    return value.length >= min;
  },

  maxLength: (value: string, max: number): boolean => {
    return value.length <= max;
  },

  numeric: (value: string): boolean => {
    return /^\d+$/.test(value);
  },

  alphanumeric: (value: string): boolean => {
    return /^[a-zA-Z0-9]+$/.test(value);
  },

  date: (value: string): boolean => {
    const date = new Date(value);
    return !isNaN(date.getTime());
  },

  futureDate: (value: string): boolean => {
    const date = new Date(value);
    return date > new Date();
  },

  pastDate: (value: string): boolean => {
    const date = new Date(value);
    return date < new Date();
  },

  creditCard: (value: string): boolean => {
    const cleaned = value.replace(/\s/g, '');
    if (!/^\d{13,19}$/.test(cleaned)) {
      return false;
    }

    let sum = 0;
    let isEven = false;

    for (let i = cleaned.length - 1; i >= 0; i--) {
      let digit = parseInt(cleaned[i]);

      if (isEven) {
        digit *= 2;
        if (digit > 9) {
          digit -= 9;
        }
      }

      sum += digit;
      isEven = !isEven;
    }

    return sum % 10 === 0;
  },

  zipCode: (value: string): boolean => {
    return /^\d{5}(-\d{4})?$/.test(value);
  },

  ipAddress: (value: string): boolean => {
    const ipv4Regex = /^(\d{1,3}\.){3}\d{1,3}$/;
    if (!ipv4Regex.test(value)) {
      return false;
    }

    const parts = value.split('.');
    return parts.every(part => {
      const num = parseInt(part);
      return num >= 0 && num <= 255;
    });
  },

  hexColor: (value: string): boolean => {
    return /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(value);
  },

  fileSize: (file: File, maxSizeMB: number): boolean => {
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    return file.size <= maxSizeBytes;
  },

  fileType: (file: File, allowedTypes: string[]): boolean => {
    return allowedTypes.includes(file.type);
  },

  range: (value: number, min: number, max: number): boolean => {
    return value >= min && value <= max;
  },

  match: (value1: string, value2: string): boolean => {
    return value1 === value2;
  }
};

export const sanitize = {
  html: (value: string): string => {
    const div = document.createElement('div');
    div.textContent = value;
    return div.innerHTML;
  },

  trim: (value: string): string => {
    return value.trim();
  },

  lowercase: (value: string): string => {
    return value.toLowerCase();
  },

  uppercase: (value: string): string => {
    return value.toUpperCase();
  },

  removeSpecialChars: (value: string): string => {
    return value.replace(/[^a-zA-Z0-9\s]/g, '');
  },

  removeWhitespace: (value: string): string => {
    return value.replace(/\s/g, '');
  },

  normalizeSpaces: (value: string): string => {
    return value.replace(/\s+/g, ' ').trim();
  }
};

export class FormValidator {
  private errors: Map<string, string[]>;

  constructor() {
    this.errors = new Map();
  }

  validate(field: string, value: any, rules: Array<{ rule: string; params?: any; message: string }>): boolean {
    const fieldErrors: string[] = [];

    rules.forEach(({ rule, params, message }) => {
      let isValid = false;

      switch (rule) {
        case 'required':
          isValid = validators.required(value);
          break;
        case 'email':
          isValid = validators.email(value);
          break;
        case 'minLength':
          isValid = validators.minLength(value, params);
          break;
        case 'maxLength':
          isValid = validators.maxLength(value, params);
          break;
        case 'numeric':
          isValid = validators.numeric(value);
          break;
        default:
          isValid = true;
      }

      if (!isValid) {
        fieldErrors.push(message);
      }
    });

    if (fieldErrors.length > 0) {
      this.errors.set(field, fieldErrors);
      return false;
    }

    this.errors.delete(field);
    return true;
  }

  getErrors(field?: string): string[] | Map<string, string[]> {
    if (field) {
      return this.errors.get(field) || [];
    }
    return this.errors;
  }

  hasErrors(): boolean {
    return this.errors.size > 0;
  }

  clearErrors(field?: string): void {
    if (field) {
      this.errors.delete(field);
    } else {
      this.errors.clear();
    }
  }
}
