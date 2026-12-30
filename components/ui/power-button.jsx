import React from "react";
import { Icon } from "./icon.jsx";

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
      <Icon name="lucide:power" size={26} />
    </button>
  );
}
