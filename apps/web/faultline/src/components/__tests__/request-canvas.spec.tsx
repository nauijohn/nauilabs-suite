import { render, screen } from '@testing-library/react';
import { RequestCanvas } from '../request-canvas';

it('renders static request counts when canvas is unavailable', () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const requests = Array.from({ length: 3 }, (_, id) => ({
    id,
    idempotencyKey: `checkout-${id}`,
    kind: 'checkout' as const,
    serviceId: 'orders' as const,
    edgeId: 'gateway-orders' as const,
    status: 'processing' as const,
    attempt: 1,
    progress: 0.5,
    failureReason: null,
    totalLatencyMs: null,
    attemptedStages: ['gateway' as const, 'orders' as const],
  }));
  render(<RequestCanvas requests={requests} running={true} />);
  expect(
    screen.getByRole('list', { name: 'Request flow counts' }),
  ).toBeTruthy();
  expect(screen.getByText('3 requests on Gateway → Orders')).toBeTruthy();
});

afterEach(() => vi.restoreAllMocks());
