import { useState } from 'react';
import { NewProjectInput, Task } from './types';
import { addDays, todayISO } from './dateUtils';
import GanttChart from './components/GanttChart';
import NewProjectModal from './components/NewProjectModal';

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

  const addProject = (input: NewProjectInput) => {
    const today = todayISO();
    const projectId = `p${Date.now()}`;
    const project: Task = {
      id: projectId,
      name: input.name,
      start: today,
      durationDays: 7,
      type: 'project',
      quantity: input.cabinets,
    };
    const subs: Task[] = [];
    const tekenwerkCount = Math.min(100, input.tekenwerk ?? 0);
    for (let i = 0; i < tekenwerkCount; i++) {
      subs.push({
        id: `${projectId}-tw-${i}`,
        name: `Tekenwerk ${i + 1}`,
        start: today,
        durationDays: 3,
        type: 'sub',
        parentId: projectId,
      });
    }
    const kastenbouwCount = Math.min(100, input.kastenbouw ?? 0);
    for (let i = 0; i < kastenbouwCount; i++) {
      subs.push({
        id: `${projectId}-kb-${i}`,
        name: `Kastenbouw ${i + 1}`,
        start: addDays(today, 3),
        durationDays: 4,
        type: 'sub',
        parentId: projectId,
      });
    }
    setTasks((prev) => [...prev, project, ...subs]);
  };

  const updateTask = (id: string, patch: Partial<Omit<Task, 'id'>>) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const removeTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id && t.parentId !== id));
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>Gantt Planner</h1>
        <button className="btn" onClick={() => setModalOpen(true)}>
          + Project aanmaken
        </button>
      </header>
      <GanttChart tasks={tasks} onUpdateTask={updateTask} onRemoveTask={removeTask} />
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
