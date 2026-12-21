export type Group = 'Produce' | 'Fridge' | 'Cupboard';

export interface Recipe {
  id: string;
  title: string;
  description: string;
  time: number;
  servings: number;
  image: string;
  photographer: string;
  photoUrl: string;
  ingredients: { id: string; amount: string }[];
  steps: string[];
}

export const ingredientGroups: Record<Group, string[]> = {
  Produce: [
    'avocado',
    'cucumber',
    'garlic',
    'lemon',
    'lime',
    'parsley',
    'red onion',
    'spinach',
    'sweet potato',
    'tomatoes',
  ],
  Fridge: ['eggs', 'feta', 'parmesan', 'yogurt'],
  Cupboard: [
    'black beans',
    'chickpeas',
    'olive oil',
    'pasta',
    'quinoa',
    'tahini',
  ],
};

export const allIngredients = Object.values(ingredientGroups).flat().sort();
export const initialInventory = allIngredients.filter(
  (ingredient) => ingredient !== 'chickpeas',
);

export function ingredientName(id: string) {
  return id.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export const recipes: Recipe[] = [
  {
    id: 'chickpea-bowl',
    title: 'Golden chickpea bowl',
    description:
      'Roasted sweet potato, herby quinoa and a lemon-tahini drizzle.',
    time: 35,
    servings: 2,
    image:
      'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1600&q=88',
    photographer: 'Anna Pelzer',
    photoUrl: 'https://unsplash.com/photos/IGfIGP5ONV0',
    ingredients: [
      { id: 'chickpeas', amount: '1 can, drained' },
      { id: 'quinoa', amount: '¾ cup' },
      { id: 'sweet potato', amount: '1 medium' },
      { id: 'spinach', amount: '2 large handfuls' },
      { id: 'lemon', amount: '½, juiced' },
      { id: 'tahini', amount: '2 tbsp' },
      { id: 'olive oil', amount: '1 tbsp' },
    ],
    steps: [
      'Heat the oven to 220°C. Cube the sweet potato, toss with half the olive oil, and roast for 20 minutes until caramelised at the edges.',
      'Rinse the quinoa, then simmer in 1½ cups water for 15 minutes. Fluff with a fork and leave covered for 5 minutes.',
      'Add the chickpeas to the roasting tray for the final 10 minutes. Whisk tahini, lemon juice and 2 tablespoons water until pourable.',
      'Fold spinach through the warm quinoa. Divide between bowls, add sweet potato and chickpeas, then finish with the tahini drizzle.',
    ],
  },
  {
    id: 'greek-salad',
    title: 'Sunlit Greek salad',
    description: 'Crisp vegetables, creamy feta and plenty of lemon.',
    time: 15,
    servings: 2,
    image:
      'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=1200&q=85',
    photographer: 'Sara Dubler',
    photoUrl: 'https://unsplash.com/photos/e6e99c3679fe',
    ingredients: [
      { id: 'tomatoes', amount: '3 ripe' },
      { id: 'cucumber', amount: '½ large' },
      { id: 'red onion', amount: '¼, thinly sliced' },
      { id: 'feta', amount: '100 g' },
      { id: 'olive oil', amount: '2 tbsp' },
      { id: 'lemon', amount: '½, juiced' },
    ],
    steps: [
      'Chop the tomatoes and cucumber into generous pieces and place in a wide bowl.',
      'Scatter over the red onion and crumble in the feta.',
      'Dress with olive oil and lemon just before serving. Season and gently toss.',
    ],
  },
  {
    id: 'lemon-pasta',
    title: 'Silky lemon pasta',
    description: 'A glossy parmesan sauce with garlic and fresh greens.',
    time: 25,
    servings: 2,
    image:
      'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=1200&q=85',
    photographer: 'Erol Ahmed',
    photoUrl: 'https://unsplash.com/photos/cdd812d0e601',
    ingredients: [
      { id: 'pasta', amount: '200 g' },
      { id: 'parmesan', amount: '50 g, finely grated' },
      { id: 'lemon', amount: '1, zest and juice' },
      { id: 'garlic', amount: '2 cloves' },
      { id: 'spinach', amount: '2 handfuls' },
      { id: 'olive oil', amount: '1 tbsp' },
    ],
    steps: [
      'Cook pasta in well-salted water until just al dente, reserving a cup of pasta water.',
      'Soften sliced garlic in olive oil, then add lemon zest and spinach.',
      'Toss in pasta, parmesan and a splash of pasta water off the heat until glossy. Add lemon juice to taste.',
    ],
  },
  {
    id: 'black-bean-toast',
    title: 'Smashed avocado & black beans',
    description: 'Lime, herbs and creamy avocado on hearty toast.',
    time: 12,
    servings: 1,
    image:
      'https://images.unsplash.com/photo-1541519227354-08fa5d50c44d?auto=format&fit=crop&w=1200&q=85',
    photographer: 'Joseph Gonzalez',
    photoUrl: 'https://unsplash.com/photos/08fa5d50c44d',
    ingredients: [
      { id: 'avocado', amount: '1 ripe' },
      { id: 'black beans', amount: '½ can' },
      { id: 'lime', amount: '½, juiced' },
      { id: 'red onion', amount: '2 tbsp, diced' },
      { id: 'parsley', amount: 'Small handful' },
    ],
    steps: [
      'Mash the avocado with lime juice and a pinch of salt.',
      'Warm the black beans and fold through the red onion.',
      'Pile avocado and beans onto toast, then scatter with parsley.',
    ],
  },
  {
    id: 'shakshuka',
    title: 'Slow Sunday shakshuka',
    description: 'Eggs poached in a rich tomato sauce with cool yogurt.',
    time: 30,
    servings: 2,
    image:
      'https://images.unsplash.com/photo-1590412200988-a436970781fa?auto=format&fit=crop&w=1200&q=85',
    photographer: 'Unsplash contributor',
    photoUrl: 'https://unsplash.com',
    ingredients: [
      { id: 'eggs', amount: '4' },
      { id: 'tomatoes', amount: '5 ripe, chopped' },
      { id: 'garlic', amount: '2 cloves' },
      { id: 'red onion', amount: '½, sliced' },
      { id: 'yogurt', amount: 'To serve' },
      { id: 'olive oil', amount: '1 tbsp' },
    ],
    steps: [
      'Soften onion and garlic in olive oil until sweet and translucent.',
      'Add tomatoes and simmer for 15 minutes until rich and reduced.',
      'Make four wells and crack in the eggs. Cover and cook until whites are set. Serve with yogurt.',
    ],
  },
];

export function getRecipeMatches(inventory: string[]) {
  const available = new Set(inventory);
  return recipes
    .map((recipe) => ({
      recipe,
      missing: recipe.ingredients
        .filter(({ id }) => !available.has(id))
        .map(({ id }) => id),
    }))
    .filter(({ missing }) => missing.length <= 1)
    .sort(
      (a, b) =>
        a.missing.length - b.missing.length || a.recipe.time - b.recipe.time,
    );
}
