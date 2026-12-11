import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Modal } from './modal';
import { Button } from './button';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
}

export function ConfirmDialog({
  open, onClose, onConfirm, title, description, confirmLabel = 'Confirmar', destructive = false,
}: ConfirmDialogProps) {
  const Icon = destructive ? AlertTriangle : RotateCcw;
  return (
    <Modal open={open} onClose={onClose} title={title} role="alertdialog" size="sm"
      footer={<><Button variant="secondary" onClick={onClose} data-autofocus>Cancelar</Button>
        <Button variant={destructive ? 'danger' : 'primary'} onClick={() => { onConfirm(); onClose(); }}>{confirmLabel}</Button></>}>
      <div className={`confirm-icon ${destructive ? 'text-error' : 'text-accent'}`}><Icon size={25} strokeWidth={1.7} /></div>
      <p className="body-copy">{description}</p>
    </Modal>
  );
}