import { AlertTriangle } from 'lucide-react';

export function ConfirmDialog({ dialog, onCancel }) {
  if (!dialog) return null;
  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel(); }}>
      <section className="modal-card confirm-card" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
        <div className="confirm-icon"><AlertTriangle size={24} /></div>
        <h2 id="confirm-title">{dialog.title}</h2>
        <p>{dialog.body}</p>
        <div className="modal-footer spread">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>取消</button>
          <button
            type="button"
            className={`btn ${dialog.danger ? 'btn-danger' : 'btn-primary'}`}
            onClick={() => { onCancel(); dialog.onConfirm?.(); }}
          >
            {dialog.confirmText || '确认'}
          </button>
        </div>
      </section>
    </div>
  );
}
