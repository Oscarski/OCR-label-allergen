import { mapPhrasesToBboxes, calculateSimilarity } from '../lib/highlight';
import { Match, OCRPage } from '../lib/schema';

describe('Highlight Mapping', () => {
  describe('calculateSimilarity', () => {
    it('should calculate string similarity correctly', () => {
      expect(calculateSimilarity('milk', 'milk')).toBe(1.0);
      expect(calculateSimilarity('milk', 'milch')).toBeGreaterThan(0.5);
      expect(calculateSimilarity('milk', 'bread')).toBeLessThan(0.5);
    });

    it('should handle empty strings', () => {
      expect(calculateSimilarity('', '')).toBe(1.0);
      expect(calculateSimilarity('milk', '')).toBe(0.0);
    });
  });

  describe('mapPhrasesToBboxes', () => {
    const mockPages: OCRPage[] = [
      {
        page: 1,
        text: 'Ingredients: milk, sugar, flour',
        boxes: [
          {
            text: 'milk',
            page: 1,
            bbox: { x: 0.1, y: 0.2, w: 0.1, h: 0.05 },
          },
          {
            text: 'sugar',
            page: 1,
            bbox: { x: 0.3, y: 0.2, w: 0.1, h: 0.05 },
          },
          {
            text: 'flour',
            page: 1,
            bbox: { x: 0.5, y: 0.2, w: 0.1, h: 0.05 },
          },
        ],
      },
    ];

    it('should map phrases to bounding boxes', () => {
      const matches: Match[] = [
        {
          allergen: 'milk',
          kind: 'DIRECT',
          phrase: 'milk',
          page: 1,
          confidence: 0.9,
          sources: ['rules:milk'],
        },
      ];

      const mappedMatches = mapPhrasesToBboxes(matches, mockPages);

      expect(mappedMatches[0].bbox).toEqual({
        x: 0.1,
        y: 0.2,
        w: 0.1,
        h: 0.05,
      });
    });

    it('should handle missing bounding boxes', () => {
      const matches: Match[] = [
        {
          allergen: 'milk',
          kind: 'DIRECT',
          phrase: 'milk',
          page: 1,
          confidence: 0.9,
          sources: ['rules:milk'],
        },
      ];

      const pagesWithoutBoxes: OCRPage[] = [
        {
          page: 1,
          text: 'Ingredients: milk, sugar',
          boxes: [],
        },
      ];

      const mappedMatches = mapPhrasesToBboxes(matches, pagesWithoutBoxes);

      expect(mappedMatches[0].bbox).toBeUndefined();
    });

    it('should handle partial matches', () => {
      const matches: Match[] = [
        {
          allergen: 'milk',
          kind: 'DIRECT',
          phrase: 'milk powder',
          page: 1,
          confidence: 0.9,
          sources: ['rules:milk'],
        },
      ];

      const mappedMatches = mapPhrasesToBboxes(matches, mockPages);

      // Should find the best matching box (milk)
      expect(mappedMatches[0].bbox).toBeDefined();
    });
  });
});
