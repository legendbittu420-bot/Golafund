import React, { useEffect, useRef, useState } from 'react';

interface NumericInputProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number | string;
  fallback?: number;
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
  allowDecimal?: boolean;
}

const BENGALI_DIGITS: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '८': '8',
  '৮': '8',
  '৯': '9',
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '९': '9',
};

function normalizeNumericRaw(raw: string): string {
  return raw
    .replace(/[,\s]/g, '')
    .replace(/[০-৯०-९]/g, (ch) => BENGALI_DIGITS[ch] ?? ch);
}

/**
 * Ergonomic numeric input that keeps raw text in control while typing/deleting,
 * supports Bengali/Devanagari/English digits, allows clearing all digits (including "10" -> "" cleanly),
 * and only clamps to [min, max] / fallback when blurring.
 */
export const NumericInput: React.FC<NumericInputProps> = ({
  value,
  onChange,
  min,
  max,
  step,
  fallback,
  placeholder,
  className = '',
  ariaLabel,
  allowDecimal = true,
}) => {
  const isFocusedRef = useRef(false);
  const lastEmittedRef = useRef<number>(value);
  const [text, setText] = useState<string>(() => (Number.isFinite(value) ? String(value) : ''));

  useEffect(() => {
    if (!isFocusedRef.current && value !== lastEmittedRef.current) {
      lastEmittedRef.current = value;
      setText(Number.isFinite(value) ? String(value) : '');
    } else if (!isFocusedRef.current && Number.isFinite(value) && text === '') {
      // Initial or external reset to a numeric value while unfocused
      setText(String(value));
    }
  }, [value, text]);

  const clampVal = (num: number): number => {
    let v = num;
    if (typeof min === 'number') v = Math.max(min, v);
    if (typeof max === 'number') v = Math.min(max, v);
    return v;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const normalized = normalizeNumericRaw(e.target.value);
    const pattern = allowDecimal ? /^-?\d*\.?\d*$/ : /^-?\d*$/;
    if (!pattern.test(normalized)) return;

    const parsed = Number(normalized);
    if (Number.isFinite(parsed)) {
      const nextVal = typeof max === 'number' ? Math.min(max, parsed) : parsed;
      // Keep displayed value synced if capped by max so screen never disagrees with live math
      setText(typeof max === 'number' && parsed > max ? String(nextVal) : normalized);
      // Do not snap UP to `min` mid-typing so deleting "10" -> "1" -> "" or typing "2" before "25" works freely
      lastEmittedRef.current = nextVal;
      onChange(nextVal);
      return;
    }

    setText(normalized);
  };

  const handleBlur = () => {
    isFocusedRef.current = false;
    const trimmed = text.trim();
    const parsed = Number(trimmed);
    if (trimmed === '' || trimmed === '-' || trimmed === '.' || !Number.isFinite(parsed)) {
      const fb = fallback !== undefined ? fallback : typeof min === 'number' ? min : 0;
      const clamped = clampVal(fb);
      lastEmittedRef.current = clamped;
      onChange(clamped);
      setText(String(clamped));
      return;
    }
    const clamped = clampVal(parsed);
    lastEmittedRef.current = clamped;
    onChange(clamped);
    setText(String(clamped));
  };

  return (
    <input
      type="text"
      inputMode={allowDecimal ? 'decimal' : 'numeric'}
      autoComplete="off"
      spellCheck={false}
      value={text}
      step={step}
      placeholder={placeholder}
      aria-label={ariaLabel}
      onFocus={() => {
        isFocusedRef.current = true;
      }}
      onChange={handleChange}
      onBlur={handleBlur}
      className={className}
    />
  );
};
