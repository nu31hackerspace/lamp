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

function Swatch({ name, color, title = name, selected, onClick }) {
  return (
    <button type="button" title={title} aria-label={name} aria-pressed={selected}
      style={{ background: color }} onClick={onClick}>
      {selected && <Icon name="lucide:check" size={17} />}
    </button>
  );
}

const temperatures = [
  "#ffbd45", "#ffcc68", "#ffda89", "#ffe5aa", "#ffedc4",
  "#fff4db", "#fff9eb", "#ffffff", "#e2efff",
];

export function TemperaturePicker({ cct, kelvin, ratio, onChange }) {
  const steps = temperatures.length - 1;
  return (
    <>
      <div className="row">
        <Icon name="lucide:sun" />
        Temperature
        {kelvin && <output>{cct} K</output>}
      </div>
      <div className="colors" role="group" aria-label="White temperature">
        {temperatures.map((color, index) => {
          const value = Math.round(kelvin ? 1000 + 15000 * index / steps : 255 * index / steps);
          const name = kelvin ? `${value} K` : `${100 * index / steps}% cool`;
          return (
            <Swatch key={color} name={name} color={color}
              selected={Math.round(ratio * steps) === index} onClick={() => onChange(value)} />
          );
        })}
      </div>
      <div className="ends">
        <small>Warm</small>
        <small>Cool</small>
      </div>
    </>
  );
}

export function ColorPicker({ title, value, hasWhite, showSelection = true, onChange }) {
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
            <Swatch key={color} name={name} color={color} title={white ? name : color}
              selected={showSelection && value === color} onClick={() => onChange(color, white)} />
          );
        })}
      </div>
    </>
  );
}
