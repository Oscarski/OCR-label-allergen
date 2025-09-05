# Document OCR Allergen Analyzer

A minimal web application built with Next.js that performs OCR on images and PDFs, then analyzes the extracted text for allergens using both rule-based matching and OpenAI LLM reasoning.

## Features

- **File Upload**: Support for images (JPG, PNG, GIF, BMP, WebP) and PDFs
- **OCR Processing**: 
  - Preferred: Mistral OCR API (mistral-ocr-latest)
  - Fallback: Tesseract.js with PDF.js for PDF processing
- **Allergen Detection**: 
  - 6 core allergens: milk, gluten, nuts, peanuts, soy, sesame
  - Multilingual support (EN, PL, DE, FR, ES, IT, NL)
  - "May contain" pattern detection in 7 languages
- **LLM Analysis**: OpenAI GPT-4o-mini with structured outputs for refined analysis
- **User Profile**: Configurable allergies and risk tolerance
- **Results**: Verdict (SAFE/CAUTION/DANGER) with highlighted matches
- **Export & Share**: PNG export, OCR downloads, shareable links

## Tech Stack

- **Frontend**: Next.js 15 (App Router), TypeScript, TailwindCSS
- **File Handling**: react-dropzone
- **OCR**: Tesseract.js, pdfjs-dist, canvas
- **LLM**: OpenAI API (Responses API with structured outputs)
- **Validation**: Zod
- **Export**: html2canvas, jszip
- **Testing**: Jest, @testing-library/jest-dom

## Setup

1. **Clone and install dependencies**:
   ```bash
   git clone <repository-url>
   cd document-ocr
   npm install
   ```

2. **Environment Configuration**:
   Copy `.env.local` and configure:
   ```bash
   # Required for LLM analysis
   OPENAI_API_KEY=your_openai_api_key_here
   
   # Optional for OCR (falls back to Tesseract)
   MISTRAL_API_KEY=your_mistral_api_key_here
   
   # Optional model selection
   OPENAI_MODEL=gpt-4o-mini
   ```

3. **Run the development server**:
   ```bash
   npm run dev
   ```

4. **Open your browser**:
   Navigate to [http://localhost:3000](http://localhost:3000)

## API Endpoints

### POST /api/ocr
Process uploaded files for OCR extraction.

**Request**: `multipart/form-data` with `file` field
**Response**: `OCRResult` JSON

### POST /api/analyze
Analyze OCR results for allergens.

**Request**: 
```json
{
  "ocr": OCRResult,
  "profile": UserProfile
}
```
**Response**: `AnalysisResult` JSON

### POST /api/share
Create shareable link for results.

**Request**: 
```json
{
  "result": AnalysisResult,
  "ocr": OCRResult (optional),
  "previewDataUrl": string (optional)
}
```
**Response**: `{ "slug": string }`

### GET /api/share?slug=<slug>
Retrieve shared results.

**Response**: `SharePayload` JSON

## Data Types

### UserProfile
```typescript
{
  allergies: Array<'milk'|'gluten'|'nuts'|'peanuts'|'soy'|'sesame'>;
  treatMayContainAsRisk: boolean;
}
```

### OCRResult
```typescript
{
  fileName?: string;
  fileType?: 'image'|'pdf';
  pages: Array<{
    page: number;
    text: string;
    boxes: Array<{
      text: string;
      page: number;
      bbox?: {x:number; y:number; w:number; h:number};
    }>;
  }>;
  languageHints?: string[];
  createdAt: string;
}
```

### AnalysisResult
```typescript
{
  verdict: 'SAFE'|'CAUTION'|'DANGER';
  reasons: string[];
  matches: Array<{
    allergen?: AllergenType;
    kind: 'DIRECT'|'MAY_CONTAIN'|'INFO';
    phrase: string;
    page: number;
    bbox?: {x:number;y:number;w:number;h:number};
    confidence: number;
    sources: string[];
  }>;
  normalizedAllergens: AllergenType[];
  stats: { direct: number; mayContain: number; pages: number };
}
```

## Allergen Detection

### Supported Allergens
- **Milk**: milk, lactose, whey, casein, caseinate, lait, milch, mleko, serwatka, kazeina, kazeinian
- **Gluten**: gluten, wheat, rye, barley, oats, spelt, durum, semolina, pszenica, żyto, jęczmień, owies, orkisz, kamut
- **Nuts**: almonds, hazelnuts, walnuts, cashews, pecan, brazil nuts, pistachios, macadamia, orzechy, migdały, noisettes, nocciole, nueces
- **Peanuts**: peanut, groundnut, erdnuss, cacahuete, arachide, pinda, orzeszki ziemne, arachidowe
- **Soy**: soy, soya, sojabohnen, soja, lecithin, lecytyna sojowa, E322
- **Sesame**: sesame, sesam, sésame, sésamo, sesamo, sezam

### "May Contain" Patterns
Detected in 7 languages with case-insensitive matching:
- Polish: "może zawierać", "wyprodukowano w zakładzie"
- English: "may contain", "produced in a facility"
- German: "kann spuren von", "kann enthalten"
- French: "peut contenir", "fabriqué dans un atelier"
- Dutch: "kan sporen bevatten", "geproduceerd in een fabriek"
- Spanish: "puede contener", "elaborado en una fábrica"
- Italian: "può contenere", "prodotto in uno stabilimento"

### Verdict Logic
- **DANGER**: Any DIRECT match for user allergies OR MAY_CONTAIN when treatMayContainAsRisk=true
- **CAUTION**: MAY_CONTAIN for user allergies (treatMayContainAsRisk=false) OR sulfites present
- **SAFE**: No relevant allergens detected

## Testing

Run the test suite:
```bash
npm test
```

Run tests in watch mode:
```bash
npm run test:watch
```

## Deployment

1. **Build the application**:
   ```bash
   npm run build
   ```

2. **Start production server**:
   ```bash
   npm start
   ```

3. **Deploy to Vercel** (recommended):
   ```bash
   npx vercel
   ```

## Development Notes

- The app uses in-memory storage for shared results with 24h TTL
- PDF processing requires canvas support (Node.js environment)
- OCR fallback works without external API keys
- LLM analysis requires OpenAI API key for best results
- All file uploads are limited to 10MB

## Sample Test Cases

### Polish
```
"Składniki: mleko w proszku, orzechy laskowe. Może zawierać śladowe ilości sezamu."
Profile: milk, nuts → DANGER (DIRECT)
```

### German
```
"Kann Spuren von Erdnüssen und Sesam enthalten."
Profile: peanuts, treatMayContainAsRisk=true → DANGER; false → CAUTION
```

### Italian/English Mix
```
"Semolina (grano duro), caseinato di sodio. May contain traces of nuts."
Profile: milk, nuts → DANGER (milk DIRECT; nuts MAY_CONTAIN)
```

## License

MIT License - see LICENSE file for details.
