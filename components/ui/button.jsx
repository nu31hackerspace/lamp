// Adapted from nu31hackerspace/prismo, client/src/components/ui/button.tsx.
// Copyright (c) 2026 NU 31 Hacker Space. See PRISMO-LICENSE.
import { cva } from "class-variance-authority";
import React from "react";
import { Icon } from "./icon.jsx";

const buttonVariants = cva("btn", {
  variants: {
    style: {
      primary: "btn-primary",
      ghost: "btn-ghost",
      option: "btn-ghost",
      selected: "btn-ghost btn-selected",
      danger: "btn-ghost btn-danger",
    },
  },
  defaultVariants: { style: "primary" },
});

export function Button({ text, style, trailingIcon, onClick, disabled, submit = false }) {
  const isOption = style === "option" || style === "selected";
  return (
    <button
      type={submit ? "submit" : "button"}
      className={buttonVariants({ style })}
      onClick={onClick}
      disabled={disabled}
      aria-pressed={isOption ? style === "selected" : undefined}
    >
      {String(text)}
      {trailingIcon && <Icon name={trailingIcon} size={19} />}
    </button>
  );
}
