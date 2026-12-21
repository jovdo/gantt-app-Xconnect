import { DayMode } from '../types';

interface Props {
  onClose: () => void;
  dayMode: DayMode;
  onDayModeChange: (mode: DayMode) => void;
}

export default function SettingsModal({ onClose, dayMode, onDayModeChange }: Props) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Instellingen">
        <button className="modal-close" onClick={onClose} aria-label="Sluiten" title="Sluiten">
          ✕
        </button>
        <h2>Instellingen</h2>
        <div className="settings-row">
          <span className="settings-label">Dagindeling</span>
          <div className="seg-toggle" role="group" aria-label="Dagindeling">
            <button
              className={`seg${dayMode === 'whole' ? ' seg--active' : ''}`}
              onClick={() => onDayModeChange('whole')}
            >
              Hele dagen
            </button>
            <button
              className={`seg${dayMode === 'half' ? ' seg--active' : ''}`}
              onClick={() => onDayModeChange('half')}
            >
              Halve dagen
            </button>
          </div>
        </div>
        <div className="modal-actions">
          <button className="btn" onClick={onClose}>
            Sluiten
          </button>
        </div>
      </div>
    </div>
  );
}
