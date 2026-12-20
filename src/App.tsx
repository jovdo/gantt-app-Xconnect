import { useState } from 'react';
import { GeneralItem, NewProjectInput, Task } from './types';
import { addDays, todayISO } from './dateUtils';
import GanttChart from './components/GanttChart';
import NewProjectModal from './components/NewProjectModal';
import GeneralPanel from './components/GeneralPanel';

function seedTasks(): Task[] {
  const today = todayISO();
  return [
    { id: 't1', name: 'Ontwerp', start: today, durationDays: 5 },
    { id: 't2', name: 'Ontwicklung', start: addDays(today, 5), durationDays: 10 },
    { id: 't3', name: 'Testen', start: addDays(today, 15), durationDays: 4 },
    { id: 't4', name: 'Oplevering', start: addDays(today, 19), durationDays: 2 },
  ];
}

export default function App() {
  const [tasks, setTasks] = useState<Task[]>(seedTasks);
  const [modalOpen, setModalOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [generalItems, setGeneralItems] = useState<GeneralItem[]>([]);

  const addGeneralItem = (name: string) => {
    const hue = Math.round((generalItems.length * 137.5) % 360);
    setGeneralItems((prev) => [
      ...prev,
      { id: `g${Date.now()}`, name, color: `hsl(${hue}, 70%, 55%)` },
    ]);
  };

  const toggleCollapsed = (id: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const addProject = (input: NewProjectInput) => {
    const today = todayISO();
    const projectId = `p${Date.now()}`;
    const project: Task = {
      id: projectId,
      name: input.name,
      start: today,
      durationDays: 7,
      type: 'project',
    };
    const subs: Task[] = [];
    const tekenwerkCount = Math.min(100, input.tekenwerk ?? 0);
    if (tekenwerkCount > 0) {
      const groupId = `${projectId}-tw`;
      subs.push({
        id: groupId,
        name: 'Tekenwerk',
        start: today,
        durationDays: 3,
        type: 'sub',
        parentId: projectId,
        level: 1,
      });
      for (let i = 0; i < tekenwerkCount; i++) {
        const rkId = `${groupId}-rk-${i}`;
        subs.push({
          id: rkId,
          name: `RK${i + 1}`,
          start: today,
          durationDays: 3,
          type: 'sub',
          parentId: groupId,
          level: 2,
        });
        ['Ontwerp', 'Productie', 'Revisie'].forEach((childName, j) => {
          subs.push({
            id: `${rkId}-c-${j}`,
            name: childName,
            start: today,
            durationDays: 1,
            type: 'sub',
            parentId: rkId,
            level: 3,
          });
        });
      }
    }
    const kastenbouwCount = Math.min(100, input.kastenbouw ?? 0);
    if (kastenbouwCount > 0) {
      const groupId = `${projectId}-kb`;
      subs.push({
        id: groupId,
        name: 'Kastenbouw',
        start: addDays(today, 3),
        durationDays: 4,
        type: 'sub',
        parentId: projectId,
        level: 1,
      });
      for (let i = 0; i < kastenbouwCount; i++) {
        const rkId = `${groupId}-rk-${i}`;
        subs.push({
          id: rkId,
          name: `RK${i + 1}`,
          start: addDays(today, 3),
          durationDays: 4,
          type: 'sub',
          parentId: groupId,
          level: 2,
        });
        ['Bestellen', 'Productie', 'Levering'].forEach((childName, j) => {
          subs.push({
            id: `${rkId}-c-${j}`,
            name: childName,
            start: addDays(today, 3),
            durationDays: 2,
            type: 'sub',
            parentId: rkId,
            level: 3,
          });
        });
      }
    }
    setTasks((prev) => [...prev, project, ...subs]);
    setCollapsed((prev) => {
      const next = new Set(prev);
      next.add(projectId);
      for (const s of subs) next.add(s.id);
      return next;
    });
  };

  const updateTask = (id: string, patch: Partial<Omit<Task, 'id'>>) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const removeTask = (id: string) => {
    setTasks((prev) => {
      const toRemove = new Set<string>([id]);
      let changed = true;
      while (changed) {
        changed = false;
        for (const t of prev) {
          if (t.parentId && toRemove.has(t.parentId) && !toRemove.has(t.id)) {
            toRemove.add(t.id);
            changed = true;
          }
        }
      }
      return prev.filter((t) => !toRemove.has(t.id));
    });
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>Gantt Planner</h1>
        <button className="btn" onClick={() => setModalOpen(true)}>
          + Project aanmaken
        </button>
      </header>
      <GanttChart
        tasks={tasks}
        collapsed={collapsed}
        onToggleCollapsed={toggleCollapsed}
        onUpdateTask={updateTask}
        onRemoveTask={removeTask}
      />
      <GeneralPanel items={generalItems} onAdd={addGeneralItem} />
      {modalOpen && (
        <NewProjectModal
          onClose={() => setModalOpen(false)}
          onSubmit={(input) => {
            addProject(input);
            setModalOpen(false);
          }}
        />
      )}
    </div>
  );
}
