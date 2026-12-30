import { useRef, useState } from 'react';
import { DayMode, GeneralItem, Task, TimeBlock } from '../types';
import { addDays, diffDays, formatShort } from '../dateUtils';

interface Props {
  task: Task;
  rangeStart: string;
  unitWidth: number;
  dayMode: DayMode;
  hasChildren: boolean;
  isCollapsed: boolean;
  onToggleCollapsed: () => void;
  onBarContextMenu: (x: number, y: number, taskId: string, blockId: string) => void;
  nameColWidth: number;
  onNameColResize: (width: number) => void;
  onNameColReset: () => void;
  getRowAtClientY: (clientY: number) => Task | null;
  getRowSnapY: (clientY: number) => number | null;
  onMoveBlockToRow: (taskId: string, blockId: string, targetRowId: string) => void;
  onAddBlock: (taskId: string, block: Omit<TimeBlock, 'id'>) => void;
  onUpdateBlock: (taskId: string, blockId: string, patch: Partial<Omit<TimeBlock, 'id'>>) => void;
  onUpdate: (patch: Partial<Omit<Task, 'id' | 'blocks'>>) => void;
  onRemove: () => void;
}

type DragMode = 'move' | 'resize' | 'resize-start';

interface DragState {
  mode: DragMode;
  blockId: string;
  startX: number;
  laneEl: HTMLElement;
  scrollEl: HTMLElement | null;
  scrollLeft0: number;
  lastClientX: number;
  lastClientY: number;
  origUnits: number;
  origDurationUnits: number;
}

export default function TaskRow({ task, rangeStart, unitWidth, dayMode, hasChildren, isCollapsed, onToggleCollapsed, onBarContextMenu, nameColWidth, onNameColResize, onNameColReset, getRowAtClientY, getRowSnapY, onMoveBlockToRow, onAddBlock, onUpdateBlock, onUpdate, onRemove }: Props) {
  const dragState = useRef<DragState | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number; blockId: string } | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const resizeState = useRef<{ startX: number; startWidth: number } | null>(null);
  const scrollTimer = useRef<number | null>(null);

  const stopAutoScroll = () => {
    if (scrollTimer.current !== null) {
      window.clearInterval(scrollTimer.current);
      scrollTimer.current = null;
    }
  };

  const moveDeltaUnits = (st: DragState, clientX: number) => {
    const scrollDelta = (st.scrollEl?.scrollLeft ?? 0) - st.scrollLeft0;
    return Math.round(((clientX - st.startX) + scrollDelta) / unitWidth);
  };

  const moveGhostPos = (st: DragState, clientX: number, clientY: number) => {
    const deltaUnits = moveDeltaUnits(st, clientX);
    const laneLeft = st.laneEl.getBoundingClientRect().left;
    const snapY = getRowSnapY(clientY);
    return { x: laneLeft + (st.origUnits + deltaUnits) * unitWidth + 10, y: snapY ?? clientY + 10, blockId: st.blockId };
  };

  const startAutoScroll = () => {
    stopAutoScroll();
    scrollTimer.current = window.setInterval(() => {
      const st = dragState.current;
      if (!st || st.mode !== 'move' || !st.scrollEl) return;
      const rect = st.scrollEl.getBoundingClientRect();
      const EDGE = 60;
      const STEP = 16;
      if (st.lastClientX <= rect.left + EDGE) st.scrollEl.scrollLeft -= STEP;
      else if (st.lastClientX >= rect.right - EDGE) st.scrollEl.scrollLeft += STEP;
      else return;
      setDragPos(moveGhostPos(st, st.lastClientX, st.lastClientY));
    }, 50);
  };

  const unitsPerDay = dayMode === 'half' ? 2 : 1;
  const blockToUnits = (b: TimeBlock) => diffDays(rangeStart, b.start) * unitsPerDay + (b.startHalf ? 1 : 0);
  const unitsToStart = (units: number): { start: string; startHalf?: boolean } => ({
    start: addDays(rangeStart, Math.floor(units / unitsPerDay)),
    startHalf: unitsPerDay === 2 ? units % 2 === 1 : undefined,
  });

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

  const onPointerDown = (mode: DragMode, block: TimeBlock) => (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const laneEl = e.currentTarget.parentElement as HTMLElement;
    const scrollEl = laneEl.closest('.gantt-scroll') as HTMLElement | null;
    dragState.current = {
      mode,
      blockId: block.id,
      startX: e.clientX,
      laneEl,
      scrollEl,
      scrollLeft0: scrollEl?.scrollLeft ?? 0,
      lastClientX: e.clientX,
      lastClientY: e.clientY,
      origUnits: blockToUnits(block),
      origDurationUnits: block.durationDays * unitsPerDay,
    };
    if (mode === 'move') {
      const st = dragState.current;
      setDragPos(moveGhostPos(st, e.clientX, e.clientY));
      startAutoScroll();
    }
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragState.current;
    if (!state) return;
    if (state.mode === 'move') {
      state.lastClientX = e.clientX;
      state.lastClientY = e.clientY;
      setDragPos(moveGhostPos(state, e.clientX, e.clientY));
      return;
    }
    const deltaUnits = Math.round((e.clientX - state.startX) / unitWidth);
    if (state.mode === 'resize') {
      const newDurationUnits = Math.max(1, state.origDurationUnits + deltaUnits);
      onUpdateBlock(task.id, state.blockId, { durationDays: newDurationUnits / unitsPerDay });
    } else {
      const newDurationUnits = Math.max(1, state.origDurationUnits - deltaUnits);
      const startShift = state.origDurationUnits - newDurationUnits;
      onUpdateBlock(task.id, state.blockId, {
        ...unitsToStart(state.origUnits + startShift),
        durationDays: newDurationUnits / unitsPerDay,
      });
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragState.current;
    stopAutoScroll();
    setDragPos(null);
    if (state?.mode === 'move') {
      const deltaUnits = moveDeltaUnits(state, e.clientX);
      if (deltaUnits !== 0) {
        onUpdateBlock(task.id, state.blockId, unitsToStart(state.origUnits + deltaUnits));
      }
      const target = getRowAtClientY(e.clientY);
      if (target && target.id !== task.id && target.type !== 'project') {
        onMoveBlockToRow(task.id, state.blockId, target.id);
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

  const totalHours = Math.round(task.blocks.reduce((sum, b) => sum + b.durationDays * 8, 0));

  const blockRange = task.blocks.length
    ? {
        first: task.blocks.reduce((a, b) => (b.start < a ? b.start : a), task.blocks[0].start),
        last: task.blocks.reduce((a, b) => {
          const end = addDays(b.start, b.durationDays - 1);
          return end > a ? end : a;
        }, addDays(task.blocks[0].start, task.blocks[0].durationDays - 1)),
      }
    : null;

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
    const unitIdx = Math.max(0, Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left) / unitWidth));
    onAddBlock(task.id, {
      ...unitsToStart(unitIdx),
      durationDays: 1,
      color: item.color,
      icon: item.icon,
      label: item.icon ? undefined : item.name,
      sourceId: item.id,
    });
  };

  return (
    <div className={rowClass}>
      <div
        className="gantt-task-name"
        style={task.opdrachtgeverColor ? { background: task.opdrachtgeverColor } : undefined}
      >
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
        {blockRange && (
          <span className="gantt-task-dates">
            {formatShort(blockRange.first)} – {formatShort(blockRange.last)}
          </span>
        )}
        <button
          className="btn btn--small"
          onClick={(e) => {
            e.stopPropagation();
            setConfirmRemove(true);
          }}
          title="Verwijderen"
        >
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
      <div
        className="gantt-pl-cell"
        style={task.opdrachtgeverColor ? { background: task.opdrachtgeverColor } : undefined}
        title={task.projectleider ? `Projectleider: ${task.projectleider}` : undefined}
      >
        {task.projectleider ?? ''}
      </div>
      <div className="gantt-hours-cell" title="Totaal aantal uren in deze rij (1 dag = 8 uur, halve dag = 4 uur)">
        {totalHours}
      </div>
      <div
        className={`gantt-lane${dayMode === 'half' ? ' gantt-lane--half' : ''}`}
        onDragOver={onLaneDragOver}
        onDrop={onLaneDrop}
      >
        {task.blocks.map((block) => {
          const left = blockToUnits(block) * unitWidth;
          const width = block.durationDays * unitsPerDay * unitWidth;
          const label = [block.icon, block.label].filter(Boolean).join(' ');
          return (
            <div
              key={block.id}
              className={`${barClass}${dragPos?.blockId === block.id ? ' gantt-bar--dragging' : ''}`}
              style={{ left, width, background: block.color }}
              onPointerDown={onPointerDown('move', block)}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onBarContextMenu(e.clientX, e.clientY, task.id, block.id);
              }}
              title={`${label || task.name} — versleep om te verplaatsen, rechtermuisklik voor opties`}
            >
              <span className="gantt-bar-label">{label}</span>
              <div
                className="gantt-bar-resize gantt-bar-resize--left"
                onPointerDown={onPointerDown('resize-start', block)}
                title="Sleep om de start aan te passen"
              />
              <div
                className="gantt-bar-resize"
                onPointerDown={onPointerDown('resize', block)}
                title="Sleep om de duur aan te passen"
              />
            </div>
          );
        })}
      </div>
      {dragPos && (() => {
        const b = task.blocks.find((bl) => bl.id === dragPos.blockId);
        if (!b) return null;
        const label = [b.icon, b.label].filter(Boolean).join(' ');
        return (
          <div
            className="gantt-bar-ghost"
            style={{
              left: dragPos.x,
              top: dragPos.y,
              width: b.durationDays * unitsPerDay * unitWidth,
              background: b.color,
            }}
          >
            <span className="gantt-bar-label">{label}</span>
          </div>
        );
      })()}
      {confirmRemove && (
        <div className="modal-overlay" onClick={() => setConfirmRemove(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} role="alertdialog" aria-modal="true">
            <h2>Regel verwijderen</h2>
            <p>Weet je het zeker dat je deze regel wilt verwijderen?</p>
            <div className="modal-actions">
              <button className="btn btn--ghost" onClick={() => setConfirmRemove(false)}>
                Annuleren
              </button>
              <button
                className="btn"
                onClick={() => {
                  setConfirmRemove(false);
                  onRemove();
                }}
              >
                Bevestigen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
