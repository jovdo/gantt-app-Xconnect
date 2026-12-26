import { GeneralItem } from '../types';

interface Props {
  persons: GeneralItem[];
  checked: Set<string>;
  onToggle: (id: string) => void;
  onSortProjects: () => void;
}

export default function ToolsPanel({ persons, checked, onToggle, onSortProjects }: Props) {
  return (
    <section className="tools-panel">
      <div className="general-header">
        <h2>Tools</h2>
      </div>
      <div className="tools-body">
        <div className="tools-section">
          <span className="general-sub-title">Filter op personen</span>
          <div className="tools-checkbox-list">
            {persons.map((p) => (
              <label key={p.id} className="tools-checkbox">
                <input
                  type="checkbox"
                  checked={checked.has(p.id)}
                  onChange={() => onToggle(p.id)}
                />
                <span className="general-swatch" style={{ background: p.color }} />
                <span>{p.name}</span>
              </label>
            ))}
            {persons.length === 0 && (
              <span className="general-empty">Nog geen personen aangemaakt</span>
            )}
          </div>
          <span className="tools-hint">
            Geen vinkje = alle regels zichtbaar. Met vinkjes: alleen regels met die persoon(s).
          </span>
        </div>
        <div className="tools-section tools-section--divider">
          <button className="btn tools-sort-btn" onClick={onSortProjects}>
            Projecten sorteren
          </button>
          <span className="tools-hint">Sorteert projecten op opdrachtgever, inclusief alle subregels en planningen.</span>
        </div>
      </div>
    </section>
  );
}
