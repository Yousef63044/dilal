import { IconMinus, IconPlus } from './Icons.jsx';

export function Stepper({ value, onChange, min = 1, max = 10, label = 'الكمية' }) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label="تقليل الكمية"
      >
        <IconMinus size={16} />
      </button>
      <output aria-live="polite">{value}</output>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label="زيادة الكمية"
      >
        <IconPlus size={16} />
      </button>
    </div>
  );
}
