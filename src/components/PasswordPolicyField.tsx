import React, { useState } from 'react';
import { Check, Eye, EyeOff, X } from 'lucide-react';

export interface PasswordValidationResult {
  minLength: boolean;
  hasUpper: boolean;
  hasLower: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
  score: number;
  isValid: boolean;
}

export function evaluatePasswordPolicy(password: string): PasswordValidationResult {
  const minLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  const score = [minLength, hasUpper, hasLower, hasNumber, hasSpecial].filter(Boolean).length;
  return {
    minLength,
    hasUpper,
    hasLower,
    hasNumber,
    hasSpecial,
    score,
    isValid: score === 5,
  };
}

interface PasswordPolicyFieldProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  required?: boolean;
  error?: string;
  id?: string;
}

export const PasswordPolicyField: React.FC<PasswordPolicyFieldProps> = ({
  label,
  value,
  onChange,
  placeholder = 'Mín. 8 caracteres seguros',
  required = true,
  error,
  id,
}) => {
  const [show, setShow] = useState(false);
  const status = evaluatePasswordPolicy(value);

  const strengthMeta =
    status.score <= 2
      ? { label: 'Débil', color: 'bg-red-500', text: 'text-red-600 dark:text-red-400' }
      : status.score <= 4
      ? { label: 'Media', color: 'bg-amber-500', text: 'text-amber-600 dark:text-amber-400' }
      : { label: 'Óptima', color: 'bg-emerald-600', text: 'text-emerald-600 dark:text-emerald-400' };

  const rules = [
    { ok: status.minLength, text: 'Mínimo 8 caracteres' },
    { ok: status.hasUpper, text: 'Al menos una mayúscula (A-Z)' },
    { ok: status.hasLower, text: 'Al menos una minúscula (a-z)' },
    { ok: status.hasNumber, text: 'Al menos un número (0-9)' },
    { ok: status.hasSpecial, text: 'Un carácter especial (!@#$%...)' },
  ];

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-xs font-semibold text-neutral-800 dark:text-neutral-200">
        {label}
        {required && <span className="text-red-600 dark:text-red-400 font-bold ml-0.5">*</span>}
      </label>

      <div className="relative">
        <input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 pr-10 text-sm focus:border-violet-600 focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
          aria-label="Mostrar u ocultar contraseña"
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>

      {/* Live Strength Indicator */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-neutral-500 dark:text-neutral-400">Nivel de seguridad</span>
          <span className={`font-bold ${strengthMeta.text}`}>
            {value.length === 0 ? 'Sin ingresar' : `${strengthMeta.label} (${status.score}/5)`}
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1 h-1.5">
          {[1, 2, 3, 4, 5].map((step) => (
            <div
              key={step}
              className={`rounded-full transition-colors ${
                value.length > 0 && status.score >= step
                  ? strengthMeta.color
                  : 'bg-neutral-200 dark:bg-neutral-800'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Live Policy Checklist */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 pt-0.5">
        {rules.map((r) => (
          <div
            key={r.text}
            className={`flex items-center gap-1.5 text-[11px] ${
              r.ok
                ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                : 'text-neutral-500 dark:text-neutral-400'
            }`}
          >
            {r.ok ? (
              <Check className="h-3 w-3 shrink-0 text-emerald-600" />
            ) : (
              <X className="h-3 w-3 shrink-0 text-neutral-400" />
            )}
            <span>{r.text}</span>
          </div>
        ))}
      </div>

      {error && <p className="text-xs text-red-600 dark:text-red-400 font-medium">{error}</p>}
    </div>
  );
};
