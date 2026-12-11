import { cn } from '../../utils/cn';

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  id?: string;
  disabled?: boolean;
}

export function Toggle({ checked, onChange, label, id, disabled }: ToggleProps) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} id={id}
    disabled={disabled} onClick={() => onChange(!checked)} className={cn('toggle', checked && 'toggle-checked')}>
    <span className="toggle-thumb" />
  </button>;
}