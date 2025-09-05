import { AllergenType } from './schema';

// Allergen dictionaries with synonyms in multiple languages
export const ALLERGEN_DICTIONARIES: Record<AllergenType, string[]> = {
  milk: [
    // English
    'milk', 'lactose', 'whey', 'casein', 'caseinate', 'dairy', 'butter', 'cheese', 'cream',
    // French
    'lait', 'lactose', 'lactosérum', 'caséine', 'caséinate', 'beurre', 'fromage', 'crème',
    // German
    'milch', 'laktose', 'molke', 'kasein', 'kaseinat', 'butter', 'käse', 'sahne',
    // Polish
    'mleko', 'laktoza', 'serwatka', 'kazeina', 'kazeinian', 'masło', 'ser', 'śmietana',
    // Spanish
    'leche', 'lactosa', 'suero', 'caseína', 'caseinato', 'mantequilla', 'queso', 'crema',
    // Italian
    'latte', 'lattosio', 'siero', 'caseina', 'caseinato', 'burro', 'formaggio', 'panna',
    // Dutch
    'melk', 'lactose', 'wei', 'caseïne', 'caseinaat', 'boter', 'kaas', 'room',
  ],
  
  gluten: [
    // English
    'gluten', 'wheat', 'rye', 'barley', 'oats', 'spelt', 'durum', 'semolina', 'flour',
    // French
    'gluten', 'blé', 'seigle', 'orge', 'avoine', 'épeautre', 'blé dur', 'semoule', 'farine',
    // German
    'gluten', 'weizen', 'roggen', 'gerste', 'hafer', 'dinkel', 'hartweizen', 'grieß', 'mehl',
    // Polish
    'gluten', 'pszenica', 'żyto', 'jęczmień', 'owies', 'orkisz', 'pszenica durum', 'kasza manna', 'mąka',
    // Spanish
    'gluten', 'trigo', 'centeno', 'cebada', 'avena', 'espelta', 'trigo duro', 'sémola', 'harina',
    // Italian
    'gluten', 'grano', 'segale', 'orzo', 'avena', 'farro', 'grano duro', 'semolino', 'farina',
    // Dutch
    'gluten', 'tarwe', 'rogge', 'gerst', 'haver', 'spelt', 'harde tarwe', 'griesmeel', 'meel',
  ],
  
  nuts: [
    // English
    'almonds', 'hazelnuts', 'walnuts', 'cashews', 'pecan', 'brazil nuts', 'pistachios', 'macadamia', 'nuts',
    // French
    'amandes', 'noisettes', 'noix', 'noix de cajou', 'pacanes', 'noix du brésil', 'pistaches', 'noix de macadamia', 'noix',
    // German
    'mandeln', 'haselnüsse', 'walnüsse', 'cashewnüsse', 'pecannüsse', 'paranüsse', 'pistazien', 'macadamianüsse', 'nüsse',
    // Polish
    'migdały', 'orzechy laskowe', 'orzechy włoskie', 'orzechy nerkowca', 'orzechy pekan', 'orzechy brazylijskie', 'pistacje', 'orzechy makadamia', 'orzechy',
    // Spanish
    'almendras', 'avellanas', 'nueces', 'anacardos', 'pacanas', 'nueces de brasil', 'pistachos', 'nueces de macadamia', 'frutos secos',
    // Italian
    'mandorle', 'nocciole', 'noci', 'anacardi', 'noci pecan', 'noci del brasile', 'pistacchi', 'noci di macadamia', 'frutta secca',
    // Dutch
    'amandelen', 'hazelnoten', 'walnoten', 'cashewnoten', 'pecannoten', 'paranoten', 'pistachenoten', 'macadamianoten', 'noten',
  ],
  
  peanuts: [
    // English
    'peanut', 'groundnut', 'peanuts', 'groundnuts',
    // French
    'cacahuète', 'cacahuètes', 'arachide', 'arachides',
    // German
    'erdnuss', 'erdnüsse', 'erdnuß', 'erdnüße',
    // Polish
    'orzeszki ziemne', 'orzeszki arachidowe', 'arachidowe',
    // Spanish
    'cacahuete', 'cacahuetes', 'maní', 'maníes',
    // Italian
    'arachide', 'arachidi', 'noccioline americane',
    // Dutch
    'pinda', 'pinda\'s', 'aardnoot', 'aardnoten',
  ],
  
  soy: [
    // English
    'soy', 'soya', 'soybean', 'soybeans', 'soy sauce', 'soy lecithin', 'lecithin',
    // French
    'soja', 'soya', 'haricot de soja', 'sauce soja', 'lécithine de soja', 'lécithine',
    // German
    'soja', 'sojabohnen', 'sojasauce', 'sojalecithin', 'lecithin',
    // Polish
    'soja', 'sojowe', 'sos sojowy', 'lecytyna sojowa', 'lecytyna',
    // Spanish
    'soja', 'soya', 'frijol de soja', 'salsa de soja', 'lecitina de soja', 'lecitina',
    // Italian
    'soia', 'fagioli di soia', 'salsa di soia', 'lecitina di soia', 'lecitina',
    // Dutch
    'soja', 'sojabonen', 'sojasaus', 'sojalecithine', 'lecithine',
  ],
  
  sesame: [
    // English
    'sesame', 'sesame seeds', 'tahini', 'sesame oil',
    // French
    'sésame', 'graines de sésame', 'tahini', 'huile de sésame',
    // German
    'sesam', 'sesamsamen', 'tahini', 'sesamöl',
    // Polish
    'sezam', 'sezamu', 'nasiona sezamu', 'tahini', 'olej sezamowy',
    // Spanish
    'sésamo', 'semillas de sésamo', 'tahini', 'aceite de sésamo',
    // Italian
    'sesamo', 'semi di sesamo', 'tahini', 'olio di sesamo',
    // Dutch
    'sesam', 'sesamzaad', 'tahini', 'sesamolie',
  ],
};

// E-numbers and additives
export const E_NUMBERS = {
  sulfites: ['E220', 'E221', 'E222', 'E223', 'E224', 'E225', 'E226', 'E227', 'E228'],
  soyLecithin: ['E322'],
};

// "May contain" patterns in 7 languages (case-insensitive, strip diacritics)
export const MAY_CONTAIN_PATTERNS = [
  // Polish
  /moze zawierac( sladowe ilosci)?|wyprodukowano w zakladzie, w ktorym/gi,
  // English
  /may contain( traces of)?|produced in a facility that (also )?processes/gi,
  // German
  /kann spuren von|kann enthalten|hergestellt in einem betrieb, der auch/gi,
  // French
  /peut contenir( des traces de)?|fabriqu[e|é] dans un atelier qui( traite| transforme) aussi/gi,
  // Dutch
  /kan sporen bevatten|kan bevatten|geproduceerd in een fabriek die ook/gi,
  // Spanish
  /puede contener( trazas de)?|elaborado en una f[a|á]brica que tambi[e|é]n procesa/gi,
  // Italian
  /pu[o|ò] contenere( tracce di)?|prodotto in uno stabilimento che (utilizza|lavora) anche/gi,
];

// Normalization function to strip diacritics and normalize text
export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove diacritics
    .replace(/[^\w\s]/g, ' ') // Replace punctuation with spaces
    .replace(/\s+/g, ' ') // Normalize whitespace
    .trim();
}

// Function to find allergen matches in text with improved precision
export function findAllergenMatches(text: string, userAllergies: AllergenType[]): Array<{
  allergen: AllergenType;
  phrase: string;
  confidence: number;
  sources: string[];
}> {
  const matches: Array<{
    allergen: AllergenType;
    phrase: string;
    confidence: number;
    sources: string[];
  }> = [];
  
  const normalizedText = normalizeText(text);
  
  // Check for direct allergen matches with word boundaries
  for (const allergen of userAllergies) {
    const synonyms = ALLERGEN_DICTIONARIES[allergen];
    for (const synonym of synonyms) {
      const normalizedSynonym = normalizeText(synonym);
      
      // Use word boundaries to avoid partial matches
      const regex = new RegExp(`\\b${normalizedSynonym.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
      const match = normalizedText.match(regex);
      
      if (match) {
        // Find the original text match (case-sensitive)
        const originalRegex = new RegExp(`\\b${synonym.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
        const originalMatch = text.match(originalRegex);
        const phrase = originalMatch ? originalMatch[0] : match[0];
        
        matches.push({
          allergen,
          phrase,
          confidence: 0.9,
          sources: [`rules:${allergen}.${synonym}`],
        });
      }
    }
  }
  
  // Check for "may contain" patterns with context
  for (const pattern of MAY_CONTAIN_PATTERNS) {
    const mayContainMatch = text.match(pattern);
    if (mayContainMatch) {
      // Look for allergens in the same sentence or nearby context
      const sentences = text.split(/[.!?]+/);
      for (const sentence of sentences) {
        if (pattern.test(sentence)) {
          const normalizedSentence = normalizeText(sentence);
          for (const allergen of userAllergies) {
            const synonyms = ALLERGEN_DICTIONARIES[allergen];
            for (const synonym of synonyms) {
              const normalizedSynonym = normalizeText(synonym);
              if (normalizedSentence.includes(normalizedSynonym)) {
                matches.push({
                  allergen,
                  phrase: `${mayContainMatch[0]} ${synonym}`,
                  confidence: 0.7,
                  sources: ['rules:may_contain'],
                });
              }
            }
          }
        }
      }
    }
  }
  
  // Check for E-numbers with context
  for (const eNumber of E_NUMBERS.sulfites) {
    if (text.includes(eNumber)) {
      matches.push({
        allergen: 'soy' as AllergenType, // Using soy as placeholder for sulfites
        phrase: eNumber,
        confidence: 0.5,
        sources: ['rules:sulfites'],
      });
    }
  }
  
  // Check for E322 (lecithin) - only if explicitly soy
  if (text.includes('E322')) {
    const lecithinContext = text.toLowerCase();
    if (lecithinContext.includes('soy') || lecithinContext.includes('soja')) {
      matches.push({
        allergen: 'soy',
        phrase: 'E322 (soy lecithin)',
        confidence: 0.8,
        sources: ['rules:soy.lecithin'],
      });
    } else {
      matches.push({
        allergen: 'soy' as AllergenType, // Using soy as placeholder
        phrase: 'E322',
        confidence: 0.3, // Low confidence if not explicitly soy
        sources: ['rules:lecithin.unknown'],
      });
    }
  }
  
  return matches;
}
