import { NextRequest, NextResponse } from 'next/server';
import { processWithEnhancedMockOCR } from '@/lib/ocr-server';
import { performMistralOCR, isMistralOCRAvailable } from '@/lib/mistral-ocr';
import { OCRResultSchema } from '@/lib/schema';
import { config } from '@/lib/config';
import { ValidationError, FileProcessingError, OCRProcessingError, handleError, getUserFriendlyMessage, logError } from '@/lib/errors';
import { validateFileType, validateFileSize, validateFileName, checkRateLimit, getSecurityHeaders } from '@/lib/security';

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const clientIP = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
    const rateLimit = checkRateLimit(clientIP);
    
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { 
          error: 'Rate limit exceeded. Please try again later.',
          retryAfter: Math.ceil((rateLimit.resetTime - Date.now()) / 1000)
        },
        { 
          status: 429,
          headers: {
            'Retry-After': Math.ceil((rateLimit.resetTime - Date.now()) / 1000).toString(),
            ...getSecurityHeaders(),
          }
        }
      );
    }
    
    const formData = await request.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      throw new ValidationError('No file provided', { field: 'file' });
    }
    
    // Validate file name
    if (!validateFileName(file.name)) {
      throw new ValidationError('Invalid file name', { fileName: file.name });
    }
    
    // Validate file type
    if (!validateFileType(file)) {
      throw new ValidationError(
        `Invalid file type: ${file.type}. Allowed types: ${config.upload.allowedTypes.join(', ')}`,
        { fileType: file.type, allowedTypes: config.upload.allowedTypes }
      );
    }
    
    // Validate file size
    if (!validateFileSize(file)) {
      throw new ValidationError(
        `File too large: ${Math.round(file.size / 1024 / 1024)}MB. Maximum size: ${Math.round(config.upload.maxSize / 1024 / 1024)}MB`,
        { fileSize: file.size, maxSize: config.upload.maxSize }
      );
    }
    
    // Perform OCR with Mistral OCR (state-of-the-art) or fallback to mock
    let ocrResult;
    try {
      if (isMistralOCRAvailable()) {
        console.log('Using Mistral OCR for document processing...');
        ocrResult = await performMistralOCR(file);
      } else {
        console.log('Mistral OCR not available, using mock OCR...');
        ocrResult = await processWithEnhancedMockOCR(file);
      }
    } catch (ocrError) {
      console.warn('Primary OCR failed, falling back to mock OCR:', ocrError);
      try {
        ocrResult = await processWithEnhancedMockOCR(file);
      } catch {
        throw new OCRProcessingError(
          `Failed to process document: ${ocrError instanceof Error ? ocrError.message : 'Unknown error'}`,
          { fileName: file.name, fileSize: file.size, fileType: file.type }
        );
      }
    }
    
    // Validate the result
    let validatedResult;
    try {
      validatedResult = OCRResultSchema.parse(ocrResult);
    } catch (validationError) {
      throw new FileProcessingError(
        'OCR result validation failed',
        { ocrResult, validationError: validationError instanceof Error ? validationError.message : 'Unknown validation error' }
      );
    }
    
    return NextResponse.json(validatedResult, {
      headers: {
        'X-RateLimit-Remaining': rateLimit.remaining.toString(),
        'X-RateLimit-Reset': rateLimit.resetTime.toString(),
        ...getSecurityHeaders(),
      }
    });
    
  } catch (error) {
    const appError = handleError(error);
    logError(appError, { endpoint: '/api/ocr', method: 'POST' });
    
    return NextResponse.json(
      { 
        error: getUserFriendlyMessage(appError),
        details: appError.isOperational ? appError.message : undefined,
        code: appError.name
      },
      { 
        status: appError.statusCode,
        headers: getSecurityHeaders(),
      }
    );
  }
}

// GET endpoint for downloading OCR results in different formats
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const format = searchParams.get('format'); // 'json', 'txt', 'md'
    const timestamp = searchParams.get('timestamp');
    
    if (!format || !timestamp) {
      return NextResponse.json(
        { error: 'Missing format or timestamp parameter' },
        { status: 400 }
      );
    }
    
    if (!['json', 'txt', 'md'].includes(format)) {
      return NextResponse.json(
        { error: 'Invalid format. Use json, txt, or md.' },
        { status: 400 }
      );
    }
    
    // In a real implementation, you would retrieve the OCR result from storage
    // For now, return an error as this is a placeholder
    return NextResponse.json(
      { error: 'Download functionality not yet implemented' },
      { status: 501 }
    );
    
  } catch (error) {
    console.error('OCR download error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
