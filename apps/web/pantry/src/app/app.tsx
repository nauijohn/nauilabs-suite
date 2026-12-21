import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Icon } from './Icon';
import {
  allIngredients,
  getRecipeMatches,
  ingredientGroups,
  ingredientName,
  initialInventory,
  Recipe,
} from './recipes';

type View = 'cook' | 'pantry' | 'shopping';
type StoredState = {
  inventory: string[];
  shopping: string[];
  checked: string[];
};
const storageKey = 'pantry-state-v1';

function loadState(): StoredState {
  try {
    const stored = localStorage.getItem(storageKey);
    if (stored) return JSON.parse(stored) as StoredState;
  } catch {
    return { inventory: initialInventory, shopping: [], checked: [] };
  }
  return { inventory: initialInventory, shopping: [], checked: [] };
}

export function App() {
  const [initial] = useState(loadState);
  const [inventory, setInventory] = useState(initial.inventory);
  const [shopping, setShopping] = useState(initial.shopping);
  const [checked, setChecked] = useState(initial.checked);
  const [view, setView] = useState<View>('cook');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState('chickpea-bowl');
  const [filter, setFilter] = useState<'all' | 'ready' | 'missing'>('all');
  const [message, setMessage] = useState('');

  const matches = useMemo(() => getRecipeMatches(inventory), [inventory]);
  const selected =
    matches.find(({ recipe }) => recipe.id === selectedId) ?? matches[0];
  const suggestions = query.trim()
    ? allIngredients.filter(
        (item) =>
          item.includes(query.toLowerCase()) && !inventory.includes(item),
      )
    : [];

  useEffect(() => {
    localStorage.setItem(
      storageKey,
      JSON.stringify({ inventory, shopping, checked }),
    );
  }, [inventory, shopping, checked]);

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(''), 3500);
    return () => window.clearTimeout(timer);
  }, [message]);

  function addIngredient(ingredient: string) {
    if (!ingredient || inventory.includes(ingredient)) return;
    setInventory((items) => [...items, ingredient]);
    setShopping((items) => items.filter((item) => item !== ingredient));
    setChecked((items) => items.filter((item) => item !== ingredient));
    setQuery('');
    setMessage(`${ingredientName(ingredient)} added to your pantry`);
  }

  function submitIngredient(event: FormEvent) {
    event.preventDefault();
    const match =
      suggestions[0] ??
      allIngredients.find((item) => item === query.trim().toLowerCase());
    if (match) addIngredient(match);
  }

  function removeIngredient(ingredient: string) {
    setInventory((items) => items.filter((item) => item !== ingredient));
  }

  function addMissing(recipe: Recipe, missing: string[]) {
    setShopping((items) => [...new Set([...items, ...missing])]);
    setMessage(
      `${missing.map(ingredientName).join(', ')} added to your shopping list`,
    );
  }

  function addPurchases() {
    setInventory((items) => [...new Set([...items, ...checked])]);
    setShopping((items) => items.filter((item) => !checked.includes(item)));
    setMessage(
      `${checked.length} ${checked.length === 1 ? 'ingredient' : 'ingredients'} added to your pantry`,
    );
    setChecked([]);
  }

  function InventoryPanel({ full = false }: { full?: boolean }) {
    return (
      <section
        className={`inventory-panel ${full ? 'inventory-full' : ''}`}
        aria-labelledby={full ? 'pantry-heading' : 'inventory-heading'}
      >
        <div className="panel-heading">
          <div>
            <h2 id={full ? 'pantry-heading' : 'inventory-heading'}>
              Your pantry
            </h2>
            <p>{inventory.length} ingredients, ready when you are.</p>
          </div>
          <span className="count-badge">{inventory.length}</span>
        </div>
        <form className="ingredient-form" onSubmit={submitIngredient}>
          <label htmlFor={full ? 'ingredient-full' : 'ingredient-cook'}>
            Add an ingredient
          </label>
          <div className="search-field">
            <Icon name="search" size={18} />
            <input
              id={full ? 'ingredient-full' : 'ingredient-cook'}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search ingredients…"
              autoComplete="off"
            />
            {query && (
              <button
                type="button"
                className="icon-button clear-search"
                aria-label="Clear search"
                onClick={() => setQuery('')}
              >
                <Icon name="x" size={16} />
              </button>
            )}
          </div>
          {suggestions.length > 0 && (
            <div className="suggestions">
              {suggestions.slice(0, 5).map((ingredient) => (
                <button
                  type="button"
                  key={ingredient}
                  aria-label={`Add ${ingredientName(ingredient)}`}
                  onClick={() => addIngredient(ingredient)}
                >
                  <span>{ingredientName(ingredient)}</span>
                  <Icon name="plus" size={16} />
                  <span className="sr-only">
                    Add {ingredientName(ingredient)}
                  </span>
                </button>
              ))}
            </div>
          )}
          {query && suggestions.length === 0 && (
            <p className="no-suggestion">No new ingredients match “{query}”.</p>
          )}
        </form>
        <div className="ingredient-groups">
          {(
            Object.keys(ingredientGroups) as (keyof typeof ingredientGroups)[]
          ).map((group) => {
            const ingredients = ingredientGroups[group].filter((item) =>
              inventory.includes(item),
            );
            return (
              <div className="ingredient-group" key={group}>
                <h3>
                  {group}
                  <span>{ingredients.length}</span>
                </h3>
                <div className="ingredient-tags">
                  {ingredients.map((ingredient) => (
                    <span className="ingredient-tag" key={ingredient}>
                      {ingredientName(ingredient)}
                      <button
                        aria-label={`Remove ${ingredientName(ingredient)}`}
                        onClick={() => removeIngredient(ingredient)}
                      >
                        <Icon name="x" size={13} />
                      </button>
                    </span>
                  ))}
                  {ingredients.length === 0 && (
                    <p className="empty-group">Nothing here yet.</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  function RecipeDetails() {
    if (!selected) return null;
    const { recipe, missing } = selected;
    return (
      <article className="recipe-detail" aria-labelledby="recipe-title">
        <div className="hero-photo">
          <img src={recipe.image} alt={`${recipe.title}, freshly prepared`} />
          <span
            className={`status ${missing.length ? 'status-missing' : 'status-ready'}`}
          >
            {missing.length ? (
              'One ingredient away'
            ) : (
              <>
                <Icon name="check" size={15} /> Ready to cook
              </>
            )}
          </span>
          <a
            className="photo-credit"
            href={recipe.photoUrl}
            target="_blank"
            rel="noreferrer"
          >
            Photo · {recipe.photographer}
          </a>
        </div>
        <div className="recipe-intro">
          <div>
            <h1 id="recipe-title">{recipe.title}</h1>
            <p>{recipe.description}</p>
          </div>
          <div className="recipe-time">
            <Icon name="clock" size={18} />
            <span>
              {recipe.time} min<small>{recipe.servings} servings</small>
            </span>
          </div>
        </div>
        {missing.length > 0 ? (
          <div className="missing-callout">
            <div>
              <strong>Almost there.</strong>
              <p>
                Missing {missing.map(ingredientName).join(', ')}. Add it to your
                list or pantry to unlock this recipe.
              </p>
            </div>
            <button
              className="primary-button"
              onClick={() => addMissing(recipe, missing)}
            >
              Add {missing.map(ingredientName).join(', ')} to list
              <Icon name="plus" size={17} />
            </button>
          </div>
        ) : (
          <div className="ready-callout">
            <span>
              <Icon name="check" size={20} />
            </span>
            <div>
              <strong>Everything’s on hand.</strong>
              <p>You’re ready to make something lovely.</p>
            </div>
          </div>
        )}
        <div className="method-grid">
          <div className="recipe-ingredients">
            <h2>Ingredients</h2>
            <ul>
              {recipe.ingredients.map(({ id, amount }) => (
                <li
                  key={id}
                  className={missing.includes(id) ? 'is-missing' : ''}
                >
                  <span>{ingredientName(id)}</span>
                  <small>{amount}</small>
                </li>
              ))}
            </ul>
          </div>
          <div className="recipe-steps">
            <h2>Method</h2>
            <ol>
              {recipe.steps.map((step, index) => (
                <li key={step}>
                  <span>{index + 1}</span>
                  <p>{step}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </article>
    );
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <button
          className="brand"
          onClick={() => setView('cook')}
          aria-label="Pantry home"
        >
          <span className="brand-mark">
            <i />
            <i />
            <i />
          </span>
          <span>pantry</span>
        </button>
        <nav aria-label="Main navigation">
          <button
            className={view === 'cook' ? 'active' : ''}
            onClick={() => setView('cook')}
          >
            <Icon name="cook" />
            <span>Cook</span>
          </button>
          <button
            className={view === 'pantry' ? 'active' : ''}
            onClick={() => setView('pantry')}
          >
            <Icon name="pantry" />
            <span>Pantry</span>
          </button>
          <button
            className={view === 'shopping' ? 'active' : ''}
            onClick={() => setView('shopping')}
          >
            <Icon name="bag" />
            <span>Shopping List</span>
            {shopping.length > 0 && <b>{shopping.length}</b>}
          </button>
        </nav>
        <div className="local-note">
          <span />
          Saved on this device
        </div>
      </header>

      <main>
        {view === 'cook' && (
          <div className="cook-layout page-width">
            <div className="results-column">
              <div className="cook-heading">
                <h2>What shall we cook?</h2>
                <p>Good food starts with what you already have.</p>
              </div>
              {RecipeDetails()}
              <section className="more-recipes">
                <div className="section-heading">
                  <h2>More from your pantry</h2>
                  <div className="filter-tabs" aria-label="Filter recipes">
                    {(['all', 'ready', 'missing'] as const).map((value) => (
                      <button
                        key={value}
                        className={filter === value ? 'active' : ''}
                        onClick={() => setFilter(value)}
                      >
                        {value === 'all'
                          ? 'All'
                          : value === 'ready'
                            ? 'Ready to cook'
                            : 'Missing one'}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="recipe-list">
                  {matches
                    .filter(
                      ({ missing }) =>
                        filter === 'all' ||
                        (filter === 'ready'
                          ? missing.length === 0
                          : missing.length === 1),
                    )
                    .map(({ recipe, missing }) => (
                      <article
                        className={`recipe-card ${selected?.recipe.id === recipe.id ? 'selected' : ''}`}
                        key={recipe.id}
                      >
                        <img src={recipe.image} alt="" />
                        <div className="recipe-card-copy">
                          <span
                            className={
                              missing.length ? 'missing-label' : 'ready-label'
                            }
                          >
                            {missing.length
                              ? `Missing ${missing.map(ingredientName).join(', ')}`
                              : 'Ready to cook'}
                          </span>
                          <h3>{recipe.title}</h3>
                          <p>
                            {recipe.time} min · {recipe.ingredients.length}{' '}
                            ingredients
                          </p>
                        </div>
                        <button
                          className="round-button"
                          aria-label={`View ${recipe.title}`}
                          onClick={() => {
                            setSelectedId(recipe.id);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                        >
                          <Icon name="arrow" />
                        </button>
                      </article>
                    ))}
                </div>
              </section>
            </div>
            <aside className="cook-sidebar">{InventoryPanel({})}</aside>
          </div>
        )}

        {view === 'pantry' && (
          <div className="single-view page-width">
            <div className="page-intro">
              <h1>A place for everything.</h1>
              <p>
                Keep your kitchen up to date. Your recipe suggestions will
                follow along.
              </p>
            </div>
            {InventoryPanel({ full: true })}
          </div>
        )}

        {view === 'shopping' && (
          <div className="shopping-view page-width">
            <div className="page-intro">
              <h1>Just what you need.</h1>
              <p>Missing ingredients from your recipes, all in one place.</p>
            </div>
            <section className="shopping-list" aria-label="Ingredients to buy">
              <div className="shopping-list-heading">
                <h2>
                  Shopping list <span>{shopping.length}</span>
                </h2>
                {checked.length > 0 && (
                  <button className="primary-button" onClick={addPurchases}>
                    <Icon name="pantry" size={18} />
                    Add {checked.length} to pantry
                  </button>
                )}
              </div>
              {shopping.length ? (
                <ul>
                  {shopping.map((ingredient) => (
                    <li
                      key={ingredient}
                      className={checked.includes(ingredient) ? 'checked' : ''}
                    >
                      <label>
                        <input
                          type="checkbox"
                          checked={checked.includes(ingredient)}
                          onChange={() =>
                            setChecked((items) =>
                              items.includes(ingredient)
                                ? items.filter((item) => item !== ingredient)
                                : [...items, ingredient],
                            )
                          }
                        />
                        <span className="custom-check">
                          <Icon name="check" size={15} />
                        </span>
                        <span>{ingredientName(ingredient)}</span>
                      </label>
                      <button
                        className="icon-button"
                        aria-label={`Remove ${ingredientName(ingredient)} from list`}
                        onClick={() =>
                          setShopping((items) =>
                            items.filter((item) => item !== ingredient),
                          )
                        }
                      >
                        <Icon name="x" size={17} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="empty-shopping">
                  <span>
                    <Icon name="bag" size={28} />
                  </span>
                  <h2>Your list is beautifully empty.</h2>
                  <p>
                    Choose a recipe that’s missing an ingredient and we’ll add
                    it here.
                  </p>
                  <button
                    className="text-button"
                    onClick={() => setView('cook')}
                  >
                    Find a recipe
                    <Icon name="arrow" size={17} />
                  </button>
                </div>
              )}
            </section>
            <p className="shopping-tip">
              Tick items as you shop, then add your purchases to the pantry in
              one tap.
            </p>
          </div>
        )}
      </main>
      <output className="toast" aria-live="polite">
        {message && (
          <>
            <Icon name="check" size={17} />
            {message}
          </>
        )}
      </output>
      <footer>
        <span>Cook well. Waste less.</span>
        <span>Pantry · Your kitchen, thoughtfully organised.</span>
      </footer>
    </div>
  );
}

export default App;
