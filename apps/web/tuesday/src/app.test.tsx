import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { App } from './app';

afterEach(cleanup);

const add = (item: string) =>
  fireEvent.click(screen.getByRole('button', { name: `Add ${item}` }));
const cargo = () => screen.getByRole('group', { name: 'Packed items' });
const packed = (item: string) =>
  within(cargo()).getByRole('button', { name: item });
const total = () => screen.getByLabelText('Move total').textContent;

it('opens with the 12-piece Studio and a $472 total', () => {
  render(<App />);
  expect(within(cargo()).getAllByRole('button')).toHaveLength(12);
  expect(total()).toBe('$472');
});

it('upgrades when adding a fifth sofa and shrinks when removing it', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
  for (let i = 0; i < 4; i++) add('Sofa');
  const before = total();
  add('Sofa');
  expect(screen.getByRole('status').textContent).toContain(
    "You're now in the medium truck.",
  );
  expect(total()).not.toBe(before);
  fireEvent.keyDown(packed('Sofa 5'), { key: 'Delete' });
  expect(screen.getByRole('status').textContent).toContain(
    'That fits in the small truck now.',
  );
  expect(total()).toBe(before);
});

it('refuses a box when all 84 spots are occupied', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
  const addBox = screen.getByRole('button', { name: 'Add Box' });
  for (let i = 0; i < 84; i++) fireEvent.click(addBox);
  const before = total();
  fireEvent.click(addBox);
  expect(within(cargo()).getAllByRole('button')).toHaveLength(84);
  expect(screen.getByRole('status').textContent).toContain(
    'The large truck is full. Take something out to add this.',
  );
  expect(total()).toBe(before);
});

it('moves a focused item and restores focus after deleting it', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
  add('Box');
  add('Box');
  const first = packed('Box 1');
  act(() => first.focus());
  const start = first.getAttribute('transform');
  fireEvent.keyDown(first, { key: 'ArrowRight' });
  expect(first.getAttribute('transform')).not.toBe(start);
  fireEvent.keyDown(first, { key: 'ArrowLeft' });
  expect(first.getAttribute('transform')).toBe(start);
  fireEvent.keyDown(first, { key: 'Delete' });
  const remaining = packed('Box');
  expect(document.activeElement).toBe(remaining);
  fireEvent.keyDown(remaining, { key: 'Delete' });
  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Add Box' }),
  );
});

it('moves and removes the selected item with buttons', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
  add('Sofa');
  const sofa = packed('Sofa');
  fireEvent.click(sofa);
  const start = sofa.getAttribute('transform');
  fireEvent.click(screen.getByRole('button', { name: 'Move right' }));
  expect(sofa.getAttribute('transform')).not.toBe(start);
  fireEvent.click(screen.getByRole('button', { name: 'Move left' }));
  expect(sofa.getAttribute('transform')).toBe(start);
  fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
  expect(within(cargo()).queryByRole('button')).toBeNull();
});

function pointer(target: Element, type: string, x: number, y: number) {
  const event = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y });
  Object.defineProperties(event, {
    pointerId: { value: 1 },
    pointerType: { value: 'mouse' },
    isPrimary: { value: true },
  });
  fireEvent(target, event);
}

it.each(['pointercancel', 'Escape'])('cancels a drag with %s', (reason) => {
  render(<App />);
  const sofa = packed('Sofa');
  const start = sofa.getAttribute('transform');
  pointer(sofa, 'pointerdown', 50, 50);
  pointer(sofa, 'pointermove', 60, 45);
  expect(screen.getByTestId('drag-preview')).toBeTruthy();
  if (reason === 'Escape') fireEvent.keyDown(window, { key: 'Escape' });
  else pointer(sofa, 'pointercancel', 60, 45);
  pointer(sofa, 'pointerup', 60, 45);
  expect(screen.queryByTestId('drag-preview')).toBeNull();
  expect(sofa.getAttribute('transform')).toBe(start);
  expect(total()).toBe('$472');
});

it('clears the quote and invites the visitor to pack', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
  expect(within(cargo()).queryByRole('button')).toBeNull();
  expect(screen.queryByLabelText('Move total')).toBeNull();
  expect(screen.getByText('Add something to see your price.')).toBeTruthy();
});

it('can undo replacing a hand-packed load with a preset', () => {
  render(<App />);
  add('Box');
  const before = total();
  fireEvent.click(screen.getByRole('button', { name: '3 bed' }));
  expect(total()).toBe('$1,120');
  fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
  expect(total()).toBe(before);
  expect(within(cargo()).getAllByRole('button')).toHaveLength(13);
});
