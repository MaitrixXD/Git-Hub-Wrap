import type { InputHTMLAttributes } from "react";

type TextInputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
};

export function TextInput({ label, hint, id, className = "", ...props }: TextInputProps) {
  const inputId = id ?? props.name;
  const hintId = hint && inputId ? `${inputId}-hint` : undefined;

  return (
    <div className="field">
      <label className="field__label" htmlFor={inputId}>{label}</label>
      <input
        className={`text-input ${className}`.trim()}
        id={inputId}
        aria-describedby={hintId}
        {...props}
      />
      {hint && <p className="field__hint" id={hintId}>{hint}</p>}
    </div>
  );
}
