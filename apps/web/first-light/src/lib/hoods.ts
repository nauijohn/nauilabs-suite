export type HoodId = 'amber' | 'smoke' | 'sea';
export const HOODS: Record<HoodId, { name: string; color: string }> = {
  amber: { name: 'Amber', color: '#ff9a3a' },
  smoke: { name: 'Smoke', color: '#8d8f94' },
  sea: { name: 'Sea', color: '#4fa3a5' },
};
