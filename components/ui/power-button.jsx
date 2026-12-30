import React from "react";
import { Power } from "lucide-react";

export function PowerButton({ on, onToggle }) {
  return (
    <button
      type="button"
      className="power"
      aria-label="Power"
      aria-pressed={on}
      onClick={onToggle}
    >
      <Power size={26} aria-hidden="true" />
    </button>
  );
}
