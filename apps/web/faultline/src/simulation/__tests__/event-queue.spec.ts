import { EventQueue } from '../event-queue';

type Event = { label: string };

describe('EventQueue', () => {
  it('orders equal timestamps by insertion sequence', () => {
    const queue = new EventQueue<Event>();
    queue.push(20, { label: 'later' });
    queue.push(10, { label: 'first' });
    queue.push(10, { label: 'second' });

    expect(queue.pop()).toEqual({ timeMs: 10, sequence: 1, value: { label: 'first' } });
    expect(queue.pop()).toEqual({ timeMs: 10, sequence: 2, value: { label: 'second' } });
    expect(queue.pop()).toEqual({ timeMs: 20, sequence: 0, value: { label: 'later' } });
    expect(queue.length).toBe(0);
  });
});
