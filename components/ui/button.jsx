// Adapted from nu31hackerspace/prismo, client/src/components/ui/button.tsx.
// Copyright (c) 2026 NU 31 Hacker Space. See PRISMO-LICENSE.
import { cva } from "class-variance-authority";
import React from "react";

export const buttonVariants = cva("btn", {
  variants: {
    variant: {
      primary: "btn-primary",
      ghost: "btn-ghost",
      custom: "btn-custom",
    },
    size: { sm: "btn-sm", md: "btn-md" },
    iconOnly: { true: "btn-icon" },
  },
  defaultVariants: { variant: "primary", size: "md", iconOnly: false },
});

export function Button({ variant, size, icon, className, children, type = "button", ...props }) {
  const iconOnly = icon !== undefined && children === undefined;
  const classes = buttonVariants({ variant, size, iconOnly, className });

  return (
    <button type={type} className={classes} {...props}>
      {icon}
      {children}
    </button>
  );
}
