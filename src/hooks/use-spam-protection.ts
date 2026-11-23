import { useState, useRef, useCallback } from 'react';

// Client-side traps; the server (send-contact-email/spam.ts) is the source of truth for all rules.
export const HONEYPOT_FIELDS = ['_hp_fax', '_hp_url'] as const;
type HoneypotField = (typeof HONEYPOT_FIELDS)[number];
const MIN_SUBMIT_TIME_MS = 3500;

export function useSpamProtection() {
  const mountedAt = useRef(Date.now());
  const [values, setValues] = useState<Record<HoneypotField, string>>({ _hp_fax: '', _hp_url: '' });

  const honeypotProps = (field: HoneypotField) => ({
    id: field,
    name: field,
    value: values[field],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setValues((v) => ({ ...v, [field]: e.target.value })),
    tabIndex: -1,
    autoComplete: 'off',
  });

  const getSpamFields = useCallback(
    () => ({ ...values, _t: Date.now() - mountedAt.current, _js: '1' }),
    [values],
  );

  const isSpamLikely = useCallback(
    () => Object.values(values).some((v) => v !== '') || Date.now() - mountedAt.current < MIN_SUBMIT_TIME_MS,
    [values],
  );

  return { honeypotProps, getSpamFields, isSpamLikely };
}
