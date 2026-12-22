import { fireEvent, render, screen } from '@testing-library/react';
import { SystemDiagram } from '../system-diagram';
import { createSimulation } from '../../simulation/engine';

it('selects a service by keyboard and exposes its health in the accessible name', () => {
  const onSelect = vi.fn<() => void>();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  render(
    <SystemDiagram
      snapshot={createSimulation().getSnapshot()}
      selectedId="gateway"
      highlightedEdge={null}
      onSelect={onSelect}
    />,
  );
  const orders = screen.getByRole('button', { name: 'Orders, healthy' });
  fireEvent.keyDown(orders, { key: 'Enter' });
  expect(onSelect).toHaveBeenCalledWith('orders');
});

afterEach(() => vi.restoreAllMocks());
