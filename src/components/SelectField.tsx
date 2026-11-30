"use client";

import * as Select from "@radix-ui/react-select";

export interface SelectOption {
  value: string;
  label: string;
}

export function SelectField({
  value,
  onValueChange,
  options,
  ariaLabel,
  placeholder,
  className = "",
  size = "md",
}: {
  value: string;
  onValueChange: (val: string) => void;
  options: SelectOption[];
  ariaLabel?: string;
  placeholder?: string;
  className?: string;
  size?: "sm" | "md";
}) {
  const heightClass = size === "sm" ? "h-8 px-2.5 text-[12px]" : "h-9 px-3 text-[13px]";

  return (
    <Select.Root value={value} onValueChange={onValueChange}>
      <Select.Trigger
        aria-label={ariaLabel}
        className={`inline-flex items-center justify-between gap-2 rounded-xl border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-medium shadow-xs hover:bg-light-surface-elevated/70 dark:hover:bg-dark-surface-elevated/70 focus:outline-none focus:ring-2 focus:ring-baton-amber/35 transition-colors ${heightClass} ${className}`}
      >
        <Select.Value placeholder={placeholder} />
        <Select.Icon className="text-light-on-surface-tertiary dark:text-dark-on-surface-tertiary shrink-0">
          <svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="M4.5 6.5L8 10l3.5-3.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Select.Icon>
      </Select.Trigger>

      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={6}
          className="z-[90] min-w-[var(--radix-select-trigger-width)] max-h-64 overflow-hidden rounded-2xl border border-light-border dark:border-dark-border bg-white dark:bg-[#181A1E] shadow-2xl p-1.5 animate-modal-pop"
        >
          <Select.Viewport className="flex flex-col gap-0.5 overscroll-contain">
            {options.map((opt) => (
              <Select.Item
                key={opt.value}
                value={opt.value}
                className="relative flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-[13px] text-light-on-surface dark:text-dark-on-surface cursor-pointer select-none outline-none data-[highlighted]:bg-light-surface-elevated dark:data-[highlighted]:bg-dark-surface-elevated data-[state=checked]:font-medium data-[state=checked]:text-baton-amber-light dark:data-[state=checked]:text-baton-amber transition-colors"
              >
                <Select.ItemText>{opt.label}</Select.ItemText>
                <Select.ItemIndicator className="shrink-0 text-baton-amber-light dark:text-baton-amber">
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                  >
                    <path d="M3.5 8.5l3 3 6-6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}

