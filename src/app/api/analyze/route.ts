import { NextRequest, NextResponse } from 'next/server';
import { analyzeAllergens } from '@/lib/llm';
import { AnalyzeRequestSchema } from '@/lib/schema';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate request body
    const validatedRequest = AnalyzeRequestSchema.parse(body);
    const { ocr, profile } = validatedRequest;
    
    // Perform allergen analysis
    const analysisResult = await analyzeAllergens(ocr, profile);
    
    return NextResponse.json(analysisResult);
    
  } catch (error) {
    console.error('Analyze API error:', error);
    
    if (error instanceof Error) {
      // Handle validation errors
      if (error.message.includes('Required') || error.message.includes('Invalid')) {
        return NextResponse.json(
          { error: `Validation error: ${error.message}` },
          { status: 400 }
        );
      }
      
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
