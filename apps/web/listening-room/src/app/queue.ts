export function addToQueue(queue: string[], trackIds: string[]) {
  return [...queue, ...trackIds.filter((id) => !queue.includes(id))];
}

export function removeQueueItem(queue: string[], index: number) {
  return queue.filter((_, itemIndex) => itemIndex !== index);
}

export function moveQueueItem(queue: string[], from: number, to: number) {
  if (from < 0 || from >= queue.length || to < 0 || to >= queue.length) return queue;
  const next = [...queue];
  const [track] = next.splice(from, 1);
  next.splice(to, 0, track);
  return next;
}
