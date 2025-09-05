import { NextRequest, NextResponse } from 'next/server';
import { nanoid } from 'nanoid';
import { ShareRequestSchema, SharePayloadSchema } from '@/lib/schema';
import { config } from '@/lib/config';

// In-memory storage for shared results with proper cleanup
const shareStorage = new Map<string, { payload: unknown; expires: number }>();
const MAX_SHARE_ENTRIES = 1000; // Maximum number of shared entries

// Clean up expired entries and manage size
function cleanupShareStorage(): void {
  const now = Date.now();
  const entriesToDelete: string[] = [];
  
  // Find expired entries
  for (const [key, value] of shareStorage.entries()) {
    if (value.expires < now) {
      entriesToDelete.push(key);
    }
  }
  
  // Delete expired entries
  entriesToDelete.forEach(key => shareStorage.delete(key));
  
  // If still over limit, remove oldest entries
  if (shareStorage.size > MAX_SHARE_ENTRIES) {
    const entries = Array.from(shareStorage.entries());
    entries.sort((a, b) => a[1].expires - b[1].expires); // Sort by expiration time
    
    const toRemove = entries.slice(0, shareStorage.size - MAX_SHARE_ENTRIES);
    toRemove.forEach(([key]) => shareStorage.delete(key));
  }
}

// Clean up every 30 minutes
setInterval(cleanupShareStorage, 30 * 60 * 1000);

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate request body
    const validatedRequest = ShareRequestSchema.parse(body);
    
    // Generate unique slug
    const slug = nanoid(8);
    
    // Clean up before adding new entry
    cleanupShareStorage();
    
    // Store with configured TTL
    const expires = Date.now() + config.cache.shareTtl;
    shareStorage.set(slug, {
      payload: validatedRequest,
      expires,
    });
    
    return NextResponse.json({ slug });
    
  } catch (error) {
    console.error('Share API error:', error);
    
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

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get('slug');
    
    if (!slug) {
      return NextResponse.json(
        { error: 'Missing slug parameter' },
        { status: 400 }
      );
    }
    
    // Retrieve shared payload
    const stored = shareStorage.get(slug);
    
    if (!stored) {
      return NextResponse.json(
        { error: 'Share not found or expired' },
        { status: 404 }
      );
    }
    
    // Check if expired
    if (stored.expires < Date.now()) {
      shareStorage.delete(slug);
      return NextResponse.json(
        { error: 'Share expired' },
        { status: 404 }
      );
    }
    
    // Validate payload
    const validatedPayload = SharePayloadSchema.parse(stored.payload);
    
    return NextResponse.json(validatedPayload);
    
  } catch (error) {
    console.error('Share GET API error:', error);
    
    if (error instanceof Error) {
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
