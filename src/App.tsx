import { useState } from 'react';
import { Task } from './types';
import { addDays, todayISO } from './dateUtils';
import GanttChart from './components/GanttChart';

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

  const addTask = () => {
    const today = todayISO();
    const id = `t${Date.now()}`;
    setTasks((prev) => [
      ...prev,
      { id, name: 'Nieuwe taak', start: today, durationDays: 3 },
    ]);
  };

  const updateTask = (id: string, patch: Partial<Omit<Task, 'id'>>) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const removeTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>Gantt Planner</h1>
        <button className="btn" onClick={addTask}>
          + Taak toevoegen
        </button>
      </header>
      <GanttChart tasks={tasks} onUpdateTask={updateTask} onRemoveTask={removeTask} />
    </div>
  );
}
