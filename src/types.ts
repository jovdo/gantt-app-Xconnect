export interface Task {
  id: string;
  name: string;
  /** ISO date string, yyyy-mm-dd */
  start: string;
  durationDays: number;
  type?: 'task' | 'project' | 'sub';
  parentId?: string;
  quantity?: number;
}

export interface NewProjectInput {
  name: string;
  /** aantal regelkasten van het project */
  cabinets: number;
  /** aantal tekenwerk, alleen als het vinkje aan staat */
  tekenwerk?: number;
  /** aantal kastenbouw, alleen als het vinkje aan staat */
  kastenbouw?: number;
}
