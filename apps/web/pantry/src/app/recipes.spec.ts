import { describe, expect, it } from 'vitest';
import { getRecipeMatches } from './recipes';

const inventory = [
  'tomatoes',
  'red onion',
  'cucumber',
  'feta',
  'olive oil',
  'lemon',
  'parsley',
  'pasta',
  'garlic',
  'parmesan',
  'eggs',
  'spinach',
  'quinoa',
  'sweet potato',
  'black beans',
  'avocado',
  'lime',
  'yogurt',
  'tahini',
];

describe('recipe matching', () => {
  it('moves the chickpea bowl from one missing ingredient to ready when chickpeas are added', () => {
    const before = getRecipeMatches(inventory).find(
      ({ recipe }) => recipe.id === 'chickpea-bowl',
    );
    const after = getRecipeMatches([...inventory, 'chickpeas']).find(
      ({ recipe }) => recipe.id === 'chickpea-bowl',
    );

    expect(before?.missing).toEqual(['chickpeas']);
    expect(after?.missing).toEqual([]);
  });

  it('only includes genuinely missing ingredients in shopping additions', () => {
    const match = getRecipeMatches(inventory).find(
      ({ recipe }) => recipe.id === 'chickpea-bowl',
    );
    expect(match?.missing).not.toContain('quinoa');
    expect(match?.missing).toContain('chickpeas');
  });
});
