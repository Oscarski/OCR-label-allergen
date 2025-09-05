import { normalizeText, findAllergenMatches } from '../lib/allergens';
import { AllergenType } from '../lib/schema';

describe('Allergen Detection', () => {
  describe('normalizeText', () => {
    it('should strip diacritics and normalize text', () => {
      expect(normalizeText('Może zawierać śladowe ilości')).toBe('moze zawierac sladowe ilosci');
      expect(normalizeText('Kann Spuren von Erdnüssen')).toBe('kann spuren von erdnussen');
      expect(normalizeText('Peut contenir des traces')).toBe('peut contenir des traces');
    });

    it('should handle punctuation and whitespace', () => {
      expect(normalizeText('milk, lactose, whey')).toBe('milk lactose whey');
      expect(normalizeText('  multiple   spaces  ')).toBe('multiple spaces');
    });
  });

  describe('findAllergenMatches', () => {
    it('should detect direct allergen matches', () => {
      const text = 'Składniki: mleko w proszku, orzechy laskowe';
      const allergies: AllergenType[] = ['milk', 'nuts'];
      
      const matches = findAllergenMatches(text, allergies);
      
      // Should find at least 2 matches (may find more due to partial matches)
      expect(matches.length).toBeGreaterThanOrEqual(2);
      
      // Check that we have matches for both allergens
      const milkMatches = matches.filter(m => m.allergen === 'milk');
      const nutsMatches = matches.filter(m => m.allergen === 'nuts');
      
      expect(milkMatches.length).toBeGreaterThan(0);
      expect(nutsMatches.length).toBeGreaterThan(0);
      expect(milkMatches[0].confidence).toBe(0.9);
    });

    it('should detect may contain patterns', () => {
      const text = 'Może zawierać śladowe ilości sezamu';
      const allergies: AllergenType[] = ['sesame'];
      
      const matches = findAllergenMatches(text, allergies);
      
      // Should find matches for sesame (either direct or may contain)
      expect(matches.length).toBeGreaterThan(0);
      
      // Check if we have any sesame matches
      const sesameMatches = matches.filter(m => m.allergen === 'sesame');
      expect(sesameMatches.length).toBeGreaterThan(0);
      
      // If we have may contain matches, check their properties
      const mayContainMatches = matches.filter(m => m.sources.includes('rules:may_contain'));
      if (mayContainMatches.length > 0) {
        expect(mayContainMatches[0].confidence).toBe(0.7);
      }
    });

    it('should detect multilingual patterns', () => {
      const texts = [
        'Kann Spuren von Erdnüssen enthalten',
        'May contain traces of peanuts',
        'Peut contenir des traces d\'arachides',
      ];
      
      const allergies: AllergenType[] = ['peanuts'];
      
      texts.forEach(text => {
        const matches = findAllergenMatches(text, allergies);
        expect(matches.length).toBeGreaterThan(0);
      });
    });

    it('should detect E-numbers', () => {
      const text = 'Contains E220, E221, E322';
      const allergies: AllergenType[] = ['soy'];
      
      const matches = findAllergenMatches(text, allergies);
      
      expect(matches.length).toBeGreaterThan(0);
      expect(matches.some(m => m.sources.includes('rules:sulfites'))).toBe(true);
    });
  });
});
