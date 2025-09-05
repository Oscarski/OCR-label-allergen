import { z } from 'zod';

// Allergen types
export const AllergenType = z.enum(['milk', 'gluten', 'nuts', 'peanuts', 'soy', 'sesame']);
export type AllergenType = z.infer<typeof AllergenType>;

// User profile schema
export const UserProfileSchema = z.object({
  allergies: z.array(AllergenType),
  treatMayContainAsRisk: z.boolean(),
});

export type UserProfile = z.infer<typeof UserProfileSchema>;

// OCR Box schema
export const OCRBoxSchema = z.object({
  text: z.string(),
  page: z.number(),
  bbox: z.object({
    x: z.number(),
    y: z.number(),
    w: z.number(),
    h: z.number(),
  }).optional(),
});

export type OCRBox = z.infer<typeof OCRBoxSchema>;

// OCR Page schema
export const OCRPageSchema = z.object({
  page: z.number(),
  text: z.string(),
  boxes: z.array(OCRBoxSchema),
});

export type OCRPage = z.infer<typeof OCRPageSchema>;

// OCR Result schema
export const OCRResultSchema = z.object({
  fileName: z.string().optional(),
  fileType: z.enum(['image', 'pdf']).optional(),
  pages: z.array(OCRPageSchema),
  languageHints: z.array(z.string()).optional(),
  createdAt: z.string(), // ISO string
});

export type OCRResult = z.infer<typeof OCRResultSchema>;

// Match kind schema
export const MatchKindSchema = z.enum(['DIRECT', 'MAY_CONTAIN', 'INFO']);
export type MatchKind = z.infer<typeof MatchKindSchema>;

// Match schema
export const MatchSchema = z.object({
  allergen: AllergenType.optional(),
  kind: MatchKindSchema,
  phrase: z.string(),
  page: z.number(),
  bbox: z.object({
    x: z.number(),
    y: z.number(),
    w: z.number(),
    h: z.number(),
  }).optional(),
  confidence: z.number().min(0).max(1),
  sources: z.array(z.string()),
});

export type Match = z.infer<typeof MatchSchema>;

// Verdict schema
export const VerdictSchema = z.enum(['SAFE', 'CAUTION', 'DANGER']);
export type Verdict = z.infer<typeof VerdictSchema>;

// Analysis Result schema
export const AnalysisResultSchema = z.object({
  verdict: VerdictSchema,
  reasons: z.array(z.string()),
  matches: z.array(MatchSchema),
  normalizedAllergens: z.array(AllergenType),
  stats: z.object({
    direct: z.number(),
    mayContain: z.number(),
    pages: z.number(),
  }),
});

export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;

// Share payload schema
export const SharePayloadSchema = z.object({
  result: AnalysisResultSchema,
  ocr: OCRResultSchema.optional(),
  previewDataUrl: z.string().optional(),
});

export type SharePayload = z.infer<typeof SharePayloadSchema>;

// API request schemas
export const AnalyzeRequestSchema = z.object({
  ocr: OCRResultSchema,
  profile: UserProfileSchema,
});

export type AnalyzeRequest = z.infer<typeof AnalyzeRequestSchema>;

export const ShareRequestSchema = z.object({
  result: AnalysisResultSchema,
  ocr: OCRResultSchema.optional(),
  previewDataUrl: z.string().optional(),
});

export type ShareRequest = z.infer<typeof ShareRequestSchema>;
