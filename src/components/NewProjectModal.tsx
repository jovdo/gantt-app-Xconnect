import { useState } from 'react';
import { NewProjectInput } from '../types';

interface Props {
  onClose: () => void;
  onSubmit: (input: NewProjectInput) => void;
}

export default function NewProjectModal({ onClose, onSubmit }: Props) {
  const [name, setName] = useState('');
  const [cabinets, setCabinets] = useState(1);
  const [tekenwerk, setTekenwerk] = useState(false);
  const [tekenwerkQty, setTekenwerkQty] = useState(1);
  const [kastenbouw, setKastenbouw] = useState(false);
  const [kastenbouwQty, setKastenbouwQty] = useState(1);

  const canSubmit = name.trim().length > 0 && (tekenwerk || kastenbouw);

  const submit = () => {
    if (!canSubmit) return;
    onSubmit({
      name: name.trim(),
      cabinets: Math.max(1, cabinets),
      tekenwerk: tekenwerk ? Math.max(1, tekenwerkQty) : undefined,
      kastenbouw: kastenbouw ? Math.max(1, kastenbouwQty) : undefined,
    });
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
          <span>Aantal regelkasten</span>
          <input
            type="number"
            min={1}
            value={cabinets}
            onChange={(e) => setCabinets(Number(e.target.value))}
          />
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
    </div>
  );
}
