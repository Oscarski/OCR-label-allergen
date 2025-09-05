import { Match, OCRBox, OCRPage } from './schema';

// Map matched phrases to bounding boxes
export function mapPhrasesToBboxes(
  matches: Match[],
  pages: OCRPage[]
): Match[] {
  return matches.map(match => {
    const page = pages.find(p => p.page === match.page);
    if (!page || !page.boxes.length) {
      return match; // No bbox available
    }
    
    // Find the best matching OCR box for this phrase
    const bestBox = findBestMatchingBox(match.phrase, page.boxes);
    
    if (bestBox && bestBox.bbox) {
      return {
        ...match,
        bbox: bestBox.bbox,
      };
    }
    
    return match;
  });
}

// Find the OCR box that best matches a phrase
function findBestMatchingBox(phrase: string, boxes: OCRBox[]): OCRBox | null {
  const normalizedPhrase = normalizeForMatching(phrase);
  
  // First, try exact matches
  for (const box of boxes) {
    const normalizedBoxText = normalizeForMatching(box.text);
    if (normalizedBoxText.includes(normalizedPhrase) || 
        normalizedPhrase.includes(normalizedBoxText)) {
      return box;
    }
  }
  
  // Then, try partial matches with similarity scoring
  let bestMatch: OCRBox | null = null;
  let bestScore = 0;
  
  for (const box of boxes) {
    const score = calculateSimilarity(normalizedPhrase, normalizeForMatching(box.text));
    if (score > bestScore && score > 0.3) { // Minimum similarity threshold
      bestScore = score;
      bestMatch = box;
    }
  }
  
  return bestMatch;
}

// Normalize text for matching (similar to allergens.ts but more aggressive)
function normalizeForMatching(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove diacritics
    .replace(/[^\w\s]/g, ' ') // Replace punctuation with spaces
    .replace(/\s+/g, ' ') // Normalize whitespace
    .trim();
}

// Calculate string similarity using Levenshtein distance
export function calculateSimilarity(str1: string, str2: string): number {
  const longer = str1.length > str2.length ? str1 : str2;
  const shorter = str1.length > str2.length ? str2 : str1;
  
  if (longer.length === 0) {
    return 1.0;
  }
  
  const distance = levenshteinDistance(longer, shorter);
  return (longer.length - distance) / longer.length;
}

// Calculate Levenshtein distance between two strings
function levenshteinDistance(str1: string, str2: string): number {
  const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null));
  
  for (let i = 0; i <= str1.length; i++) {
    matrix[0][i] = i;
  }
  
  for (let j = 0; j <= str2.length; j++) {
    matrix[j][0] = j;
  }
  
  for (let j = 1; j <= str2.length; j++) {
    for (let i = 1; i <= str1.length; i++) {
      const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1, // deletion
        matrix[j - 1][i] + 1, // insertion
        matrix[j - 1][i - 1] + indicator // substitution
      );
    }
  }
  
  return matrix[str2.length][str1.length];
}

// Generate inline highlights for text fallback (when no bboxes available)
export function generateInlineHighlights(
  text: string,
  matches: Match[],
  pageNumber: number
): string {
  let highlightedText = text;
  
  // Sort matches by position in text (descending) to avoid offset issues
  const pageMatches = matches
    .filter(match => match.page === pageNumber)
    .sort((a, b) => {
      const aIndex = text.toLowerCase().indexOf(a.phrase.toLowerCase());
      const bIndex = text.toLowerCase().indexOf(b.phrase.toLowerCase());
      return bIndex - aIndex; // Descending order
    });
  
  for (const match of pageMatches) {
    const phrase = match.phrase;
    const index = highlightedText.toLowerCase().indexOf(phrase.toLowerCase());
    
    if (index !== -1) {
      const before = highlightedText.substring(0, index);
      const after = highlightedText.substring(index + phrase.length);
      const highlighted = `<mark class="highlight-${match.kind.toLowerCase()}">${phrase}</mark>`;
      
      highlightedText = before + highlighted + after;
    }
  }
  
  return highlightedText;
}

// Get highlight color class based on match kind
export function getHighlightClass(kind: Match['kind']): string {
  switch (kind) {
    case 'DIRECT':
      return 'highlight-direct'; // Red
    case 'MAY_CONTAIN':
      return 'highlight-may-contain'; // Yellow
    case 'INFO':
      return 'highlight-info'; // Gray
    default:
      return 'highlight-info';
  }
}

// Calculate bounding box for a phrase within text (fallback when OCR boxes aren't available)
export function calculateTextBbox(
  phrase: string,
  text: string,
  containerWidth: number,
  containerHeight: number,
  fontSize: number = 16,
  lineHeight: number = 1.5
): { x: number; y: number; w: number; h: number } | null {
  const index = text.toLowerCase().indexOf(phrase.toLowerCase());
  
  if (index === -1) {
    return null;
  }
  
  // Simple approximation: assume monospace font and calculate position
  const lines = text.substring(0, index).split('\n');
  const lineNumber = lines.length - 1;
  const columnNumber = lines[lines.length - 1].length;
  
  const charWidth = fontSize * 0.6; // Approximate character width
  const lineHeightPx = fontSize * lineHeight;
  
  const x = (columnNumber * charWidth) / containerWidth;
  const y = (lineNumber * lineHeightPx) / containerHeight;
  const w = (phrase.length * charWidth) / containerWidth;
  const h = lineHeightPx / containerHeight;
  
  return { x, y, w, h };
}
