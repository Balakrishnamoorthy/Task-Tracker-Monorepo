import { Modal } from './ui/Modal';
import { Button } from './ui/Button';

export function DeleteConfirmModal({ isOpen, task, onClose, onConfirm, deleting, error }) {
  return (
    <Modal isOpen={isOpen} title="Delete Task" onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        {error && (
          <div
            role="alert"
            style={{
              padding: 'var(--space-3)',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--color-danger-soft)',
              color: 'var(--color-danger)',
              fontSize: 'var(--text-sm)',
              border: '1px solid #fecaca',
            }}
          >
            {error}
          </div>
        )}

        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}>
          Are you sure you want to delete <strong>{task?.title}</strong>? This action cannot be undone.
        </p>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
          <Button variant="secondary" onClick={onClose} disabled={deleting}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm} disabled={deleting}>
            {deleting ? 'Deleting...' : 'Delete Task'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
