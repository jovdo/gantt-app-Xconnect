import { useState } from 'react';
import { GeneralItem, NewProjectInput, Task } from './types';
import { addDays, todayISO } from './dateUtils';
import GanttChart from './components/GanttChart';
import NewProjectModal from './components/NewProjectModal';
import GeneralPanel from './components/GeneralPanel';

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [generalItems, setGeneralItems] = useState<GeneralItem[]>([]);
  const [iconItems] = useState<GeneralItem[]>([
    { id: 'icon-testen-rk', name: 'Testen RK', icon: '🧭', color: 'hsl(150, 70%, 45%)' },
    { id: 'icon-leveren-rk', name: 'Leveren RK', icon: '🚚', color: 'hsl(215, 80%, 55%)' },
  ]);
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; taskId: string } | null>(null);

  const deleteTimeBlock = (id: string) => {
    setTasks((prev) => {
      const task = prev.find((t) => t.id === id);
      if (!task) return prev;
      if (task.type === 'task') return prev.filter((t) => t.id !== id && t.parentId !== id);
      return prev.map((t) => (t.id === id ? { ...t, color: undefined } : t));
    });
  };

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
        ['Bestellen', 'Productie', 'Testen', 'Levering'].forEach((childName, j) => {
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

  const moveBarToRow = (taskId: string, targetRowId: string) => {
    setTasks((prev) => {
      const src = prev.find((t) => t.id === taskId);
      const dst = prev.find((t) => t.id === targetRowId);
      if (!src || !dst || dst.type === 'project' || src.color == null) return prev;
      if (dst.color != null) return prev;
      let p: Task | undefined = dst;
      while (p?.parentId) {
        if (p.parentId === taskId) return prev;
        p = prev.find((t) => t.id === p!.parentId);
      }
      return prev.map((t) => {
        if (t.id === taskId) return { ...t, color: undefined, icon: undefined };
        if (t.id === targetRowId) {
          return { ...t, start: src.start, durationDays: src.durationDays, color: src.color, icon: src.icon };
        }
        return t;
      });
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
        onBarContextMenu={(x, y, taskId) => setCtxMenu({ x, y, taskId })}
        onMoveBarToRow={moveBarToRow}
      />
      <GeneralPanel items={generalItems} iconItems={iconItems} onAdd={addGeneralItem} />
      {ctxMenu && (
        <div
          className="ctx-overlay"
          onClick={() => setCtxMenu(null)}
          onContextMenu={(e) => {
            e.preventDefault();
            setCtxMenu(null);
          }}
        >
          <div className="ctx-menu" style={{ left: ctxMenu.x, top: ctxMenu.y }}>
            <button
              className="ctx-item"
              onClick={() => {
                deleteTimeBlock(ctxMenu.taskId);
                setCtxMenu(null);
              }}
            >
              Verwijder tijdblok
            </button>
          </div>
        </div>
      )}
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
