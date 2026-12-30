import { icons } from "@iconify-json/lucide";
import { getIconData, iconToSVG } from "@iconify/utils";

// Resolve the offline Iconify subset at build time, outside the browser bundle.
const names = [
  "settings-2", "external-link", "arrow-left", "lightbulb", "sun", "palette",
  "check", "wifi", "x", "layers", "flame", "flame-kindling", "waves",
  "heart-pulse", "audio-lines", "plus", "power",
];

export const iconData = Object.fromEntries(names.map(name => {
  const data = getIconData(icons, name);
  if (!data) throw Error("Unknown Lucide icon: " + name);
  const { attributes, body } = iconToSVG(data, { height: "auto" });
  return ["lucide:" + name, { viewBox: attributes.viewBox, body }];
}));
