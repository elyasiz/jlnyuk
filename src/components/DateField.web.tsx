import { createElement } from 'react';

export function DateField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return createElement('input', {
    type: 'date',
    value,
    'aria-label': 'Planned date',
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
    style: { padding: 13, borderRadius: 12, border: '1px solid #CFEAFB', background: '#fff', fontSize: 15 },
  });
}
