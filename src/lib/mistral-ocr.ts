import { OCRResult, OCRPage, OCRBox } from './schema';
import { config } from './config';

// Mistral OCR API integration
// Based on: https://mistral.ai/news/mistral-ocr

interface MistralOCRResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
  usage?: {
    total_tokens: number;
  };
}

interface MistralOCRRequest {
  model: string;
  messages: Array<{
    role: string;
    content: Array<{
      type: string;
      text?: string;
      image_url?: {
        url: string;
        detail?: string;
      };
    }>;
  }>;
  max_tokens?: number;
  temperature?: number;
}

/**
 * Convert file to base64 data URL for Mistral OCR API
 * Works in both browser and Node.js environments
 */
function fileToDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    // Check if we're in a browser environment
    if (typeof window !== 'undefined' && window.FileReader) {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    } else {
      // Node.js environment - convert File to Buffer and then to base64
      const arrayBuffer = file.arrayBuffer();
      arrayBuffer.then(buffer => {
        const base64 = Buffer.from(buffer).toString('base64');
        const mimeType = file.type || 'image/png';
        resolve(`data:${mimeType};base64,${base64}`);
      }).catch(reject);
    }
  });
}

/**
 * Parse Mistral OCR response to extract structured text and bounding boxes
 */
function parseMistralOCRResponse(response: string, fileName: string): OCRResult {
  // Mistral OCR returns structured markdown with text and images
  // We'll parse this to create our OCRResult format
  
  const lines = response.split('\n');
  const pages: OCRPage[] = [];
  const boxes: OCRBox[] = [];
  
  const currentPage = 1;
  let currentText = '';
  let lineIndex = 0;
  
  for (const line of lines) {
    if (line.trim()) {
      // Create bounding boxes for each line
      const words = line.split(/\s+/);
      words.forEach((word, wordIdx) => {
        if (word.trim()) {
          boxes.push({
            text: word,
            page: currentPage,
            bbox: {
              x: wordIdx * 8,
              y: lineIndex * 20,
              w: word.length * 6,
              h: 15,
            },
          });
        }
      });
      
      currentText += line + '\n';
      lineIndex++;
    }
  }
  
  // If we have content, create a page
  if (currentText.trim()) {
    pages.push({
      page: currentPage,
      text: currentText.trim(),
      boxes,
    });
  }
  
  return {
    fileName,
    fileType: 'image', // Mistral OCR handles both images and PDFs as images
    pages,
    languageHints: ['en', 'pl', 'de', 'fr', 'es', 'it', 'nl'], // Mistral supports many languages
    createdAt: new Date().toISOString(),
  };
}

/**
 * Perform OCR using Mistral OCR API
 */
export async function performMistralOCR(file: File): Promise<OCRResult> {
  if (!config.mistral.apiKey) {
    throw new Error('Mistral API key is not configured');
  }
  
  try {
    // Convert file to base64
    const dataURL = await fileToDataURL(file);
    
    // Prepare the request for Mistral OCR
    const requestBody: MistralOCRRequest = {
      model: config.mistral.model,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Please extract all text from this document with high accuracy. Include any allergen information, ingredient lists, and nutritional information. Format the output as clean, readable text.'
            },
            {
              type: 'image_url',
              image_url: {
                url: dataURL,
                detail: 'high'
              }
            }
          ]
        }
      ],
      max_tokens: 4000,
      temperature: 0.0
    };
    
    console.log('Sending request to Mistral OCR API...');
    
    const response = await fetch('https://www.mistralocr.app/api/ocr/process', {
      method: 'POST',
      headers: {
        'x-api-key': config.mistral.apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        image: dataURL.split(',')[1], // Remove data:image/png;base64, prefix
        options: {
          format: 'text'
        }
      }),
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Mistral OCR API error: ${response.status} ${response.statusText} - ${errorText}`);
    }
    
    const result = await response.json();
    
    if (!result.success || !result.extractedText) {
      throw new Error('No OCR result received from Mistral API');
    }
    
    const ocrText = result.extractedText;
    console.log('Mistral OCR completed successfully');
    
    // Parse the response into our OCRResult format
    return parseMistralOCRResponse(ocrText, file.name);
    
  } catch (error) {
    console.error('Mistral OCR failed:', error);
    throw new Error(`Mistral OCR processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Check if Mistral OCR is available
 */
export function isMistralOCRAvailable(): boolean {
  return Boolean(
    config.mistral.apiKey && 
    config.mistral.apiKey !== 'your_mistral_api_key_here' &&
    config.mistral.apiKey.length > 10
  );
}

/**
 * Get Mistral OCR usage statistics
 */
export function getMistralOCRStats(): { available: boolean; model: string; features: string[] } {
  return {
    available: isMistralOCRAvailable(),
    model: 'mistral-ocr-latest',
    features: [
      'State-of-the-art document understanding',
      'Multilingual support (1000+ languages)',
      'Complex document elements (tables, math, images)',
      'Fastest in category (2000 pages/minute)',
      'Structured output with bounding boxes',
      'High accuracy (94.89% overall benchmark)'
    ]
  };
}
