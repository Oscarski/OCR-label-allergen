// Application configuration
export const config = {
  // OpenAI Configuration
  openai: {
    apiKey: process.env.OPENAI_API_KEY || '',
    model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    maxTokens: 4000,
    temperature: 0.0,
  },

  // Mistral Configuration (for state-of-the-art OCR)
  mistral: {
    apiKey: process.env.MISTRAL_API_KEY || '',
    model: process.env.MISTRAL_OCR_MODEL || 'mistral-ocr-2503',
    maxTokens: 4000,
    temperature: 0.0,
    baseUrl: 'https://api.mistral.ai/v1',
  },

  // File Upload Configuration
  upload: {
    maxSize: parseInt(process.env.MAX_FILE_SIZE || '10485760'), // 10MB
    allowedTypes: [
      'image/jpeg',
      'image/jpg', 
      'image/png',
      'image/gif',
      'image/bmp',
      'image/webp',
      'application/pdf'
    ],
  },

  // Cache Configuration
  cache: {
    analysisTtl: parseInt(process.env.ANALYSIS_CACHE_TTL || '300000'), // 5 minutes
    shareTtl: parseInt(process.env.SHARE_CACHE_TTL || '86400000'), // 24 hours
  },

  // Security Configuration
  security: {
    rateLimitWindow: parseInt(process.env.RATE_LIMIT_WINDOW || '900000'), // 15 minutes
    rateLimitMaxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
  },

  // OCR Configuration
  ocr: {
    languages: process.env.TESSERACT_LANG || 'eng+pol+deu+fra+spa+ita+nld',
    confidenceThreshold: parseInt(process.env.OCR_CONFIDENCE_THRESHOLD || '60'),
  },

  // Application Info
  app: {
    name: process.env.NEXT_PUBLIC_APP_NAME || 'Document OCR Allergen Analyzer',
    version: '1.0.0',
  },
};

// Validation function
export function validateConfig(): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!config.openai.apiKey || config.openai.apiKey === 'your_openai_api_key_here' || config.openai.apiKey === '') {
    errors.push('OpenAI API key is not configured. Please set OPENAI_API_KEY environment variable.');
  }

  if (config.upload.maxSize <= 0) {
    errors.push('Invalid MAX_FILE_SIZE configuration.');
  }

  if (config.cache.analysisTtl <= 0) {
    errors.push('Invalid ANALYSIS_CACHE_TTL configuration.');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

// Helper function to check if OpenAI is available
export function isOpenAIAvailable(): boolean {
  return Boolean(config.openai.apiKey && 
         config.openai.apiKey !== 'your_openai_api_key_here' &&
         config.openai.apiKey !== '' &&
         config.openai.apiKey.length > 10);
}
