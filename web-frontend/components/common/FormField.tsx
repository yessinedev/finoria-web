import React from "react"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

interface FormFieldProps {
  label: string
  id: string
  value: string
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void
  placeholder?: string
  type?: string
  textarea?: boolean
  required?: boolean
  error?: string | null
  className?: string
  onFocus?: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => void
  min?: string | number
  max?: string | number
  disabled?: boolean
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  id,
  value,
  onChange,
  placeholder,
  type = "text",
  textarea = false,
  required = false,
  error,
  className = "",
  onFocus,
  min,
  max,
  disabled = false,
}) => (
  <div className={className}>
    <Label htmlFor={id}>{label}</Label>
    {textarea ? (
      <Textarea
        id={id}
        value={value}
        onChange={onChange}
        onFocus={onFocus}
        placeholder={placeholder}
        rows={3}
        required={required}
        disabled={disabled}
      />
    ) : (
      <Input
        id={id}
        type={type}
        value={value}
        onChange={onChange}
        onFocus={onFocus}
        placeholder={placeholder}
        required={required}
        min={min}
        max={max}
        disabled={disabled}
      />
    )}
    {error && <div className="text-xs text-red-600 mt-1">{error}</div>}
  </div>
)
