import { ColorPicker, warmWhite } from "./components/ui/color-picker.jsx";
import { PowerButton } from "./components/ui/power-button.jsx";
import { Button } from "./components/ui/button.jsx";
import { watchUpdates } from "./updates.js";
import { discover } from "./discovery.js";
import { lampHostname, loadDevices, saveDevice, rememberCapabilities } from "./devices.js";
import { encode, request, capabilityName } from "./wled.js";
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Icon, IconButton } from "./components/ui/icon.jsx";
import "./style.css";

import { effectControls, availableEffects, effectUpdate, supportsEffects } from "./effects.js";
import { EffectArt } from "./components/ui/effect-art.jsx";

const initial = { on: true, bri: 191, color: "#ba91ff", white: false };
function DeviceRow({ device, open, remember }) {
  const type = capabilityName(device.lc);
  const [status, setStatus] = useState("Checking…");
  const [pending, setPending] = useState(false);
  const revision = useRef(0);
  const writing = useRef(false);
  const on = status === "On";
  const ready = on || status === "Off";

  async function sync(patch = {}) {
    if (writing.current) return;
    const id = ++revision.current;
    if ("on" in patch) {
      writing.current = true;
      setPending(true);
    }
    try {
      const state = await request(device.host, patch, warmWhite, device.lc);
      if (id !== revision.current) return;
      remember(device.host, state.lc);
      setStatus(state.on ? "On" : "Off");
    } catch {
      if (id === revision.current) setStatus("Offline");
    } finally {
      if (id === revision.current && writing.current) {
        writing.current = false;
        setPending(false);
      }
    }
  }
  useEffect(() => {
    sync();
    const timer = setInterval(() => {
      if (!document.hidden) sync();
    }, 15000);
    return () => {
      revision.current++;
      clearInterval(timer);
    };
  }, [device.host]);
  return (
    <li>
      <button type="button" className="device" onClick={() => open(device)}>
        <i className={on ? "lit" : ""}>
          <Icon name="lucide:lightbulb" />
        </i>
        <div>
          <b>{device.name}</b>
          <small>{device.host.replace(/^http:\/\//, "")}</small>
          <small>{type}</small>
        </div>
        {(pending || !ready) && <small>{pending ? "Updating…" : status}</small>}
      </button>
      <PowerButton
        label={`Power for ${device.name}`}
        on={on}
        disabled={pending || !ready}
        onToggle={() => sync({ on: !on })}
      />
    </li>
  );
}
function Scan({ devices, edit }) {
  const [scan, setScan] = useState(null);
  const task = useRef();
  useEffect(() => () => task.current?.abort(), []);
  async function start() {
    if (scan?.busy) {
      task.current.abort();
      setScan(null);
      return;
    }
    const controller = new AbortController();
    task.current = controller;
    setScan({ busy: true });
    const data = await discover(devices, controller.signal);
    if (!controller.signal.aborted) setScan(data);
  }
  const results = scan?.results?.filter(d => !devices.some(saved => saved.host === d.host));
  return (
    <>
      <div className="scan">
        <Button style="ghost" trailingIcon="lucide:wifi" onClick={start}
          text={scan?.busy ? "Cancel scan" : scan ? "Scan again" : "Scan for WLED devices"} />
      </div>
      <div role="status" className="scanMessage">
        {scan?.busy ? "Looking for lamps on your Wi-Fi…" :
          results?.length ? "Found on your network" :
          scan?.reachable ? "No new lamps found. Check WLED node discovery or add an IP manually." :
          scan ? "No lamps responded. Check Wi-Fi and local network access, or add an IP manually." : null}
      </div>
      {!!results?.length && <ul>
        {results.map(({ host, name, lc }) => (
          <li key={host}>
            <button type="button" className="device" onClick={() => edit({ suggested: host, name, lc })}>
              <i><Icon name="lucide:lightbulb" /></i>
              <div><b>{name}</b><small>{host.slice(7)} · {capabilityName(lc)}</small></div>
              Add <Icon name="lucide:plus" size={20} />
            </button>
          </li>
        ))}
      </ul>}
    </>
  );
}

let updateReady = false;
function applyUpdate() {
  updateReady = true;
  if (document.querySelector(".devices") && !document.querySelector("dialog[open]"))
    location.reload();
}

function App() {
  const [devices, update] = useState(() => loadDevices(localStorage));
  const [selected, select] = useState(null);
  const [editing, edit] = useState(null);
  const dialog = useRef();
  useEffect(() => {
    const url = new URL(location.href);
    if (!url.searchParams.has("add_lamp")) return;
    const hostname = lampHostname(url.searchParams.get("add_lamp"));
    url.searchParams.delete("add_lamp");
    history.replaceState(history.state, "", url);
    if (!hostname) {
      alert("Invalid lamp address. Use a hostname like wled-42.local.");
      return;
    }
    const saved = devices.find(device => device.host === "http://" + hostname);
    if (saved) open(saved);
    else edit({ suggested: hostname });
  }, []);
  useEffect(() => {
    if (updateReady && !selected && !editing) applyUpdate();
  }, [selected, editing]);
  useEffect(() => {
    const back = () => {
      dialog.current?.close();
      select(null);
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);
  useEffect(() => {
    if (editing) dialog.current.showModal();
  }, [editing]);
  function open(device) {
    history.pushState({ lamp: true }, "");
    select(device);
  }
  useEffect(() => {
    localStorage.devices = JSON.stringify(devices);
    localStorage.removeItem("host");
  }, [devices]);
  function remember(host, lc) {
    update((list) => rememberCapabilities(list, host, lc));
  }
  function store(list) {
    update(list);
    dialog.current.close();
  }
  const page = selected ? (
    <Controller key={selected.host} {...selected} remember={remember} onSettings={() => edit(selected)} />
  ) : (
    <main className="devices">
      <header>
        <strong>
          <img src="192.png" alt="" />
          LAMP_NU31
        </strong>
      </header>
      <h1>WLED devices</h1>
      {devices.length ? (
        <ul>
          {devices.map((d) => (
            <DeviceRow key={d.host} device={d} remember={remember} open={open} />
          ))}
        </ul>
      ) : (
        <div className="empty">
          <i className="lit">
            <Icon name="lucide:lightbulb" size={46} />
          </i>
          <h2>Add your first lamp</h2>
          <p>
            Connect to the same Wi-Fi as your lamp, then scan or enter its IP address.
          </p>
        </div>
      )}
      <Scan devices={devices} edit={edit} />
      <details className="advanced">
        <summary>Advanced</summary>
        <Button text="Enter IP manually" trailingIcon="lucide:plus" onClick={() => edit({})} />
      </details>
      <small className="appVersion">LAMP_NU31 v{__APP_VERSION__}</small>
    </main>
  );
  return (
    <>
      {page}
      <dialog aria-label={editing?.host ? "Device settings" : "Add device"} ref={dialog} onClose={() => edit(null)}>
        {editing && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const { device, nickname } = e.currentTarget.elements;
              try {
                const next = saveDevice(
                    devices,
                    editing.host,
                    nickname.value,
                    device.value,
                );
                if (editing.host) select(next[devices.findIndex(d => d.host === editing.host)]);
                store(editing.suggested
                  ? rememberCapabilities(next, editing.suggested, editing.lc)
                  : next);
              } catch (err) {
                device.setCustomValidity(
                  err.name === "TypeError"
                    ? "Enter a valid IP or hostname"
                    : err.message,
                );
                device.reportValidity();
              }
            }}
          >
            <div className="row">
              {editing.host ? "Device settings" : "Add device"}
              <IconButton label="Close" icon="lucide:x" onClick={() => dialog.current.close()} />
            </div>
            <p>Device name</p>
            <input
              name="nickname"
              aria-label="Device name"
              maxLength={40}
              placeholder="Bedroom"
              defaultValue={editing.name}
            />
            <p>WLED address</p>
            <input
              name="device"
              aria-label="WLED address"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="wled.local"
              defaultValue={editing.host ?? editing.suggested}
              required
              onInput={(e) => e.target.setCustomValidity("")}
            />
            <Button submit text={editing.host ? "Save changes" : "Add device"} />
            {editing.host && (
              <>
                <a className="wledSettings" href={editing.host + "/settings"}
                  target="_blank" rel="noopener noreferrer">
                  Open WLED settings <Icon name="lucide:external-link" size={16} />
                </a>
                <Button text="Remove device" style="danger" onClick={() => {
                  if (!confirm("Remove " + editing.name + " from this app?")) return;
                  store(devices.filter((d) => d.host !== editing.host));
                  history.back();
                }} />
              </>
            )}
          </form>
        )}
      </dialog>
    </>
  );
}

function useLampList(host, path) {
  const [list, setList] = useState(null);
  useEffect(() => {
    if (!host) return;
    const controller = new AbortController();
    fetch(host + "/json/" + path, {
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(4000)]),
      cache: "no-store",
    }).then(r => r.ok ? r.json() : null).then(values => {
      setList(Array.isArray(values) ? values : []);
    }).catch(() => {
      if (!controller.signal.aborted) setList([]);
    });
    return () => controller.abort();
  }, [host, path]);
  return list;
}

function EffectSettings({ host, name, metadata, lamp, change }) {
  const { controls, colors, palette } = effectControls(metadata);
  const rgb = lamp.lc & 1;
  const palettes = useLampList(rgb && palette ? host : null, "pal");
  const settings = lamp.settings ?? {};
  const update = settings => change({ on: true, settings });
  function setColor(index, hex, white) {
    const col = [...(settings.col ?? [])];
    while (col.length <= index) col.push([0, 0, 0, 0]);
    col[index] = white ? [0, 0, 0, 255] : [...hex.slice(1).match(/../g).map(byte => parseInt(byte, 16)), 0];
    update({ col });
  }
  return (
    <div className="effectSettings">
      <h3>{name}</h3>
      {!metadata && <small>{metadata === null ? "Loading effect settings…" : "Effect settings unavailable"}</small>}
      {controls.map(({ key, label, max }) => {
        if (!max) return (
          <label key={key}>
            {label}
            <input type="checkbox" checked={!!settings[key]}
              onChange={e => update({ [key]: e.target.checked })} />
          </label>
        );
        const value = settings[key] ?? 0;
        return (
          <div key={key}>
            <div className="row">{label}<output>{value}</output></div>
            <input type="range" aria-label={label} min="0" max={max} value={value}
              style={{ "--pct": value * 100 / max + "%" }}
              onChange={e => update({ [key]: +e.target.value })} />
          </div>
        );
      })}
      {!!rgb && colors.map(({ index, label }) => {
        const channels = settings.col?.[index] ?? [0, 0, 0];
        const hex = "#" + channels.slice(0, 3).map(v => v.toString(16).padStart(2, "0")).join("");
        return (
          <ColorPicker key={index} title={label}
            value={channels[3] ? warmWhite : hex}
            hasWhite={!!(lamp.lc & 2)}
            onChange={(color, white) => setColor(index, color, white)} />
        );
      })}
      {palette && !!rgb && !!palettes?.length && (
        <label>
          Palette
          <select value={settings.pal ?? 0} onChange={e => update({ pal: +e.target.value })}>
            {palettes.map((name, id) => typeof name === "string" &&
              <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
      )}
    </div>
  );
}

function Effects({ lamp, change, choices }) {
  if (!choices.length) return null;
  const extras = choices.filter(effect => !effect.art);
  return (
    <div className="effects" role="group" aria-label="Effects">
      <h2><Icon name="lucide:layers" /> Effects</h2>
      <div className="effectOptions">
        {choices.filter(effect => effect.art).map(effect => (
          <button type="button" key={effect.art}
            aria-pressed={lamp.fx === effect.fx}
            onClick={() => change(effectUpdate(effect, lamp))}>
            <EffectArt art={effect.art} />
            <span>{effect.name}</span>
          </button>
        ))}
      </div>
      {extras.length > 0 && (
        <div className="extraEffects">
          <h3>More effects to try</h3>
          {extras.map(effect => (
            <button type="button" key={effect.fx}
              aria-pressed={lamp.fx === effect.fx}
              onClick={() => change(effectUpdate(effect, lamp))}>
              {effect.fx} · {effect.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Controller({ host, name, lc: cachedLc, remember, onSettings }) {
  const [lamp, set] = useState({ ...initial, lc: cachedLc }),
    [status, report] = useState("Connecting");
  const pending = useRef({}),
    busy = useRef(false),
    timer = useRef(),
    generation = useRef(0);
  const { color, bri, on, white, cct = 127 } = lamp;
  const lc = lamp.lc;
  const rgb = !!(lc & 1),
    hasWhite = !!(lc & 2),
    tunable = !!(lc & 4);
  const effectHost = supportsEffects(lamp) ? host : null;
  const supported = useLampList(effectHost, "eff");
  const metadata = useLampList(effectHost, "fxdata");
  const choices = availableEffects(lamp, supported, metadata);
  const activeEffect = lamp.fx && choices.find(effect => effect.fx === lamp.fx);
  const kelvin = cct >= 1000;
  const ratio = kelvin ? (cct - 1000) / 15000 : cct / 255;
  const light =
    tunable && (!rgb || white)
      ? `color-mix(in srgb, #ffbb67, #d4ecff ${ratio * 100}%)`
      : rgb
        ? color
        : "#fff1da";
  const lastLc = useRef(cachedLc), lastCount = useRef();
  async function sync() {
    if (busy.current) return;
    const id = generation.current;
    busy.current = true;
    const patch = pending.current;
    pending.current = {};
    try {
      const send = () => request(host, patch, warmWhite, lastLc.current, lastCount.current);
      let current = await send();
      const fx = patch.seg?.[0].fx;
      if (id === generation.current && fx !== undefined && current.fx !== fx &&
          pending.current.seg?.[0].fx === undefined) {
        current = await send();
        if (current.fx !== fx) throw Error();
      }
      if (id !== generation.current) return;
      lastLc.current = current.lc;
      lastCount.current = current.count;
      remember(host, current.lc);
      if (!Object.keys(pending.current).length) set(current);
      report("Connected");
    } catch {
      if (id === generation.current) {
        report("Disconnected");
      }
    } finally {
      if (id === generation.current) {
        busy.current = false;
        if (Object.keys(pending.current).length) sync();
      }
    }
  }
  useEffect(() => {
    sync();
    const poll = setInterval(() => {
      if (!document.hidden) sync();
    }, 6000);
    return () => {
      clearInterval(poll);
      clearTimeout(timer.current);
      generation.current++;
      busy.current = false;
      pending.current = {};
    };
  }, [host]);
  function change(update) {
    const patch = encode(update);
    const segment = patch.seg?.[0];
    const settings = { ...lamp.settings, ...update.settings };
    if (segment?.col) settings.col = segment.col;
    if (segment?.pal !== undefined) settings.pal = segment.pal;
    set({ ...lamp, ...update, settings, fx: segment?.fx ?? lamp.fx });
    if (patch.seg && pending.current.seg)
      Object.assign(patch.seg[0], {
        ...pending.current.seg[0],
        ...patch.seg[0],
      });
    Object.assign(pending.current, patch);
    clearTimeout(timer.current);
    if (patch.seg?.[0].fx !== undefined) sync();
    else timer.current = setTimeout(sync, 90);
  }
  return (
    <main
      style={{
        "--light": on ? light : "#797681",
        "--level": on ? 0.22 + (0.78 * bri) / 255 : 0,
      }}
    >
      <header>
        <IconButton label="Back to devices" icon="lucide:arrow-left" onClick={() => history.back()} />
        <strong>LAMP_NU31</strong>
        <span className="status" role="status">
          <Icon name="lucide:wifi" size={16} />
          {status}
        </span>
        <IconButton label="Device settings" icon="lucide:settings-2" opensDialog onClick={onSettings} />
      </header>
      <section>
        <div className="stage">
          <div className="glow" />
          <div className="base" />
          <div className="shade" />
          <div className="top" />
        </div>
        <article>
          <div className="row">
            <div style={{ minWidth: 0 }}>
              <h1>{name}</h1>
              <small className="type">{capabilityName(lc)}</small>
            </div>
            <PowerButton on={on} onToggle={() => change({ on: !on })} />
          </div>
          <div className="row">
            <Icon name="lucide:sun" />
            Brightness<output>{Math.round(bri / 2.55)}%</output>
          </div>
          <input
            aria-label="Brightness"
            type="range"
            min="1"
            max="255"
            value={bri}
            style={{ "--pct": bri / 2.55 + "%" }}
            onChange={(e) => change({ bri: +e.target.value, on: true })}
          />
          {tunable && (
            <>
              <div className="row">
                <Icon name="lucide:sun" />
                Temperature
                {kelvin && <output>{cct} K</output>}
              </div>
              <input
                className="temperature"
                aria-label="White temperature"
                type="range"
                min={kelvin ? 1000 : 0}
                max={kelvin ? 16000 : 255}
                value={cct}
                onChange={(e) =>
                  change({
                    on: true,
                    cct: +e.target.value,
                    ...(!activeEffect && rgb && hasWhite
                      ? { white: true, color: warmWhite }
                      : {}),
                  })
                }
              />
              <div className="ends">
                <small>Warm</small>
                <small>Cool</small>
              </div>
            </>
          )}
          {activeEffect ? (
            <EffectSettings host={host} lamp={lamp} change={change}
              name={activeEffect.name}
              metadata={metadata === null ? null : metadata[lamp.fx]} />
          ) : rgb && (
            <ColorPicker title="Color" value={color} hasWhite={hasWhite}
              onChange={(color, white) => change({ color, white, on: true })} />
          )}
        </article>
      </section>
      <Effects lamp={lamp} change={change} choices={choices} />
    </main>
  );
}
createRoot(document.getElementById("root")).render(<App />);
if ("serviceWorker" in navigator)
  watchUpdates(navigator.serviceWorker, document, window, applyUpdate);
