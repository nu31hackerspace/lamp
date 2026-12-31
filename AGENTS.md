# LAMP UI checks

## Rounded controls

- Keep the corner radius on the interactive element. Clip artwork to that shape and give full-size overlays `border-radius: inherit` and `pointer-events: none`.
- Draw hover and selection borders inside the same rounded shape. Avoid offset outlines for selection and brightness filters on the entire control. Keep keyboard focus clearly visible and distinct from selection.
- Limit hover feedback to fine pointers with hover support. Touch taps must not leave a hover state behind.
- When changing rounded controls, build the app and check it at http://localhost:4173/ on desktop and mobile widths. Use simulated WLED responses for device actions. Inspect all four corners of selected and unselected controls at rest, on hover, and with keyboard focus. Move the pointer across the curved edge and test touch input. Check for gaps, square corners, clipping, and layout shifts before shipping.
