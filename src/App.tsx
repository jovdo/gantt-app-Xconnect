import { useState } from 'react';
import { GeneralItem, NewProjectInput, Task, TimeBlock } from './types';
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
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; taskId: string; blockId: string } | null>(null);

  const removeBlock = (taskId: string, blockId: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, blocks: t.blocks.filter((b) => b.id !== blockId) } : t))
    );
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
    const projectId = `p${Date.now()}`;
    const project: Task = {
      id: projectId,
      name: input.name,
      type: 'project',
      blocks: [],
    };
    const subs: Task[] = [];
    const tekenwerkCount = Math.min(100, input.tekenwerk ?? 0);
    if (tekenwerkCount > 0) {
      const groupId = `${projectId}-tw`;
      subs.push({
        id: groupId,
        name: 'Tekenwerk',
        type: 'sub',
        parentId: projectId,
        level: 1,
        blocks: [],
      });
      for (let i = 0; i < tekenwerkCount; i++) {
        const rkId = `${groupId}-rk-${i}`;
        subs.push({
          id: rkId,
          name: `RK${i + 1}`,
          type: 'sub',
          parentId: groupId,
          level: 2,
          blocks: [],
        });
        ['Ontwerp', 'Productie', 'Revisie'].forEach((childName) => {
          subs.push({
            id: `${rkId}-c-${childName}`,
            name: childName,
            type: 'sub',
            parentId: rkId,
            level: 3,
            blocks: [],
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
        type: 'sub',
        parentId: projectId,
        level: 1,
        blocks: [],
      });
      for (let i = 0; i < kastenbouwCount; i++) {
        const rkId = `${groupId}-rk-${i}`;
        subs.push({
          id: rkId,
          name: `RK${i + 1}`,
          type: 'sub',
          parentId: groupId,
          level: 2,
          blocks: [],
        });
        ['Bestellen', 'Productie', 'Testen', 'Levering'].forEach((childName) => {
          subs.push({
            id: `${rkId}-c-${childName}`,
            name: childName,
            type: 'sub',
            parentId: rkId,
            level: 3,
            blocks: [],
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

  const addBlock = (taskId: string, block: Omit<TimeBlock, 'id'>) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId ? { ...t, blocks: [...t.blocks, { ...block, id: `b${Date.now()}-${Math.random().toString(36).slice(2, 7)}` }] } : t
      )
    );
  };

  const updateBlock = (taskId: string, blockId: string, patch: Partial<Omit<TimeBlock, 'id'>>) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? { ...t, blocks: t.blocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b)) }
          : t
      )
    );
  };

  const moveBlockToRow = (taskId: string, blockId: string, targetRowId: string) => {
    setTasks((prev) => {
      const srcTask = prev.find((t) => t.id === taskId);
      const dstTask = prev.find((t) => t.id === targetRowId);
      if (!srcTask || !dstTask || dstTask.type === 'project') return prev;
      const block = srcTask.blocks.find((b) => b.id === blockId);
      if (!block) return prev;
      let p: Task | undefined = dstTask;
      while (p?.parentId) {
        if (p.parentId === taskId) return prev;
        p = prev.find((t) => t.id === p!.parentId);
      }
      return prev.map((t) => {
        if (t.id === taskId) return { ...t, blocks: t.blocks.filter((b) => b.id !== blockId) };
        if (t.id === targetRowId) return { ...t, blocks: [...t.blocks, block] };
        return t;
      });
    });
  };

  const updateTask = (id: string, patch: Partial<Omit<Task, 'id' | 'blocks'>>) => {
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
        onBarContextMenu={(x, y, taskId, blockId) => setCtxMenu({ x, y, taskId, blockId })}
        onAddBlock={addBlock}
        onUpdateBlock={updateBlock}
        onMoveBlockToRow={moveBlockToRow}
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
                removeBlock(ctxMenu.taskId, ctxMenu.blockId);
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
