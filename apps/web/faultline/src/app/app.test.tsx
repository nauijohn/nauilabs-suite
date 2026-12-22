import { act } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import App from './app';
import { SimulationController } from '../controller/simulation-controller';
import { ManualDriver } from '../controller/__tests__/manual-driver';

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function setup() {
  const driver = new ManualDriver();
  const controller = new SimulationController(driver);
  render(<App controller={controller} />);
  return { driver, controller };
}

describe('Faultline integration', () => {
  it('selects with the keyboard and completes a break/fix/recovery flow', () => {
    const { driver } = setup();
    const payments = screen.getByRole('button', { name: 'Payments, healthy' });
    fireEvent.keyDown(payments, { key: 'Enter' });
    expect(
      screen.getByRole('heading', { name: 'Payments inspector' }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Crash payments-0' }));
    expect(screen.getByText(/Payments stopped/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add replica' }));
    fireEvent.click(screen.getByRole('button', { name: 'Restore Payments' }));
    act(() => {
      driver.frame(0);
      driver.frame(1_000);
    });
    expect(
      screen.getByRole('button', { name: 'Payments, healthy' }),
    ).toBeTruthy();
  });

  it('runs the full 90-second challenge and shows a transparent result', () => {
    const { driver } = setup();
    fireEvent.click(
      screen.getByRole('button', { name: 'Survive Black Friday' }),
    );
    act(() => {
      driver.frame(0);
      driver.frame(25_000);
    });
    fireEvent.click(screen.getByRole('button', { name: 'Payments, degraded' }));
    fireEvent.click(screen.getByRole('button', { name: 'Restore Payments' }));
    act(() => {
      driver.frame(55_000);
    });
    fireEvent.click(screen.getByRole('button', { name: 'Queue, down' }));
    fireEvent.click(screen.getByRole('button', { name: 'Restore Queue' }));
    act(() => {
      driver.frame(90_000);
    });

    expect(
      screen.getByRole('heading', { name: 'Black Friday result' }),
    ).toBeTruthy();
    expect(screen.getByText(/Scenario version: 1/)).toBeTruthy();
    expect(screen.getByText(/Seed: black-friday-v1/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Share result' })).toBeTruthy();
  });

  it('shows selectable summary text when native share and clipboard are unavailable', async () => {
    vi.stubGlobal('navigator', {});
    const { driver } = setup();
    fireEvent.click(
      screen.getByRole('button', { name: 'Survive Black Friday' }),
    );
    act(() => {
      driver.frame(0);
      driver.frame(90_000);
    });
    fireEvent.click(
      await screen.findByRole('button', { name: 'Share result' }),
    );

    const summary = await screen.findByRole('textbox', {
      name: 'Selectable share summary',
    });
    expect(summary).toHaveProperty('readOnly', true);
    expect((summary as HTMLTextAreaElement).value).toContain('black-friday-v1');
  });
});
