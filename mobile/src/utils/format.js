import { format } from 'date-fns';

export function formatDate(value, pattern = 'EEE, MMM d, yyyy', fallback = '—') {
  if (!value) return fallback;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? fallback : format(d, pattern);
}

// "18:30:00" -> "6:30 PM"
export function formatTime(t) {
  if (!t) return '';
  const [h, m] = String(t).split(':');
  const d = new Date();
  d.setHours(Number(h), Number(m) || 0, 0, 0);
  return format(d, 'h:mm a');
}