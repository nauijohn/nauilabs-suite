import { render, screen } from '@testing-library/react';
import { App } from './App';

describe('App', () => {
  it('names itself and says what the model shows', () => {
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: 'Strata' })).toBeTruthy();
    expect(
      screen.getByText('Buildings standing today, by the year they were built.'),
    ).toBeTruthy();
  });
});
