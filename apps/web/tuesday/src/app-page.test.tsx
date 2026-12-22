import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { App } from './app';
import { localTomorrow } from '#lib/local-date';

afterEach(cleanup);

function booking() {
  return within(screen.getByRole('region', { name: 'Book your move' }));
}

function fields() {
  return {
    name: booking().getByLabelText('Full name'),
    email: booking().getByLabelText('Email'),
    date: booking().getByLabelText('Moving date'),
  };
}

it('updates the moving-day schedule with the quote', () => {
  render(<App />);
  const day = within(screen.getByRole('region', { name: 'Moving day' }));
  expect(
    day
      .getAllByRole('listitem')
      .map((step) => step.querySelector('time')?.textContent),
  ).toEqual(['8:00 am', '8:30 am', '10:00 am', '10:20 am', '12:00 pm']);
  fireEvent.click(screen.getByRole('button', { name: '3 bed' }));
  expect(day.getByText('1:00 pm')).toBeTruthy();
  expect(day.queryByText('12:00 pm')).toBeNull();
});

it('explains why an empty load cannot be booked', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
  expect(booking().getByText('Add something to the truck first')).toBeTruthy();
  expect(
    (
      booking().getByRole('button', {
        name: 'Confirm demo booking',
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true);
});

it('requires a name, valid email and a date from tomorrow with linked errors', () => {
  render(<App />);
  const { name, email, date } = fields();
  fireEvent.change(email, { target: { value: 'incomplete' } });
  fireEvent.change(date, { target: { value: '2020-02-02' } });
  fireEvent.click(
    booking().getByRole('button', { name: 'Confirm demo booking' }),
  );
  expect(document.activeElement).toBe(date);
  for (const field of [name, email, date]) {
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(
      document.getElementById(field.getAttribute('aria-describedby')!)
        ?.textContent,
    ).toBeTruthy();
  }
});

it('gets tomorrow from the local calendar near midnight and year boundaries', () => {
  expect(localTomorrow(new Date(2026, 11, 22, 23, 30))).toBe('2026-12-23');
  expect(localTomorrow(new Date(2026, 11, 31, 23, 30))).toBe('2027-01-01');
});

it('shows a local confirmation with the date, truck and total', () => {
  const fetch = vi.spyOn(globalThis, 'fetch');
  try {
    render(<App />);
    const { name, email, date } = fields();
    const tomorrow = localTomorrow(new Date());
    fireEvent.change(name, { target: { value: 'Jamie Lane' } });
    fireEvent.change(email, { target: { value: 'jamie@example.com' } });
    fireEvent.change(date, { target: { value: tomorrow } });
    fireEvent.click(
      booking().getByRole('button', { name: 'Confirm demo booking' }),
    );
    expect(booking().getByText(/^TUE-[A-Z0-9]{6}$/)).toBeTruthy();
    expect(
      booking().getByText('This is a demo. Nothing was sent or charged.'),
    ).toBeTruthy();
    expect(
      screen
        .getByRole('region', { name: 'Book your move' })
        .querySelector(`time[datetime="${tomorrow}"]`),
    ).toBeTruthy();
    expect(booking().getByText('Small truck')).toBeTruthy();
    expect(booking().getByText('$472')).toBeTruthy();
    expect(fetch).not.toHaveBeenCalled();
  } finally {
    fetch.mockRestore();
  }
});
