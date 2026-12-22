import { fireEvent, render, screen } from '@testing-library/react';
import { ServiceInspector } from '../service-inspector';
import { createSimulation } from '../../simulation/engine';

it('dispatches a crash and explains inapplicable controls', () => {
  const dispatch = vi.fn<() => void>();
  render(
    <ServiceInspector
      snapshot={createSimulation().getSnapshot()}
      selectedId="gateway"
      paused={false}
      dispatch={dispatch}
      onHighlightEdge={vi.fn<() => void>()}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Crash gateway-0' }));
  expect(dispatch).toHaveBeenCalledWith({
    type: 'crash-instance',
    serviceId: 'gateway',
    instanceId: 'gateway-0',
  });
  expect(
    screen.getByRole('button', { name: 'Add product cache' }),
  ).toHaveProperty('disabled', true);
  expect(
    screen.getByText('Cache applies only to Orders → Database reads.'),
  ).toBeTruthy();
});

it('disables every mutation while paused with a visible reason', () => {
  render(
    <ServiceInspector
      snapshot={createSimulation().getSnapshot()}
      selectedId="orders"
      paused={true}
      dispatch={vi.fn<() => void>()}
      onHighlightEdge={vi.fn<() => void>()}
    />,
  );
  expect(
    screen.getAllByText('Resume the simulation to change the system.').length,
  ).toBeGreaterThan(0);
  expect(screen.getByRole('button', { name: 'Slow Orders' })).toHaveProperty(
    'disabled',
    true,
  );
});
