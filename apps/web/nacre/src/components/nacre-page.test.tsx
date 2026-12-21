import { render, screen } from '@testing-library/react';
import { NacrePage } from './nacre-page';

describe('NacrePage', () => {
  it('renders the product story and live canvas labels without WebGL', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);

    render(<NacrePage />);

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Surfaces that answer to light.',
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole('heading', { name: 'Fabric without polygons.' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('heading', { name: 'Source plates.' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('img', {
        name: 'Live silk field. Drag to warp the silk field with your pointer.',
      }),
    ).toBeTruthy();
    expect(screen.getAllByRole('img')).toHaveLength(9);

    vi.restoreAllMocks();
  });
});
