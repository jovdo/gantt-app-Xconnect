export interface Task {
  id: string;
  name: string;
  /** ISO date string, yyyy-mm-dd */
  start: string;
  durationDays: number;
  type?: 'task' | 'project' | 'sub';
  parentId?: string;
  /** 0 = losstaand/project, 1 = subregel, 2 = sub-subregel */
  level?: number;
  quantity?: number;
  /** eigen kleur (bijv. vanuit 'Algemene dingen') */
  color?: string;
  /** icoon (bijv. 🧪 of 🚚) dat op het balkje wordt getoond */
  icon?: string;
}

export interface GeneralItem {
  id: string;
  name: string;
  color: string;
  icon?: string;
}

export interface NewProjectInput {
  name: string;
  /** aantal tekenwerk-subregels, alleen als het vinkje aan staat */
  tekenwerk?: number;
  /** aantal kastenbouw-subregels, alleen als het vinkje aan staat */
  kastenbouw?: number;
}
