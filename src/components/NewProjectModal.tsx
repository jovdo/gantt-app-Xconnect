import { useState } from 'react';
import { NewProjectInput, Opdrachtgever } from '../types';

interface Props {
  onClose: () => void;
  onSubmit: (input: NewProjectInput) => void;
  opdrachtgevers: Opdrachtgever[];
  onAddOpdrachtgever: (name: string) => Opdrachtgever;
}

export default function NewProjectModal({ onClose, onSubmit, opdrachtgevers, onAddOpdrachtgever }: Props) {
  const [name, setName] = useState('');
  const [tekenwerk, setTekenwerk] = useState(false);
  const [tekenwerkQty, setTekenwerkQty] = useState(1);
  const [kastenbouw, setKastenbouw] = useState(false);
  const [kastenbouwQty, setKastenbouwQty] = useState(1);
  const [opdrachtgeverId, setOpdrachtgeverId] = useState<string>(opdrachtgevers[0]?.id ?? '');
  const [addOpen, setAddOpen] = useState(false);
  const [newOpdrachtgever, setNewOpdrachtgever] = useState('');

  const canSubmit = name.trim().length > 0 && (tekenwerk || kastenbouw);

  const submit = () => {
    if (!canSubmit) return;
    const og = opdrachtgevers.find((o) => o.id === opdrachtgeverId);
    onSubmit({
      name: name.trim(),
      opdrachtgever: og?.name,
      tekenwerk: tekenwerk ? Math.max(1, tekenwerkQty) : undefined,
      kastenbouw: kastenbouw ? Math.max(1, kastenbouwQty) : undefined,
    });
  };

  const submitNewOpdrachtgever = () => {
    const trimmed = newOpdrachtgever.trim();
    if (trimmed.length === 0) return;
    const created = onAddOpdrachtgever(trimmed);
    setOpdrachtgeverId(created.id);
    setNewOpdrachtgever('');
    setAddOpen(false);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <h2>Nieuw project</h2>

        <label className="modal-field">
          <span>Projectnaam</span>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="bijv. Project Alpha"
          />
        </label>

        <label className="modal-field">
          <span>Opdrachtgever</span>
          <select
            value={opdrachtgeverId}
            onChange={(e) => {
              if (e.target.value === '__add__') {
                setAddOpen(true);
              } else {
                setOpdrachtgeverId(e.target.value);
              }
            }}
          >
            {opdrachtgevers.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
            <option value="__add__">+ Voeg toe...</option>
          </select>
        </label>

        <fieldset className="modal-field modal-checks">
          <legend>Soort werk</legend>
          <label>
            <input
              type="checkbox"
              checked={tekenwerk}
              onChange={(e) => setTekenwerk(e.target.checked)}
            />
            Tekenwerk
            <input
              type="number"
              min={1}
              className="modal-qty"
              value={tekenwerkQty}
              disabled={!tekenwerk}
              onChange={(e) => setTekenwerkQty(Number(e.target.value))}
              title="Aantal tekenwerk"
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={kastenbouw}
              onChange={(e) => setKastenbouw(e.target.checked)}
            />
            Kastenbouw
            <input
              type="number"
              min={1}
              className="modal-qty"
              value={kastenbouwQty}
              disabled={!kastenbouw}
              onChange={(e) => setKastenbouwQty(Number(e.target.value))}
              title="Aantal kastenbouw"
            />
          </label>
        </fieldset>

        <div className="modal-actions">
          <button className="btn btn--ghost" onClick={onClose}>
            Annuleren
          </button>
          <button className="btn" onClick={submit} disabled={!canSubmit}>
            Project aanmaken
          </button>
        </div>
      </div>

      {addOpen && (
        <div className="modal-overlay" onClick={() => setAddOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <h2>Opdrachtgever toevoegen</h2>
            <label className="modal-field">
              <span>Naam</span>
              <input
                autoFocus
                value={newOpdrachtgever}
                onChange={(e) => setNewOpdrachtgever(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submitNewOpdrachtgever()}
                placeholder="Naam opdrachtgever"
              />
            </label>
            <div className="modal-actions">
              <button className="btn btn--ghost" onClick={() => setAddOpen(false)}>
                Annuleren
              </button>
              <button className="btn" onClick={submitNewOpdrachtgever} disabled={newOpdrachtgever.trim().length === 0}>
                Toevoegen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
