export function lampHostname(value) {
  if (!value || value.length > 253) return null;
  const labels = value.split(".");
  if (labels.length < 2 || !/^[a-z]/i.test(labels.at(-1))) return null;
  return labels.every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))
    ? value.toLowerCase() : null;
}

export function loadDevices(storage) {
  return storage.devices
    ? JSON.parse(storage.devices)
    : storage.host ? [{ name: "My lamp", host: storage.host }] : [];
}

export function rememberCapabilities(devices, host, lc) {
  if (!Number.isInteger(lc) || lc < 0 || lc > 255) return devices;
  const device = devices.find((d) => d.host === host);
  if (!device || device.lc === lc) return devices;
  return devices.map((d) => d === device ? { ...d, lc } : d);
}
export function saveDevice(devices, original, name, input) {
  const value = input.trim();
  const url = new URL(value.includes("://") ? value : "http://" + value);
  if (
    !/^https?:$/.test(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  )
    throw Error("Enter a WLED IP or hostname");
  const host = url.origin;
  if (devices.some((d) => d.host === host && host !== original))
    throw Error("This device is already saved");
  const device = {
    ...(host === original ? devices.find((d) => d.host === original) : {}),
    name: name.trim() || url.hostname,
    host,
  };
  return original
    ? devices.map((d) => (d.host === original ? device : d))
    : [...devices, device];
}
