export type DhikrId = string;

export interface Dhikr {
  id: DhikrId;
  text: string;
  custom: boolean;
}

/** round starts at 1 */
export interface CounterState {
  count: number;
  round: number;
  target: number | null;
}

export type TickEvent = 'tick' | 'milestone33' | 'roundComplete';
