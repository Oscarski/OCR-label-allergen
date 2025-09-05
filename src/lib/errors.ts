// Custom error classes for better error handling
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly context?: Record<string, unknown>;

  constructor(
    message: string,
    statusCode: number = 500,
    isOperational: boolean = true,
    context?: Record<string, unknown>
  ) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.context = context;

    // Maintains proper stack trace for where our error was thrown
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, context?: Record<string, unknown>) {
    super(message, 400, true, context);
    this.name = 'ValidationError';
  }
}

export class FileProcessingError extends AppError {
  constructor(message: string, context?: Record<string, unknown>) {
    super(message, 422, true, context);
    this.name = 'FileProcessingError';
  }
}

export class OCRProcessingError extends AppError {
  constructor(message: string, context?: Record<string, unknown>) {
    super(message, 422, true, context);
    this.name = 'OCRProcessingError';
  }
}

export class AnalysisError extends AppError {
  constructor(message: string, context?: Record<string, unknown>) {
    super(message, 500, true, context);
    this.name = 'AnalysisError';
  }
}

export class ConfigurationError extends AppError {
  constructor(message: string, context?: Record<string, unknown>) {
    super(message, 500, true, context);
    this.name = 'ConfigurationError';
  }
}

// Error handler utility
export function handleError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }

  if (error instanceof Error) {
    // Check for specific error types
    if (error.message.includes('validation')) {
      return new ValidationError(error.message);
    }
    
    if (error.message.includes('OCR') || error.message.includes('tesseract')) {
      return new OCRProcessingError(error.message);
    }
    
    if (error.message.includes('PDF') || error.message.includes('file')) {
      return new FileProcessingError(error.message);
    }
    
    if (error.message.includes('OpenAI') || error.message.includes('analysis')) {
      return new AnalysisError(error.message);
    }
    
    // Generic error
    return new AppError(error.message, 500, false);
  }

  // Unknown error type
  return new AppError('An unknown error occurred', 500, false);
}

// User-friendly error messages
export function getUserFriendlyMessage(error: AppError): string {
  switch (error.name) {
    case 'ValidationError':
      return 'Please check your input and try again.';
    
    case 'FileProcessingError':
      return 'There was an issue processing your file. Please try a different file or format.';
    
    case 'OCRProcessingError':
      return 'We had trouble reading the text from your document. Please try a clearer image or PDF.';
    
    case 'AnalysisError':
      return 'We encountered an issue analyzing your document. Please try again.';
    
    case 'ConfigurationError':
      return 'The application is not properly configured. Please contact support.';
    
    default:
      if (error.statusCode >= 500) {
        return 'Something went wrong on our end. Please try again later.';
      }
      return error.message || 'An unexpected error occurred.';
  }
}

// Error logging utility
export function logError(error: AppError, context?: Record<string, unknown>): void {
  const logData = {
    name: error.name,
    message: error.message,
    statusCode: error.statusCode,
    isOperational: error.isOperational,
    context: { ...error.context, ...context },
    stack: error.stack,
    timestamp: new Date().toISOString(),
  };

  if (error.statusCode >= 500) {
    console.error('Server Error:', logData);
  } else {
    console.warn('Client Error:', logData);
  }
}
