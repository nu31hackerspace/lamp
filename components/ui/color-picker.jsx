import React from "react";
import { Icon } from "./icon.jsx";

export const warmWhite = "#ffcf89";
const swatches = [
  ["Warm white", warmWhite],
  ["Red", "#ff655e"],
  ["Orange", "#ff9c49"],
  ["Yellow", "#ffdc57"],
  ["Green", "#64e39c"],
  ["Cyan", "#51ccff"],
  ["Blue", "#648aff"],
  ["Lavender", "#ba91ff"],
  ["Pink", "#ff83c8"],
];

export function ColorPicker({ title, value, hasWhite, onChange }) {
  return (
    <>
      <div className="row">
        <Icon name="lucide:palette" />
        {title}
        <label title="Custom color">
          <Icon name="lucide:plus" size={16} />
          Custom
          <input
            aria-label={`Custom ${title.toLowerCase()}`}
            type="color"
            value={value}
            onChange={e => onChange(e.target.value, false)}
          />
        </label>
      </div>
      <div className="colors" role="group" aria-label={title}>
        {swatches.map(([name, color]) => {
          const white = color === warmWhite;
          if (white && !hasWhite) return null;
          return (
            <button type="button" key={color}
              title={white ? name : color}
              aria-label={name}
              aria-pressed={value === color}
              style={{ background: color }}
              onClick={() => onChange(color, white)}
            >
              {value === color && <Icon name="lucide:check" size={17} />}
            </button>
          );
        })}
      </div>
    </>
  );
}
