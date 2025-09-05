import * as pdfjsLib from 'pdfjs-dist';

// Configure PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

export interface PDFPage {
  pageNumber: number;
  imageData: string; // base64 data URL
}

// Utility function to get PDF page count
export async function getPDFPageCount(file: File): Promise<number> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const pdfDocument = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    return pdfDocument.numPages;
  } catch (error) {
    console.error('Error getting PDF page count:', error);
    throw new Error('Failed to read PDF file');
  }
}

// Real PDF processing implementation (client-side only)
export async function processPDFToImages(file: File): Promise<PDFPage[]> {
  // Check if we're in a browser environment
  if (typeof window === 'undefined') {
    throw new Error('PDF processing requires browser environment');
  }
  
  try {
    const arrayBuffer = await file.arrayBuffer();
    const pdfDocument = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const pages: PDFPage[] = [];
    
    console.log(`Processing PDF with ${pdfDocument.numPages} pages...`);
    
    for (let pageNum = 1; pageNum <= pdfDocument.numPages; pageNum++) {
      const page = await pdfDocument.getPage(pageNum);
      const viewport = page.getViewport({ scale: 2.0 }); // Higher scale for better OCR
      
      // Create canvas
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      if (!context) {
        throw new Error('Failed to get canvas context');
      }
      
      canvas.height = viewport.height;
      canvas.width = viewport.width;
      
      // Render PDF page to canvas
      const renderContext = {
        canvasContext: context,
        viewport: viewport,
        canvas: canvas,
      };
      
      await page.render(renderContext).promise;
      
      // Convert canvas to base64 data URL
      const imageData = canvas.toDataURL('image/png');
      
      pages.push({
        pageNumber: pageNum,
        imageData,
      });
      
      console.log(`Processed page ${pageNum}/${pdfDocument.numPages}`);
    }
    
    return pages;
    
  } catch (error) {
    console.error('PDF processing error:', error);
    throw new Error(`Failed to process PDF: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// Real PDF thumbnail creation (client-side only)
export async function createPDFThumbnail(
  pdfDocument: pdfjsLib.PDFDocumentProxy,
  pageNumber: number,
  maxWidth: number = 200,
  maxHeight: number = 200
): Promise<string> {
  // Check if we're in a browser environment
  if (typeof window === 'undefined') {
    throw new Error('PDF thumbnail creation requires browser environment');
  }
  
  try {
    const page = await pdfDocument.getPage(pageNumber);
    const viewport = page.getViewport({ scale: 1.0 });
    
    // Calculate scale to fit within max dimensions
    const scale = Math.min(maxWidth / viewport.width, maxHeight / viewport.height);
    const scaledViewport = page.getViewport({ scale });
    
    // Create canvas
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Failed to get canvas context');
    }
    
    canvas.height = scaledViewport.height;
    canvas.width = scaledViewport.width;
    
    // Render PDF page to canvas
    const renderContext = {
      canvasContext: context,
      viewport: scaledViewport,
      canvas: canvas,
    };
    
    await page.render(renderContext).promise;
    
    // Convert canvas to base64 data URL
    return canvas.toDataURL('image/jpeg', 0.8); // Lower quality for thumbnails
    
  } catch (error) {
    console.error('PDF thumbnail creation error:', error);
    throw new Error(`Failed to create PDF thumbnail: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}
