"use client";

import {
  Children,
  isValidElement,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { ChevronDown } from "lucide-react";

type Option = { value: string; label: ReactNode; disabled: boolean };

type BrandSelectProps = {
  children: ReactNode;
  value?: string | number;
  defaultValue?: string | number;
  onChange?: (event: { target: { value: string } }) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLSelectElement>) => void;
  className?: string;
  name?: string;
  id?: string;
  disabled?: boolean;
  required?: boolean;
  "aria-label"?: string;
  "aria-labelledby"?: string;
};

const readOptions = (children: ReactNode): Option[] => {
  const options: Option[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement<{ value?: string; disabled?: boolean; children?: ReactNode }>(child)) return;
    if (child.type === "option") {
      options.push({
        value: String(child.props.value ?? ""),
        label: child.props.children,
        disabled: Boolean(child.props.disabled),
      });
    } else if (child.type === "optgroup") {
      options.push(...readOptions(child.props.children));
    }
  });
  return options;
};

export default function BrandSelect({
  children,
  value,
  defaultValue,
  onChange,
  onKeyDown,
  className = "",
  name,
  id,
  disabled = false,
  required,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
}: BrandSelectProps) {
  const options = useMemo(() => readOptions(children), [children]);
  const [internalValue, setInternalValue] = useState(String(defaultValue ?? ""));
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const currentValue = String(value ?? internalValue);
  const selected = options.find((option) => option.value === currentValue);

  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);

  const selectOption = (option: Option) => {
    if (option.disabled) return;
    setInternalValue(option.value);
    onChange?.({ target: { value: option.value } });
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event as unknown as KeyboardEvent<HTMLSelectElement>);
    if (event.defaultPrevented) return;
    const enabled = options
      .map((option, index) => ({ option, index }))
      .filter(({ option }) => !option.disabled);
    if (!enabled.length) return;

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      const current = enabled.findIndex(({ index }) => index === activeIndex);
      const next = enabled[(current + direction + enabled.length) % enabled.length];
      setActiveIndex(next.index);
      setOpen(true);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      setActiveIndex(event.key === "Home" ? enabled[0].index : enabled.at(-1)!.index);
      setOpen(true);
    } else if (event.key === "Enter" || event.key === " ") {
      if (open) {
        event.preventDefault();
        const option = options[activeIndex];
        if (option) selectOption(option);
      } else {
        event.preventDefault();
        setOpen(true);
      }
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div ref={rootRef} className="relative min-w-0">
      {name && <input type="hidden" name={name} value={currentValue} />}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id ? `${id}-options` : undefined}
        aria-required={required || undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        disabled={disabled}
        onClick={() => {
          setActiveIndex(Math.max(0, options.findIndex((option) => option.value === currentValue)));
          setOpen((current) => !current);
        }}
        onKeyDown={handleKeyDown}
        className={`relative flex w-full items-center justify-between gap-2 text-left disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      >
        <span className="min-w-0 truncate">{selected?.label ?? options[0]?.label}</span>
        <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-secondary/60" />
      </button>
      {open && (
        <div
          id={id ? `${id}-options` : undefined}
          role="listbox"
          aria-label={ariaLabel}
          className="absolute left-0 top-full z-[300] mt-1 max-h-64 w-full min-w-max overflow-y-auto rounded-md border border-primary/30 bg-accent p-1 text-secondary shadow-xl"
        >
          {options.map((option, index) => (
            <button
              key={`${option.value}-${index}`}
              type="button"
              role="option"
              aria-selected={option.value === currentValue}
              disabled={option.disabled}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => selectOption(option)}
              className={`block w-full rounded px-3 py-2 text-left text-sm disabled:opacity-50 ${
                index === activeIndex || option.value === currentValue
                  ? "bg-primary text-white"
                  : "text-secondary hover:bg-primary/10"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
