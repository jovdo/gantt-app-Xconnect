import { useMemo, useState } from 'react';
import { DayMode, GeneralItem, NewProjectInput, Opdrachtgever, Projectleider, Task, TimeBlock } from './types';
import GanttChart from './components/GanttChart';
import NewProjectModal from './components/NewProjectModal';
import SettingsModal from './components/SettingsModal';
import GeneralPanel from './components/GeneralPanel';
import ToolsPanel from './components/ToolsPanel';

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [dayMode, setDayMode] = useState<DayMode>('whole');
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [generalItems, setGeneralItems] = useState<GeneralItem[]>([]);
  const [checkedPersons, setCheckedPersons] = useState<Set<string>>(new Set());
  const [opdrachtgevers, setOpdrachtgevers] = useState<Opdrachtgever[]>([
    { id: 'og-tilburg', name: 'Tilburg', color: 'hsl(30, 90%, 55%)' },
    { id: 'og-wezep', name: 'Wezep', color: 'hsl(220, 15%, 85%)' },
  ]);
  const [projectleiders, setProjectleiders] = useState<Projectleider[]>([
    { id: 'pl-piet', name: 'Piet van der Zanden', vestigingId: 'og-tilburg' },
    { id: 'pl-niels-leijen', name: 'Niels Leijen', vestigingId: 'og-tilburg' },
    { id: 'pl-niels-lanser', name: 'Niels Lanser', vestigingId: 'og-wezep' },
  ]);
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

  const addOpdrachtgever = (name: string): Opdrachtgever => {
    const hue = Math.round((opdrachtgevers.length * 137.5) % 360);
    const og: Opdrachtgever = { id: `og${Date.now()}`, name, color: `hsl(${hue}, 70%, 55%)` };
    setOpdrachtgevers((prev) => [...prev, og]);
    return og;
  };

  const addProjectleider = (name: string, vestigingId: string): Projectleider => {
    const pl: Projectleider = { id: `pl${Date.now()}`, name, vestigingId };
    setProjectleiders((prev) => [...prev, pl]);
    return pl;
  };

  const addProject = (input: NewProjectInput) => {
    const projectId = `p${Date.now()}`;
    const og = opdrachtgevers.find((o) => o.name === input.opdrachtgever);
    const project: Task = {
      id: projectId,
      name: input.name,
      type: 'project',
      opdrachtgever: input.opdrachtgever,
      opdrachtgeverColor: og?.color,
      projectleider: input.projectleider,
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

  const sortProjectsByOpdrachtgever = () => {
    setTasks((prev) => {
      const subtreeOf = (t: Task): Task[] => [
        t,
        ...prev.filter((x) => x.parentId === t.id).flatMap(subtreeOf),
      ];
      const projects = prev.filter((t) => t.type === 'project');
      const rest = prev.filter((t) => t.type !== 'project' && !t.parentId);
      const sorted = [...projects].sort(
        (a, b) =>
          (a.opdrachtgever ?? '￿').localeCompare(b.opdrachtgever ?? '￿') ||
          a.name.localeCompare(b.name)
      );
      return [...sorted.flatMap(subtreeOf), ...rest];
    });
  };

  const togglePerson = (id: string) => {
    setCheckedPersons((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const visibleTasks = useMemo(() => {
    if (checkedPersons.size === 0) return tasks;
    const byId = new Map(tasks.map((t) => [t.id, t]));
    const matchingIds = new Set(
      tasks
        .filter((t) => t.blocks.some((b) => b.sourceId && checkedPersons.has(b.sourceId)))
        .map((t) => t.id)
    );
    const keep = new Set<string>();
    for (const t of tasks) {
      if (t.type === 'project') keep.add(t.id);
    }
    for (const id of matchingIds) {
      let cur: Task | undefined = byId.get(id);
      while (cur) {
        keep.add(cur.id);
        cur = cur.parentId ? byId.get(cur.parentId) : undefined;
      }
    }
    return tasks.filter((t) => keep.has(t.id));
  }, [tasks, checkedPersons]);

  return (
    <div className="app">
      <header className="app-header">
        <h1>Xconnect tekenwerk- kastenbouwplanning</h1>
        <div className="app-header-actions">
          <button
            className="btn btn--icon"
            onClick={() => setSettingsOpen(true)}
            title="Instellingen"
            aria-label="Instellingen"
          >
            <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" aria-hidden="true">
              <path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z" />
            </svg>
          </button>
          <button className="btn" onClick={() => setModalOpen(true)}>
            + Project aanmaken
          </button>
        </div>
      </header>
      <GanttChart
        tasks={visibleTasks}
        dayMode={dayMode}
        collapsed={collapsed}
        onToggleCollapsed={toggleCollapsed}
        onUpdateTask={updateTask}
        onRemoveTask={removeTask}
        onBarContextMenu={(x, y, taskId, blockId) => setCtxMenu({ x, y, taskId, blockId })}
        onAddBlock={addBlock}
        onUpdateBlock={updateBlock}
        onMoveBlockToRow={moveBlockToRow}
      />
      <div className="app-bottom">
        <ToolsPanel
          persons={generalItems}
          checked={checkedPersons}
          onToggle={togglePerson}
          onSortProjects={sortProjectsByOpdrachtgever}
        />
        <GeneralPanel items={generalItems} iconItems={iconItems} onAdd={addGeneralItem} />
      </div>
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
      {settingsOpen && (
        <SettingsModal
          onClose={() => setSettingsOpen(false)}
          dayMode={dayMode}
          onDayModeChange={setDayMode}
        />
      )}
      {modalOpen && (
        <NewProjectModal
          onClose={() => setModalOpen(false)}
          onSubmit={(input) => {
            addProject(input);
            setModalOpen(false);
          }}
          opdrachtgevers={opdrachtgevers}
          onAddOpdrachtgever={addOpdrachtgever}
          projectleiders={projectleiders}
          onAddProjectleider={addProjectleider}
        />
      )}
    </div>
  );
}
