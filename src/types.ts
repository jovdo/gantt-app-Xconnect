export type DayMode = 'whole' | 'half';

export interface TimeBlock {
  id: string;
  /** ISO date string, yyyy-mm-dd */
  start: string;
  /** true = blok start in de tweede helft van de dag (alleen bij halve-dagenmodus) */
  startHalf?: boolean;
  durationDays: number;
  /** eigen kleur (bijv. vanuit 'Algemene dingen') */
  color?: string;
  /** icoon (bijv. 🧪 of 🚚) dat op het blokje wordt getoond */
  icon?: string;
  /** label (bijv. naam van een persoon) */
  label?: string;
  /** id van het GeneralItem (persoon/icoon) waaruit dit blok is ontstaan */
  sourceId?: string;
}

export interface Task {
  id: string;
  name: string;
  type?: 'task' | 'project' | 'sub';
  parentId?: string;
  /** 0 = losstaand/project, 1 = subregel, 2 = sub-subregel */
  level?: number;
  quantity?: number;
  /** naam van de opdrachtgever van het project */
  opdrachtgever?: string;
  /** achtergrondkleur van de projectnaam (kleur van de opdrachtgever) */
  opdrachtgeverColor?: string;
  /** naam van de projectleider van het project */
  projectleider?: string;
  /** alle planblokjes in deze regel */
  blocks: TimeBlock[];
}

export interface GeneralItem {
  id: string;
  name: string;
  color: string;
  icon?: string;
}

export interface Opdrachtgever {
  id: string;
  name: string;
  color: string;
}

export interface Projectleider {
  id: string;
  name: string;
  /** id van de opdrachtgever/vestiging waartoe deze projectleider behoort */
  vestigingId: string;
}

export interface NewProjectInput {
  name: string;
  /** naam van de gekozen opdrachtgever */
  opdrachtgever?: string;
  /** naam van de gekozen projectleider */
  projectleider?: string;
  /** aantal tekenwerk-subregels, alleen als het vinkje aan staat */
  tekenwerk?: number;
  /** aantal kastenbouw-subregels, alleen als het vinkje aan staat */
  kastenbouw?: number;
}
