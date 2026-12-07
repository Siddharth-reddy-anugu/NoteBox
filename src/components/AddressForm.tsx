'use client'

import type { Address } from '../types'

interface Props {
  value: Address
  onChange: (a: Address) => void
  errors?: Record<string, string>
}

const FIELDS: { key: keyof Address; label: string; span?: boolean; autoComplete: string }[] = [
  { key: 'fullName', label: 'Full name', autoComplete: 'name' },
  { key: 'phone', label: 'Phone', autoComplete: 'tel' },
  { key: 'line1', label: 'Street address', span: true, autoComplete: 'street-address' },
  { key: 'city', label: 'City', autoComplete: 'address-level2' },
  { key: 'state', label: 'State', autoComplete: 'address-level1' },
  { key: 'zip', label: 'Postal code', autoComplete: 'postal-code' },
  { key: 'country', label: 'Country', autoComplete: 'country-name' },
]

export default function AddressForm({ value, onChange, errors = {} }: Props) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {FIELDS.map((f) => (
        <div key={f.key} className={f.span ? 'sm:col-span-2' : ''}>
          <label className="label" htmlFor={`addr-${f.key}`}>
            {f.label}
          </label>
          <input
            id={`addr-${f.key}`}
            className="input"
            autoComplete={f.autoComplete}
            value={value[f.key]}
            onChange={(e) => onChange({ ...value, [f.key]: e.target.value })}
          />
          {errors[f.key] && <p className="field-error">{errors[f.key]}</p>}
        </div>
      ))}
    </div>
  )
}
