export interface Task {
  id: string;
  name: string;
  /** ISO date string, yyyy-mm-dd */
  start: string;
  durationDays: number;
}
