import { useRef } from 'react';
import { GeneralItem, Task } from '../types';
import { addDays, diffDays, formatShort } from '../dateUtils';

interface Props {
  task: Task;
  rangeStart: string;
  dayWidth: number;
  hasChildren: boolean;
  isCollapsed: boolean;
  onToggleCollapsed: () => void;
  onBarContextMenu: (x: number, y: number, taskId: string) => void;
  nameColWidth: number;
  onNameColResize: (width: number) => void;
  onNameColReset: () => void;
  getRowAtClientY: (clientY: number) => Task | null;
  onMoveBarToRow: (taskId: string, targetRowId: string) => void;
  onUpdate: (patch: Partial<Omit<Task, 'id'>>) => void;
  onRemove: () => void;
}

type DragMode = 'move' | 'resize';

export default function TaskRow({ task, rangeStart, dayWidth, hasChildren, isCollapsed, onToggleCollapsed, onBarContextMenu, nameColWidth, onNameColResize, onNameColReset, getRowAtClientY, onMoveBarToRow, onUpdate, onRemove }: Props) {
  const dragState = useRef<{ mode: DragMode; startX: number; origStart: string; origDuration: number } | null>(null);
  const resizeState = useRef<{ startX: number; startWidth: number } | null>(null);

  const onResizeDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    resizeState.current = { startX: e.clientX, startWidth: nameColWidth };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onResizeMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!resizeState.current) return;
    const w = resizeState.current.startWidth + (e.clientX - resizeState.current.startX);
    onNameColResize(Math.min(800, Math.max(120, Math.round(w))));
  };
  const onResizeUp = (e: React.PointerEvent<HTMLDivElement>) => {
    resizeState.current = null;
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const offsetDays = diffDays(rangeStart, task.start);
  const left = offsetDays * dayWidth;
  const width = task.durationDays * dayWidth;

  const onPointerDown = (mode: DragMode) => (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragState.current = { mode, startX: e.clientX, origStart: task.start, origDuration: task.durationDays };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragState.current;
    if (!state) return;
    const deltaDays = Math.round((e.clientX - state.startX) / dayWidth);
    if (state.mode === 'move') {
      onUpdate({ start: addDays(state.origStart, deltaDays) });
    } else {
      onUpdate({ durationDays: Math.max(1, state.origDuration + deltaDays) });
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragState.current;
    if (state?.mode === 'move' && task.color != null) {
      const target = getRowAtClientY(e.clientY);
      if (target && target.id !== task.id && target.type !== 'project') {
        onMoveBarToRow(task.id, target.id);
      }
    }
    dragState.current = null;
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const level = task.level ?? (task.type === 'sub' ? 1 : 0);
  const rowClass =
    task.type === 'project' ? 'gantt-row gantt-row--project'
    : level >= 3 ? 'gantt-row gantt-row--deep3'
    : level === 2 ? 'gantt-row gantt-row--deep'
    : task.type === 'sub' ? 'gantt-row gantt-row--sub'
    : 'gantt-row';
  const barClass =
    task.type === 'project' ? 'gantt-bar gantt-bar--project'
    : level >= 3 ? 'gantt-bar gantt-bar--deep3'
    : level === 2 ? 'gantt-bar gantt-bar--deep'
    : task.type === 'sub' ? 'gantt-bar gantt-bar--sub'
    : 'gantt-bar';

  const showBar = task.type !== 'project' && (task.type === 'task' || task.color != null);

  const onLaneDragOver = (e: React.DragEvent) => {
    if (task.type !== 'project' && e.dataTransfer.types.includes('application/x-general-item')) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    }
  };

  const onLaneDrop = (e: React.DragEvent<HTMLDivElement>) => {
    const raw = e.dataTransfer.getData('application/x-general-item');
    if (!raw || task.type === 'project') return;
    e.preventDefault();
    e.stopPropagation();
    const item = JSON.parse(raw) as GeneralItem;
    const dayIdx = Math.max(0, Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left) / dayWidth));
    onUpdate({ start: addDays(rangeStart, dayIdx), durationDays: 1, color: item.color, icon: item.icon });
  };

  return (
    <div className={rowClass}>
      <div className="gantt-task-name">
        {hasChildren && (
          <button
            className="gantt-toggle"
            onClick={onToggleCollapsed}
            aria-label={isCollapsed ? 'Uitklappen' : 'Inklappen'}
            title={isCollapsed ? 'Uitklappen' : 'Inklappen'}
          >
            {isCollapsed ? '▸' : '▾'}
          </button>
        )}
        <input
          value={task.name}
          onChange={(e) => onUpdate({ name: e.target.value })}
          aria-label="Naam"
        />
        {task.quantity != null && <span className="gantt-qty">×{task.quantity}</span>}
        <span className="gantt-task-dates">
          {formatShort(task.start)} – {formatShort(addDays(task.start, task.durationDays - 1))}
        </span>
        <button className="btn btn--small" onClick={onRemove} title="Verwijderen">
          ✕
        </button>
        <div
          className="gantt-resize-handle"
          onPointerDown={onResizeDown}
          onPointerMove={onResizeMove}
          onPointerUp={onResizeUp}
          onDoubleClick={onNameColReset}
          title="Sleep om de kolombreedte aan te passen — dubbelklik voor automatisch"
        />
      </div>
      <div className="gantt-lane" onDragOver={onLaneDragOver} onDrop={onLaneDrop}>
        {showBar && (
        <div
          className={barClass}
          style={{ left, width, background: task.color }}
          onPointerDown={onPointerDown('move')}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onBarContextMenu(e.clientX, e.clientY, task.id);
          }}
          title={`${task.name} — versleep om te verplaatsen, rechtermuisklik voor opties`}
        >
          <span className="gantt-bar-label">{task.icon ? `${task.icon} ` : ''}{task.name}</span>
          <div
            className="gantt-bar-resize"
            onPointerDown={onPointerDown('resize')}
            title="Sleep om de duur aan te passen"
          />
        </div>
        )}
      </div>
    </div>
  );
}
