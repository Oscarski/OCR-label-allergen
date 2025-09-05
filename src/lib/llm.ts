import OpenAI from 'openai';
import { z } from 'zod';
import { AnalysisResultSchema, AnalysisResult, UserProfile, OCRResult, Match } from './schema';
import { findAllergenMatches } from './allergens';
import { mapPhrasesToBboxes } from './highlight';
import { config, isOpenAIAvailable } from './config';

// Initialize OpenAI client
const client = new OpenAI({
  apiKey: config.openai.apiKey,
});

// Model configurations with different strengths
const MODEL_CONFIGS = {
  'gpt-4o-mini': {
    maxTokens: 4000,
    temperature: 0.0,
    strength: 'fast, cost-effective',
    fallback: 'gpt-4o'
  },
  'gpt-4o': {
    maxTokens: 8000,
    temperature: 0.0,
    strength: 'high accuracy, better reasoning',
    fallback: null
  },
  'gpt-4-turbo': {
    maxTokens: 8000,
    temperature: 0.0,
    strength: 'high accuracy, better reasoning',
    fallback: 'gpt-4o'
  }
};

// Analysis cache for performance with proper cleanup
const analysisCache = new Map<string, { result: AnalysisResult; timestamp: number }>();
const CACHE_TTL = config.cache.analysisTtl; // 5 minutes
const MAX_CACHE_SIZE = 100; // Maximum number of cached results

// Convert Zod schema to JSON Schema for OpenAI
function zodToJsonSchema(schema: z.ZodSchema): Record<string, unknown> {
  if (schema instanceof z.ZodObject) {
    const shape = schema.shape;
    const properties: Record<string, unknown> = {};
    const required: string[] = [];
    
    for (const [key, value] of Object.entries(shape)) {
      if (value instanceof z.ZodArray) {
        properties[key] = {
          type: 'array',
          items: zodToJsonSchema(value.element),
        };
      } else if (value instanceof z.ZodString) {
        properties[key] = { type: 'string' };
      } else if (value instanceof z.ZodNumber) {
        properties[key] = { type: 'number' };
      } else if (value instanceof z.ZodBoolean) {
        properties[key] = { type: 'boolean' };
      } else if (value instanceof z.ZodEnum) {
        properties[key] = { 
          type: 'string',
          enum: value.options,
        };
      } else if (value instanceof z.ZodObject) {
        properties[key] = zodToJsonSchema(value);
      }
      
      // Check if the value is optional
      if (value instanceof z.ZodOptional || value instanceof z.ZodDefault) {
        // Optional fields don't go in required array
      } else {
        required.push(key);
      }
    }
    
    return {
      type: 'object',
      properties,
      required,
      additionalProperties: false,
    };
  }
  
  return { type: 'string' }; // Fallback
}

// Enhanced OpenAI analysis with better prompts
export async function analyzeWithOpenAI({
  systemPrompt,
  userPrompt,
  jsonSchema,
  model = process.env.OPENAI_MODEL || 'gpt-4o-mini',
}: {
  systemPrompt: string;
  userPrompt: string;
  jsonSchema: Record<string, unknown>;
  model?: string;
}): Promise<AnalysisResult> {
  try {
    const config = MODEL_CONFIGS[model as keyof typeof MODEL_CONFIGS] || MODEL_CONFIGS['gpt-4o-mini'];
    
    const response = await client.chat.completions.create({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'AnalysisResult',
          schema: jsonSchema,
          strict: true,
        },
      },
      temperature: config.temperature,
      max_tokens: config.maxTokens,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('No response content from OpenAI');
    }

    const parsed = JSON.parse(content);
    const validated = AnalysisResultSchema.parse(parsed);
    
    return validated;
  } catch (error) {
    console.error('OpenAI API error:', error);
    throw new Error(`Failed to analyze with OpenAI (${model}): ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// Generate cache key for analysis results
function getCacheKey(ocrText: string, profile: UserProfile): string {
  const textHash = ocrText.substring(0, 200).replace(/\s+/g, '');
  return `${textHash}_${profile.allergies.sort().join(',')}_${profile.treatMayContainAsRisk}`;
}

// Check cache for existing analysis
function getCachedResult(cacheKey: string): AnalysisResult | null {
  const cached = analysisCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    console.log('Returning cached analysis result');
    return cached.result;
  }
  return null;
}

// Store result in cache with size management
function setCachedResult(cacheKey: string, result: AnalysisResult): void {
  // Clean up expired entries first
  cleanupExpiredCache();
  
  // If cache is at max size, remove oldest entry
  if (analysisCache.size >= MAX_CACHE_SIZE) {
    const oldestKey = analysisCache.keys().next().value;
    if (oldestKey) {
      analysisCache.delete(oldestKey);
    }
  }
  
  analysisCache.set(cacheKey, { result, timestamp: Date.now() });
}

// Clean up expired cache entries
function cleanupExpiredCache(): void {
  const now = Date.now();
  for (const [key, value] of analysisCache.entries()) {
    if (now - value.timestamp > CACHE_TTL) {
      analysisCache.delete(key);
    }
  }
}

// Enhanced confidence scoring based on text quality
function calculateContextualConfidence(match: Match, sentence: string, fullText: string): number {
  let confidence = match.confidence;
  
  // Reduce confidence for unclear text indicators
  if (sentence.includes('?') || sentence.includes('*') || sentence.includes('...')) {
    confidence *= 0.7;
  }
  
  // Increase confidence for clear, complete words
  if (match.phrase.length > 3 && !match.phrase.includes(' ')) {
    confidence *= 1.1;
  }
  
  // Reduce confidence for very short matches
  if (match.phrase.length < 3) {
    confidence *= 0.5;
  }
  
  // Reduce confidence if text seems corrupted
  if (fullText.includes('') || fullText.includes('???')) {
    confidence *= 0.6;
  }
  
  // Increase confidence for clear allergen context
  const allergenContext = ['ingredient', 'contains', 'allergen', 'warning'];
  if (allergenContext.some(context => sentence.toLowerCase().includes(context))) {
    confidence *= 1.2;
  }
  
  return Math.min(confidence, 1.0);
}

// Enhanced rule-based analysis with better context awareness
function performEnhancedRuleBasedAnalysis(ocrResult: OCRResult, profile: UserProfile): Match[] {
  const matches: Match[] = [];
  
  for (const page of ocrResult.pages) {
    // Split into sentences for better context
    const sentences = page.text.split(/[.!?]+/);
    
    for (const sentence of sentences) {
      const sentenceMatches = findAllergenMatches(sentence, profile.allergies);
      
      // Add context-aware confidence scoring
      for (const match of sentenceMatches) {
        const enhancedMatch: Match = {
          allergen: match.allergen,
          kind: determineMatchKind(match),
          phrase: match.phrase,
          page: page.page,
          confidence: calculateContextualConfidence({
            ...match,
            kind: determineMatchKind(match),
            page: page.page,
            bbox: undefined,
            sources: match.sources
          }, sentence, page.text),
          sources: match.sources,
        };
        matches.push(enhancedMatch);
      }
    }
  }
  
  return matches;
}

// Main analysis function with enhanced features
export async function analyzeAllergens(
  ocrResult: OCRResult,
  profile: UserProfile
): Promise<AnalysisResult> {
  const cacheKey = getCacheKey(ocrResult.pages[0].text, profile);
  
  // Check cache first
  const cachedResult = getCachedResult(cacheKey);
  if (cachedResult) {
    return cachedResult;
  }
  
  // Step 1: Enhanced rule-based analysis
  const ruleMatches = performEnhancedRuleBasedAnalysis(ocrResult, profile);
  
  // Step 2: Try AI analysis with multiple fallback strategies
  if (isOpenAIAvailable()) {
    try {
      const result = await performLLMAnalysis(ocrResult, profile, ruleMatches, 'gpt-4o-mini');
      setCachedResult(cacheKey, result);
      return result;
    } catch (error) {
      console.warn('Primary AI model failed, trying fallback:', error);
      
      try {
        const result = await performLLMAnalysis(ocrResult, profile, ruleMatches, 'gpt-3.5-turbo');
        setCachedResult(cacheKey, result);
        return result;
      } catch (fallbackError) {
        console.warn('Fallback AI model failed, using enhanced rules-only:', fallbackError);
      }
    }
  }
  
  // Step 3: Enhanced rules-only analysis
  const result = createEnhancedAnalysisResult(ruleMatches, profile, ocrResult);
  setCachedResult(cacheKey, result);
  return result;
}

// Enhanced LLM analysis with improved prompts
async function performLLMAnalysis(
  ocrResult: OCRResult,
  profile: UserProfile,
  ruleMatches: Match[],
  model: string = 'gpt-4o-mini'
): Promise<AnalysisResult> {
  const systemPrompt = `You are an expert food safety analyst specializing in allergen detection. Your role is to analyze OCR text from food packaging with extreme precision.

CRITICAL ANALYSIS RULES:
1. ONLY analyze ingredients explicitly mentioned in the provided OCR text
2. NEVER add, assume, or infer ingredients not clearly stated
3. If text is unclear, corrupted, or partially readable, mark with low confidence (0.3 or below)
4. Distinguish between direct ingredients and "may contain" warnings
5. Consider context - "soy lecithin" is different from just "lecithin"
6. Be conservative - when in doubt, mark as INFO with low confidence
7. Return ONLY valid JSON matching the AnalysisResult schema

ALLERGEN CATEGORIES:
- milk: dairy products, lactose, whey, casein, caseinate, butter, cheese, cream
- gluten: wheat, barley, rye, oats, spelt, semolina, durum, flour
- nuts: tree nuts (almonds, hazelnuts, walnuts, cashews, pecans, pistachios, macadamia, brazil nuts)
- peanuts: groundnuts, arachides (legume, not tree nut)
- soy: soybeans, soya, soy lecithin (only if explicitly soy)
- sesame: sesame seeds, tahini, sesame oil

VERDICT LOGIC:
- DANGER: Direct allergen match for user's allergies
- CAUTION: "May contain" warnings for user's allergies (unless treatMayContainAsRisk=true)
- SAFE: No relevant allergens found

Be extremely conservative. When in doubt, mark as INFO with low confidence.`;

  // Truncate text intelligently to preserve context
  const truncatedText = ocrResult.pages
    .map(page => {
      const text = page.text;
      // Keep first 2000 characters and last 500 characters to preserve context
      if (text.length > 2500) {
        return `Page ${page.page}: ${text.substring(0, 2000)}... [TRUNCATED] ...${text.substring(text.length - 500)}`;
      }
      return `Page ${page.page}: ${text}`;
    })
    .join('\n\n');
  
  const userPrompt = `FOOD SAFETY ANALYSIS REQUEST

User Profile:
- Allergies: ${profile.allergies.join(', ')}
- Treat "may contain" as risk: ${profile.treatMayContainAsRisk}

OCR TEXT TO ANALYZE:
${truncatedText}

Previous rule-based matches found:
${JSON.stringify(ruleMatches, null, 2)}

ANALYSIS TASK:
1. Review the OCR text character by character
2. Identify ONLY explicitly mentioned allergens
3. Classify each match as DIRECT, MAY_CONTAIN, or INFO
4. Calculate confidence based on text clarity and context
5. Determine final verdict based on user's allergy profile
6. Return structured JSON result

Remember: Be extremely conservative. Only analyze what is actually written.`;

  const jsonSchema = zodToJsonSchema(AnalysisResultSchema);
  
  const result = await analyzeWithOpenAI({
    systemPrompt,
    userPrompt,
    jsonSchema,
    model,
  });
  
  // Map phrases to bounding boxes
  result.matches = mapPhrasesToBboxes(result.matches, ocrResult.pages);
  
  return result;
}

// Enhanced analysis result creation
function createEnhancedAnalysisResult(
  matches: Match[],
  profile: UserProfile,
  ocrResult: OCRResult
): AnalysisResult {
  // Map phrases to bounding boxes
  const mappedMatches = mapPhrasesToBboxes(matches, ocrResult.pages);
  
  // Calculate verdict
  const verdict = calculateVerdict(mappedMatches, profile);
  
  // Generate enhanced reasons
  const reasons = generateEnhancedReasons(mappedMatches, profile);
  
  // Calculate stats
  const stats = {
    direct: mappedMatches.filter(m => m.kind === 'DIRECT').length,
    mayContain: mappedMatches.filter(m => m.kind === 'MAY_CONTAIN').length,
    pages: ocrResult.pages.length,
  };
  
  // Get normalized allergens
  const normalizedAllergens = [...new Set(mappedMatches.map(m => m.allergen).filter(Boolean))] as Array<'milk'|'gluten'|'nuts'|'peanuts'|'soy'|'sesame'>;
  
  return {
    verdict,
    reasons,
    matches: mappedMatches,
    normalizedAllergens,
    stats,
  };
}

// Determine match kind based on rules
function determineMatchKind(
  match: { allergen: unknown; phrase: string; confidence: number; sources: string[] }
): Match['kind'] {
  if (match.sources.includes('rules:may_contain')) {
    return 'MAY_CONTAIN';
  } else if (match.sources.includes('rules:sulfites')) {
    return 'INFO';
  } else {
    return 'DIRECT';
  }
}

// Calculate verdict based on matches and profile
function calculateVerdict(matches: Match[], profile: UserProfile): AnalysisResult['verdict'] {
  const userAllergyMatches = matches.filter(match => 
    match.allergen && profile.allergies.includes(match.allergen)
  );
  
  // Check for DIRECT matches
  const directMatches = userAllergyMatches.filter(m => m.kind === 'DIRECT');
  if (directMatches.length > 0) {
    return 'DANGER';
  }
  
  // Check for MAY_CONTAIN matches
  const mayContainMatches = userAllergyMatches.filter(m => m.kind === 'MAY_CONTAIN');
  if (mayContainMatches.length > 0) {
    if (profile.treatMayContainAsRisk) {
      return 'DANGER';
    } else {
      return 'CAUTION';
    }
  }
  
  // Check for sulfites (INFO)
  const sulfiteMatches = matches.filter(m => m.sources.includes('rules:sulfites'));
  if (sulfiteMatches.length > 0) {
    return 'CAUTION';
  }
  
  return 'SAFE';
}

// Generate enhanced human-readable reasons
function generateEnhancedReasons(matches: Match[], profile: UserProfile): string[] {
  const reasons: string[] = [];
  
  const userAllergyMatches = matches.filter(match => 
    match.allergen && profile.allergies.includes(match.allergen)
  );
  
  const directMatches = userAllergyMatches.filter(m => m.kind === 'DIRECT');
  const mayContainMatches = userAllergyMatches.filter(m => m.kind === 'MAY_CONTAIN');
  
  if (directMatches.length > 0) {
    const allergens = [...new Set(directMatches.map(m => m.allergen))];
    const highConfidence = directMatches.filter(m => m.confidence > 0.8);
    // const lowConfidence = directMatches.filter(m => m.confidence <= 0.8);
    
    if (highConfidence.length > 0) {
      reasons.push(`Direct allergen detected: ${allergens.join(', ')}`);
    } else {
      reasons.push(`Possible allergen detected (low confidence): ${allergens.join(', ')}`);
    }
  }
  
  if (mayContainMatches.length > 0) {
    const allergens = [...new Set(mayContainMatches.map(m => m.allergen))];
    if (profile.treatMayContainAsRisk) {
      reasons.push(`"May contain" warning for: ${allergens.join(', ')} (treated as risk)`);
    } else {
      reasons.push(`"May contain" warning for: ${allergens.join(', ')}`);
    }
  }
  
  const sulfiteMatches = matches.filter(m => m.sources.includes('rules:sulfites'));
  if (sulfiteMatches.length > 0) {
    reasons.push('Sulfites detected (E220-E228)');
  }
  
  if (reasons.length === 0) {
    reasons.push('No allergens detected for your profile');
  }
  
  return reasons;
}

// Real-time analysis with status updates
export async function analyzeWithStatus(
  ocrResult: OCRResult,
  profile: UserProfile,
  onStatusUpdate: (status: string) => void
): Promise<AnalysisResult> {
  onStatusUpdate('Starting rule-based analysis...');
  const ruleMatches = performEnhancedRuleBasedAnalysis(ocrResult, profile);
  
  onStatusUpdate('Rule-based analysis complete. Starting AI analysis...');
  
  if (isOpenAIAvailable()) {
    try {
      const result = await performLLMAnalysis(ocrResult, profile, ruleMatches);
      onStatusUpdate('AI analysis complete!');
      return result;
    } catch {
      onStatusUpdate('AI analysis failed, using enhanced rules-only result...');
    }
  }
  
  onStatusUpdate('Using enhanced rules-only analysis...');
  return createEnhancedAnalysisResult(ruleMatches, profile, ocrResult);
}

// Clean up expired cache entries every minute
setInterval(() => {
  cleanupExpiredCache();
}, 60 * 1000); // Clean up every minute

// Export cache management functions for testing
export function getCacheStats() {
  return {
    size: analysisCache.size,
    maxSize: MAX_CACHE_SIZE,
    ttl: CACHE_TTL,
  };
}

export function clearCache() {
  analysisCache.clear();
}
