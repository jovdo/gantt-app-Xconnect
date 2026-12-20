import { useMemo } from 'react';
import { GeneralItem, Task } from '../types';
import { addDays, diffDays, formatShort, parseISODate } from '../dateUtils';
import TaskRow from './TaskRow';

export const DAY_WIDTH = 40;
const PADDING_DAYS = 3;
/** Minimale zichtbare periode (1 jaar), zodat je eindeloos vooruit kunt plannen */
const MIN_DAYS = 365;

interface Props {
  tasks: Task[];
  collapsed: Set<string>;
  onToggleCollapsed: (id: string) => void;
  onUpdateTask: (id: string, patch: Partial<Omit<Task, 'id'>>) => void;
  onRemoveTask: (id: string) => void;
  onDropName: (item: GeneralItem, dateISO: string) => void;
}

export default function GanttChart({ tasks, collapsed, onToggleCollapsed, onUpdateTask, onRemoveTask, onDropName }: Props) {
  const { start, dayCount } = useMemo(() => {
    let min = tasks.length
      ? tasks.reduce((acc, t) => (t.start < acc ? t.start : acc), tasks[0].start)
      : addDays(new Date().toISOString().slice(0, 10), 0);
    let max = tasks.length
      ? tasks.reduce(
          (acc, t) => {
            const end = addDays(t.start, t.durationDays - 1);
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

  const nameColWidth = useMemo(() => {
    const projects = tasks.filter((t) => t.type === 'project');
    const names = projects.length > 0 ? projects : tasks;
    const maxLen = names.reduce((m, t) => Math.max(m, t.name.length), 'Taak'.length);
    return Math.max(160, Math.ceil(maxLen * 8) + 100);
  }, [tasks]);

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

  const onDragOver = (e: React.DragEvent) => {
    if (e.dataTransfer.types.includes('application/x-general-item')) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    }
  };

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    const raw = e.dataTransfer.getData('application/x-general-item');
    if (!raw) return;
    e.preventDefault();
    const item = JSON.parse(raw) as GeneralItem;
    const el = e.currentTarget;
    const x = e.clientX - el.getBoundingClientRect().left + el.scrollLeft;
    const dayIdx = Math.max(0, Math.floor((x - nameColWidth) / DAY_WIDTH));
    onDropName(item, addDays(start, dayIdx));
  };

  return (
    <div className="gantt" style={{ '--name-col-width': `${nameColWidth}px` } as React.CSSProperties}>
      <div className="gantt-scroll" onDragOver={onDragOver} onDrop={onDrop}>
        <div className="gantt-header" style={{ width: nameColWidth + dayCount * DAY_WIDTH }}>
          <div className="gantt-corner">Taak</div>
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
            <div className="gantt-days">
            {days.map((d) => {
              const dt = parseISODate(d);
              const isMonday = dt.getDay() === 1;
              return (
                <div
                  key={d}
                  className={`gantt-day${isMonday ? ' gantt-day--week' : ''}`}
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

        <div className="gantt-body">
          {visibleTasks.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              rangeStart={start}
              dayWidth={DAY_WIDTH}
              hasChildren={childIds.has(task.id)}
              isCollapsed={collapsed.has(task.id)}
              onToggleCollapsed={() => onToggleCollapsed(task.id)}
              onUpdate={(patch) => onUpdateTask(task.id, patch)}
              onRemove={() => onRemoveTask(task.id)}
            />
          ))}
          {tasks.length === 0 && (
            <div className="gantt-empty">
              Nog geen planning — sleep een naam uit "Algemene dingen" hierheen.
            </div>
          )}
        </div>

        {todayIdx >= 0 && todayIdx < dayCount && (
          <div
            className="gantt-today"
            style={{ left: nameColWidth + todayIdx * DAY_WIDTH + DAY_WIDTH / 2 }}
          />
        )}
      </div>
      <div className="gantt-footer">
        Periode: {formatShort(start)} t/m {formatShort(days[days.length - 1])}
      </div>
    </div>
  );
}
