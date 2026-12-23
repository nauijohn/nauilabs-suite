import type { PourState } from '#lib/pour';
import { StillStage } from './still-stage';

export function StageSlot({ state }: { state: PourState }) {
  return <StillStage state={state} />;
}
