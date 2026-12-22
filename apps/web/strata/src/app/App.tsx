/** What the model is, said before anything else: it is not the city as it once looked. */
export const WHAT_THIS_SHOWS = 'Buildings standing today, by the year they were built.';

export function App() {
  return (
    <main>
      <header>
        <h1>Strata</h1>
        <p>{WHAT_THIS_SHOWS}</p>
      </header>
    </main>
  );
}
