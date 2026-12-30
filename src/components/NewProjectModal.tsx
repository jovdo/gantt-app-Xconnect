import { useState } from 'react';
import { NewProjectInput, Opdrachtgever, Projectleider } from '../types';

interface Props {
  onClose: () => void;
  onSubmit: (input: NewProjectInput) => void;
  opdrachtgevers: Opdrachtgever[];
  onAddOpdrachtgever: (name: string) => Opdrachtgever;
  projectleiders: Projectleider[];
  onAddProjectleider: (name: string, vestigingId: string) => Projectleider;
}

export default function NewProjectModal({ onClose, onSubmit, opdrachtgevers, onAddOpdrachtgever, projectleiders, onAddProjectleider }: Props) {
  const [name, setName] = useState('');
  const [tekenwerk, setTekenwerk] = useState(false);
  const [tekenwerkQty, setTekenwerkQty] = useState(1);
  const [kastenbouw, setKastenbouw] = useState(false);
  const [kastenbouwQty, setKastenbouwQty] = useState(1);
  const [opdrachtgeverId, setOpdrachtgeverId] = useState<string>(opdrachtgevers[0]?.id ?? '');
  const [projectleiderId, setProjectleiderId] = useState<string>('');
  const [addOpen, setAddOpen] = useState(false);
  const [addPlOpen, setAddPlOpen] = useState(false);
  const [newOpdrachtgever, setNewOpdrachtgever] = useState('');
  const [newProjectleider, setNewProjectleider] = useState('');

  const leidersVanVestiging = projectleiders.filter((p) => p.vestigingId === opdrachtgeverId);

  const canSubmit = name.trim().length > 0 && (tekenwerk || kastenbouw);

  const submit = () => {
    if (!canSubmit) return;
    const og = opdrachtgevers.find((o) => o.id === opdrachtgeverId);
    const pl = projectleiders.find((p) => p.id === projectleiderId);
    onSubmit({
      name: name.trim(),
      opdrachtgever: og?.name,
      projectleider: pl?.name,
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

  const submitNewProjectleider = () => {
    const trimmed = newProjectleider.trim();
    if (trimmed.length === 0) return;
    const created = onAddProjectleider(trimmed, opdrachtgeverId);
    setProjectleiderId(created.id);
    setNewProjectleider('');
    setAddPlOpen(false);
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
                setProjectleiderId('');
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

        <label className="modal-field">
          <span>Projectleider</span>
          <select
            value={projectleiderId}
            onChange={(e) => {
              if (e.target.value === '__add__') {
                setAddPlOpen(true);
              } else {
                setProjectleiderId(e.target.value);
              }
            }}
          >
            <option value="">— Geen —</option>
            {leidersVanVestiging.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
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

      {addPlOpen && (
        <div className="modal-overlay" onClick={() => setAddPlOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <h2>Projectleider toevoegen</h2>
            <p className="modal-hint">
              Wordt toegevoegd aan vestiging {opdrachtgevers.find((o) => o.id === opdrachtgeverId)?.name}
            </p>
            <label className="modal-field">
              <span>Naam</span>
              <input
                autoFocus
                value={newProjectleider}
                onChange={(e) => setNewProjectleider(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submitNewProjectleider()}
                placeholder="Naam projectleider"
              />
            </label>
            <div className="modal-actions">
              <button className="btn btn--ghost" onClick={() => setAddPlOpen(false)}>
                Annuleren
              </button>
              <button className="btn" onClick={submitNewProjectleider} disabled={newProjectleider.trim().length === 0}>
                Toevoegen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
