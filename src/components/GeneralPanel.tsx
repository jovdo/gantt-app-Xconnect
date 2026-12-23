import { useState } from 'react';
import { GeneralItem } from '../types';

interface Props {
  items: GeneralItem[];
  iconItems: GeneralItem[];
  onAdd: (name: string) => void;
}

export default function GeneralPanel({ items, iconItems, onAdd }: Props) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');

  const submit = () => {
    if (name.trim().length === 0) return;
    onAdd(name.trim());
    setName('');
    setOpen(false);
  };

  return (
    <section className="general-panel">
      <div className="general-header">
        <h2>Personen</h2>
      </div>
      <div className="general-body">
      <div className="general-sub">
        <div className="general-sub-header">
          <button className="btn" onClick={() => setOpen(true)}>
            + Naam
          </button>
        </div>
        <div className="general-items">
          {items.map((item) => (
            <div
              key={item.id}
              className="general-item"
              draggable
              title="Sleep naar de tijdlijn om een planningblok te plaatsen"
              onDragStart={(e) => {
                e.dataTransfer.setData('application/x-general-item', JSON.stringify(item));
                e.dataTransfer.effectAllowed = 'copy';
              }}
            >
              <span className="general-swatch" style={{ background: item.color }} />
              <span>{item.name}</span>
            </div>
          ))}
          {items.length === 0 && <span className="general-empty">Nog geen namen toegevoegd</span>}
        </div>
      </div>
      <div className="general-icons">
        <div className="general-sub-header">
          <span className="general-sub-title">Icoontjes</span>
        </div>
        <div className="general-items">
          {iconItems.map((item) => (
            <div
              key={item.id}
              className="general-item general-icon-item"
              draggable
              title="Sleep naar een subregel in de planning om een planningblok te plaatsen"
              onDragStart={(e) => {
                e.dataTransfer.setData('application/x-general-item', JSON.stringify(item));
                e.dataTransfer.effectAllowed = 'copy';
              }}
            >
              <span className="general-swatch general-icon-swatch" style={{ background: item.color }}>
                {item.icon}
              </span>
              <span>{item.name}</span>
            </div>
          ))}
        </div>
      </div>
      </div>

      {open && (
        <div className="modal-overlay" onClick={() => setOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <h2>Naam toevoegen</h2>
            <label className="modal-field">
              <span>Vul hier een naam in</span>
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submit()}
                placeholder="Naam"
              />
            </label>
            <div className="modal-actions">
              <button className="btn btn--ghost" onClick={() => setOpen(false)}>
                Annuleren
              </button>
              <button className="btn" onClick={submit} disabled={name.trim().length === 0}>
                Toevoegen
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
