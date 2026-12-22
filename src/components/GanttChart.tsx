import { useMemo, useRef, useState } from 'react';
import { DayMode, Task, TimeBlock } from '../types';
import { addDays, diffDays, formatShort, parseISODate } from '../dateUtils';
import TaskRow from './TaskRow';

export const DAY_WIDTH = 40;
export const HOURS_COL_WIDTH = 56;
const ROW_HEIGHT = 48;
const PADDING_DAYS = 3;
/** Minimale zichtbare periode (1 jaar), zodat je eindeloos vooruit kunt plannen */
const MIN_DAYS = 365;

interface Props {
  tasks: Task[];
  dayMode: DayMode;
  collapsed: Set<string>;
  onToggleCollapsed: (id: string) => void;
  onUpdateTask: (id: string, patch: Partial<Omit<Task, 'id' | 'blocks'>>) => void;
  onRemoveTask: (id: string) => void;
  onBarContextMenu: (x: number, y: number, taskId: string, blockId: string) => void;
  onAddBlock: (taskId: string, block: Omit<TimeBlock, 'id'>) => void;
  onUpdateBlock: (taskId: string, blockId: string, patch: Partial<Omit<TimeBlock, 'id'>>) => void;
  onMoveBlockToRow: (taskId: string, blockId: string, targetRowId: string) => void;
}

export default function GanttChart({ tasks, dayMode, collapsed, onToggleCollapsed, onUpdateTask, onRemoveTask, onBarContextMenu, onAddBlock, onUpdateBlock, onMoveBlockToRow }: Props) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const unitsPerDay = dayMode === 'half' ? 2 : 1;
  const unitWidth = DAY_WIDTH / unitsPerDay;
  const { start, dayCount } = useMemo(() => {
    const allBlocks = tasks.flatMap((t) => t.blocks);
    let min = allBlocks.length
      ? allBlocks.reduce((acc, b) => (b.start < acc ? b.start : acc), allBlocks[0].start)
      : addDays(new Date().toISOString().slice(0, 10), 0);
    let max = allBlocks.length
      ? allBlocks.reduce(
          (acc, b) => {
            const end = addDays(b.start, b.durationDays - 1);
            return end > acc ? end : acc;
          },
          addDays(min, 6)
        )
      : addDays(min, 13);
    min = addDays(min, -PADDING_DAYS);
    max = addDays(max, PADDING_DAYS);
    return { start: min, dayCount: Math.max(diffDays(min, max) + 1, MIN_DAYS) };
  }, [tasks]);

  const days = useMemo(() => {
    return Array.from({ length: dayCount }, (_, i) => addDays(start, i));
  }, [start, dayCount]);

  const months = useMemo(() => {
    const result: { key: string; label: string; left: number; width: number }[] = [];
    let curKey = '';
    let curStart = 0;
    days.forEach((d, i) => {
      const dt = parseISODate(d);
      const key = `${dt.getFullYear()}-${dt.getMonth()}`;
      if (key !== curKey) {
        if (curKey) {
          result.push({
            key: curKey,
            label: parseISODate(days[curStart]).toLocaleDateString('nl-NL', { month: 'short', year: 'numeric' }),
            left: curStart * DAY_WIDTH,
            width: (i - curStart) * DAY_WIDTH,
          });
        }
        curKey = key;
        curStart = i;
      }
    });
    if (curKey) {
      result.push({
        key: curKey,
        label: parseISODate(days[curStart]).toLocaleDateString('nl-NL', { month: 'short', year: 'numeric' }),
        left: curStart * DAY_WIDTH,
        width: (days.length - curStart) * DAY_WIDTH,
      });
    }
    return result;
  }, [days]);

  const todayIdx = diffDays(start, new Date().toISOString().slice(0, 10));

  const weekendIndices = useMemo(() => {
    const result: number[] = [];
    days.forEach((d, i) => {
      const day = parseISODate(d).getDay();
      if (day === 0 || day === 6) result.push(i);
    });
    return result;
  }, [days]);

  const autoNameColWidth = useMemo(() => {
    const projects = tasks.filter((t) => t.type === 'project');
    const names = projects.length > 0 ? projects : tasks;
    const maxLen = names.reduce((m, t) => Math.max(m, t.name.length), 'Taak'.length);
    return Math.max(160, Math.ceil(maxLen * 8) + 100);
  }, [tasks]);

  const [manualNameColWidth, setManualNameColWidth] = useState<number | null>(null);
  const nameColWidth = manualNameColWidth ?? autoNameColWidth;
  const resizeState = useRef<{ startX: number; startWidth: number } | null>(null);

  const clampWidth = (w: number) => Math.min(800, Math.max(120, Math.round(w)));
  const onResizeDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    resizeState.current = { startX: e.clientX, startWidth: nameColWidth };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onResizeMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!resizeState.current) return;
    setManualNameColWidth(clampWidth(resizeState.current.startWidth + (e.clientX - resizeState.current.startX)));
  };
  const onResizeUp = (e: React.PointerEvent<HTMLDivElement>) => {
    resizeState.current = null;
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const visibleTasks = useMemo(() => {
    const byId = new Map(tasks.map((t) => [t.id, t]));
    return tasks.filter((t) => {
      let p = t.parentId ? byId.get(t.parentId) : undefined;
      while (p) {
        if (collapsed.has(p.id)) return false;
        p = p.parentId ? byId.get(p.parentId) : undefined;
      }
      return true;
    });
  }, [tasks, collapsed]);

  const childIds = useMemo(() => {
    const set = new Set<string>();
    for (const t of tasks) if (t.parentId) set.add(t.parentId);
    return set;
  }, [tasks]);

  const getRowAtClientY = (clientY: number): Task | null => {
    const el = bodyRef.current;
    if (!el) return null;
    const idx = Math.floor((clientY - el.getBoundingClientRect().top) / ROW_HEIGHT);
    if (idx < 0 || idx >= visibleTasks.length) return null;
    return visibleTasks[idx];
  };

  const getRowSnapY = (clientY: number): number | null => {
    const el = bodyRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const idx = Math.floor((clientY - rect.top) / ROW_HEIGHT);
    if (idx < 0 || idx >= visibleTasks.length) return null;
    return rect.top + idx * ROW_HEIGHT + 8;
  };

  return (
    <div
      className="gantt"
      style={{ '--name-col-width': `${nameColWidth}px`, '--hours-col-width': `${HOURS_COL_WIDTH}px` } as React.CSSProperties}
    >
      <div className="gantt-scroll">
        <div className="gantt-header" style={{ width: nameColWidth + HOURS_COL_WIDTH + dayCount * DAY_WIDTH }}>
          <div className="gantt-corner">
            Taak
            <div
              className="gantt-resize-handle"
              onPointerDown={onResizeDown}
              onPointerMove={onResizeMove}
              onPointerUp={onResizeUp}
              onDoubleClick={() => setManualNameColWidth(null)}
              title="Sleep om de kolombreedte aan te passen — dubbelklik voor automatisch"
            />
          </div>
          <div className="gantt-hours-col">Uren</div>
          <div className="gantt-timeline">
            <div className="gantt-months">
              {months.map((m) => (
                <span
                  key={m.key}
                  className="gantt-month"
                  style={{ left: m.left, width: m.width }}
                >
                  {m.label}
                </span>
              ))}
            </div>
            <div className={`gantt-days${dayMode === 'half' ? ' gantt-days--half' : ''}`}>
            {days.map((d) => {
              const dt = parseISODate(d);
              const isMonday = dt.getDay() === 1;
              const isWeekend = dt.getDay() === 0 || dt.getDay() === 6;
              return (
                <div
                  key={d}
                  className={`gantt-day${isMonday ? ' gantt-day--week' : ''}${isWeekend ? ' gantt-day--weekend' : ''}`}
                  style={{ width: DAY_WIDTH }}
                  title={d}
                >
                  {dt.getDate()}
                </div>
              );
            })}
            </div>
          </div>
        </div>

        <div className="gantt-body" ref={bodyRef} style={{ width: nameColWidth + HOURS_COL_WIDTH + dayCount * DAY_WIDTH }}>
          {weekendIndices.map((i) => (
            <div
              key={i}
              className="gantt-weekend"
              style={{ left: nameColWidth + HOURS_COL_WIDTH + i * DAY_WIDTH, width: DAY_WIDTH }}
            />
          ))}
          {visibleTasks.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              rangeStart={start}
              unitWidth={unitWidth}
              dayMode={dayMode}
              hasChildren={childIds.has(task.id)}
              isCollapsed={collapsed.has(task.id)}
              onToggleCollapsed={() => onToggleCollapsed(task.id)}
              onBarContextMenu={onBarContextMenu}
              getRowAtClientY={getRowAtClientY}
              getRowSnapY={getRowSnapY}
              onMoveBlockToRow={onMoveBlockToRow}
              onAddBlock={onAddBlock}
              onUpdateBlock={onUpdateBlock}
              nameColWidth={nameColWidth}
              onNameColResize={setManualNameColWidth}
              onNameColReset={() => setManualNameColWidth(null)}
              onUpdate={(patch) => onUpdateTask(task.id, patch)}
              onRemove={() => onRemoveTask(task.id)}
            />
          ))}
          {tasks.length === 0 && (
            <div className="gantt-empty">
              Nog geen planning — maak een project aan en sleep een naam uit "Algemene dingen" op een subregel.
            </div>
          )}
        </div>

        {todayIdx >= 0 && todayIdx < dayCount && (
          <div
            className="gantt-today"
            style={{ left: nameColWidth + HOURS_COL_WIDTH + todayIdx * DAY_WIDTH + DAY_WIDTH / 2 }}
          />
        )}
      </div>
      <div className="gantt-footer">
        Periode: {formatShort(start)} t/m {formatShort(days[days.length - 1])}
      </div>
    </div>
  );
}
