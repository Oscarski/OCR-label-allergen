import { config } from './config';

// Rate limiting storage
const rateLimitStorage = new Map<string, { count: number; resetTime: number }>();

// File validation utilities
export function validateFileType(file: File): boolean {
  return config.upload.allowedTypes.includes(file.type);
}

export function validateFileSize(file: File): boolean {
  return file.size <= config.upload.maxSize;
}

export function validateFileName(fileName: string): boolean {
  // Check for dangerous file names
  const dangerousPatterns = [
    /\.\./,           // Directory traversal
    /[<>:"|?*]/,      // Invalid characters
    /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i, // Windows reserved names
  ];
  
  return !dangerousPatterns.some(pattern => pattern.test(fileName));
}

export function sanitizeFileName(fileName: string): string {
  return fileName
    .replace(/[^a-zA-Z0-9._-]/g, '_') // Replace invalid characters
    .replace(/_{2,}/g, '_')           // Replace multiple underscores
    .substring(0, 100);               // Limit length
}

// Rate limiting
export function checkRateLimit(identifier: string): { allowed: boolean; remaining: number; resetTime: number } {
  const now = Date.now();
  const windowStart = now - config.security.rateLimitWindow;
  
  // Clean up old entries
  for (const [key, value] of rateLimitStorage.entries()) {
    if (value.resetTime < windowStart) {
      rateLimitStorage.delete(key);
    }
  }
  
  const current = rateLimitStorage.get(identifier);
  
  if (!current || current.resetTime < windowStart) {
    // New window or expired
    rateLimitStorage.set(identifier, {
      count: 1,
      resetTime: now + config.security.rateLimitWindow,
    });
    
    return {
      allowed: true,
      remaining: config.security.rateLimitMaxRequests - 1,
      resetTime: now + config.security.rateLimitWindow,
    };
  }
  
  if (current.count >= config.security.rateLimitMaxRequests) {
    return {
      allowed: false,
      remaining: 0,
      resetTime: current.resetTime,
    };
  }
  
  // Increment count
  current.count++;
  rateLimitStorage.set(identifier, current);
  
  return {
    allowed: true,
    remaining: config.security.rateLimitMaxRequests - current.count,
    resetTime: current.resetTime,
  };
}

// Content validation
export function validateOCRResult(ocrResult: unknown): boolean {
  if (!ocrResult || typeof ocrResult !== 'object') {
    return false;
  }
  
  const result = ocrResult as Record<string, unknown>;
  
  // Check required fields
  if (!result.pages || !Array.isArray(result.pages)) {
    return false;
  }
  
  // Validate pages structure
  for (const page of result.pages as unknown[]) {
    if (!page || typeof page !== 'object') {
      return false;
    }
    
    const pageObj = page as Record<string, unknown>;
    if (typeof pageObj.text !== 'string' || typeof pageObj.page !== 'number') {
      return false;
    }
    
    // Check text length (prevent extremely long text)
    if (pageObj.text.length > 100000) { // 100KB limit per page
      return false;
    }
  }
  
  return true;
}

// Input sanitization
export function sanitizeText(text: string): string {
  return text
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '') // Remove control characters
    .substring(0, 50000); // Limit length
}

// Security headers
export function getSecurityHeaders(): Record<string, string> {
  return {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:;",
  };
}

// Generate secure identifier
export function generateSecureId(): string {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}

// Validate request origin (basic CORS check)
export function validateOrigin(origin: string | null): boolean {
  if (!origin) {
    return true; // Allow requests without origin (e.g., Postman, curl)
  }
  
  // In production, you would check against your allowed domains
  const allowedOrigins = [
    'http://localhost:3000',
    'https://yourdomain.com',
  ];
  
  return allowedOrigins.includes(origin);
}

// Clean up rate limit storage periodically
setInterval(() => {
  const now = Date.now();
  const windowStart = now - config.security.rateLimitWindow;
  
  for (const [key, value] of rateLimitStorage.entries()) {
    if (value.resetTime < windowStart) {
      rateLimitStorage.delete(key);
    }
  }
}, 5 * 60 * 1000); // Clean up every 5 minutes
