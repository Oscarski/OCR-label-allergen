import { NextResponse } from 'next/server';
import { isMistralOCRAvailable, getMistralOCRStats } from '@/lib/mistral-ocr';
import { config } from '@/lib/config';

export async function GET() {
  try {
    const mistralStats = getMistralOCRStats();
    
    return NextResponse.json({
      mistral: {
        available: isMistralOCRAvailable(),
        stats: mistralStats,
        apiKeyConfigured: Boolean(config.mistral.apiKey && config.mistral.apiKey.length > 10),
        model: config.mistral.model,
        baseUrl: config.mistral.baseUrl,
      },
      fallback: {
        mockOCR: true,
        tesseractOCR: false, // Client-side only
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      { 
        error: 'Failed to get OCR status',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
