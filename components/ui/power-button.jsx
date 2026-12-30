import React from "react";
import { Power } from "lucide-react";

export function PowerButton({ on, onToggle, label = "Power", disabled = false }) {
  return (
    <button
      type="button"
      className="power"
      aria-label={label}
      disabled={disabled}
      aria-pressed={on}
      onClick={onToggle}
    >
      <Power size={26} aria-hidden="true" />
    </button>
  );
}
