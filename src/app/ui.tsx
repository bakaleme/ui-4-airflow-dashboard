import type { ReactNode } from "react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectLabel,
  SelectTrigger,
  SelectValue
} from "@ui-sdk/react/select"
import { Toggle } from "@ui-sdk/react/toggle"

export interface SelectItemOption {
  readonly value: string
  readonly label: string
}

interface SelectControlProps {
  readonly label: string
  readonly value: string
  readonly items: readonly SelectItemOption[]
  readonly onChange: (value: string) => void
  readonly icon?: string
  readonly block?: boolean
}

export function SelectControl({
  label,
  value,
  items,
  onChange,
  icon,
  block = false
}: SelectControlProps) {
  return (
    <div
      className={
        block ? "select-control select-control--block" : "select-control"
      }
    >
      <Select
        items={[...items]}
        value={value}
        onValueChange={(next) => onChange(next ?? "")}
      >
        <SelectLabel className="sr-only">{label}</SelectLabel>
        <SelectTrigger className="select">
          {icon === undefined ? null : (
            <svg
              className="select__leading"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d={icon} />
            </svg>
          )}
          <SelectValue className="select__value" />
          <span className="select__chevron">
            <svg className="glyph" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </span>
        </SelectTrigger>
        <SelectContent
          className="select__popup"
          side="bottom"
          align="start"
          sideOffset={6}
          collisionPadding={8}
        >
          {items.map((item) => (
            <SelectItem
              key={item.value}
              value={item.value}
              className="select__item"
            >
              <span className="select__item-text">{item.label}</span>
              <SelectItemIndicator className="select__check">
                ✓
              </SelectItemIndicator>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

interface ToggleButtonProps {
  readonly pressed: boolean
  readonly onPressedChange: (pressed: boolean) => void
  readonly className?: string | undefined
  readonly children: ReactNode
  readonly "aria-label"?: string | undefined
}

export function ToggleButton({
  pressed,
  onPressedChange,
  className,
  children,
  "aria-label": ariaLabel
}: ToggleButtonProps) {
  return (
    <Toggle
      pressed={pressed}
      onPressedChange={onPressedChange}
      {...(className === undefined ? {} : { className })}
      {...(ariaLabel === undefined ? {} : { "aria-label": ariaLabel })}
    >
      {children}
    </Toggle>
  )
}

interface GlyphProps {
  readonly path: string
  readonly className?: string
}

export function Glyph({ path, className = "glyph" }: GlyphProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d={path} />
    </svg>
  )
}
