import type { SelectHTMLAttributes } from 'react';

type Option = { value: string; label: string };

type Props = SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string;
  options: Option[];
  placeholder?: string;
  error?: boolean;
};

export function SelectInput({ label, options, placeholder, error, className = '', ...rest }: Props) {
  return (
    <div>
      {label ? <label className="field-label">{label}</label> : null}
      <select
        aria-invalid={error || undefined}
        className={`field-input cursor-pointer pr-8 ${
          error ? 'border-error' : ''
        } ${className}`}
        {...rest}
      >
        {placeholder ? <option value="">{placeholder}</option> : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
