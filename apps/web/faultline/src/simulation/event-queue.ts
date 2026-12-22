export interface QueuedEvent<T> {
  timeMs: number;
  sequence: number;
  value: T;
}

export class EventQueue<T> {
  private readonly values: QueuedEvent<T>[] = [];
  private nextSequence = 0;

  get length(): number {
    return this.values.length;
  }

  push(timeMs: number, value: T): void {
    const event = { timeMs, sequence: this.nextSequence++, value };
    this.values.push(event);
    this.values.sort((left, right) => left.timeMs - right.timeMs || left.sequence - right.sequence);
  }

  peek(): QueuedEvent<T> | undefined {
    return this.values[0];
  }

  pop(): QueuedEvent<T> | undefined {
    return this.values.shift();
  }
}
