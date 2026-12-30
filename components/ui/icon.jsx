import React from "react";

export function Icon({ name, size = 24 }) {
  const icon = __ICONS__[name];
  if (!icon) return null;
  return (
    <svg width={size} height={size} viewBox={icon.viewBox} aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: icon.body }} />
  );
}

export function IconButton({ label, icon, onClick, opensDialog = false }) {
  return (
    <button type="button" className="btn btn-ghost btn-icon" aria-label={label}
      aria-haspopup={opensDialog ? "dialog" : undefined} onClick={onClick}>
      <Icon name={icon} size={21} />
    </button>
  );
}
