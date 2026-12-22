import type { RequestSnapshot, RequestStatus } from '../simulation/types';
import type { LaneId } from './topology';

export interface RequestGlyph {
  key: string;
  edgeId: LaneId;
  status: RequestStatus;
  count: number;
  floodCount: number;
  progress: number;
}

function groupRequests(
  requests: readonly RequestSnapshot[],
  detail: 'bucket' | 'status' | 'edge' | 'all',
): RequestGlyph[] {
  const groups = new Map<string, RequestGlyph>();
  for (const request of requests) {
    const edgeId = request.edgeId ?? 'entry';
    const progress = Math.min(1, Math.max(0, request.progress));
    const bucket = Math.min(9, Math.floor(progress * 10));
    const key =
      detail === 'bucket'
        ? `${edgeId}:${request.status}:${bucket}`
        : detail === 'status'
          ? `${edgeId}:${request.status}`
          : detail === 'edge'
            ? edgeId
            : 'all';
    const group = groups.get(key);
    const floodCount = request.kind === 'flood' ? 1 : 0;
    if (group) {
      group.count += 1;
      group.floodCount += floodCount;
      group.progress += progress;
    } else {
      groups.set(key, {
        key,
        edgeId,
        status: request.status,
        count: 1,
        floodCount,
        progress,
      });
    }
  }
  return Array.from(groups.values(), (group) => ({
    ...group,
    progress: group.progress / group.count,
  }));
}

export function aggregateRequests(
  requests: readonly RequestSnapshot[],
  budget = 96,
): RequestGlyph[] {
  if (!Number.isInteger(budget) || budget < 1)
    throw new Error('Glyph budget must be a positive integer.');
  const ordered = [...requests].sort((first, second) => first.id - second.id);
  let glyphs = groupRequests(ordered, 'bucket');
  if (glyphs.length > budget) glyphs = groupRequests(ordered, 'status');
  if (glyphs.length > budget) glyphs = groupRequests(ordered, 'edge');
  if (glyphs.length > budget) glyphs = groupRequests(ordered, 'all');
  return glyphs;
}
