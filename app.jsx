import { ColorPicker, TemperaturePicker, warmWhite } from "./components/ui/color-picker.jsx";
import { PowerButton } from "./components/ui/power-button.jsx";
import { Button } from "./components/ui/button.jsx";
import { watchUpdates } from "./updates.js";
import { discover } from "./discovery.js";
import { lampHostname, loadDevices, saveDevice, rememberCapabilities } from "./devices.js";
import { encode, request, capabilityName, hasDigitalMic } from "./wled.js";
import React, { useState, useEffect, useRef, useMemo } from "react";
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate, useParams } from "react-router";
import { createRoot } from "react-dom/client";
import { Icon, IconButton } from "./components/ui/icon.jsx";
import "./style.css";

import { availableEffects, otherEffects, effectUpdate } from "./effects.js";
import { EffectArt } from "./components/ui/effect-art.jsx";

const initial = { on: true, bri: 191, color: "#ba91ff", white: false };
function DeviceRow({ device, open, remember }) {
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
              <div><b>{name}</b><small>{host.slice(7)}</small></div>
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

function devicePath(host) {
  return "/devices/" + encodeURIComponent(host);
}

function DeviceDetails({ devices, remember, edit }) {
  const { host } = useParams();
  const device = devices.find(d => d.host === host);
  if (!device) return <Navigate to="/" replace />;
  return <Controller key={host} {...device} remember={remember} onSettings={() => edit(device)} />;
}

function DeviceList({ devices, remember, edit, open }) {
  return (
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
}

function App() {
  const [devices, update] = useState(() => loadDevices(localStorage));
  const navigate = useNavigate();
  const { pathname, state } = useLocation();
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
    if (updateReady && pathname === "/" && !editing) applyUpdate();
  }, [pathname, editing]);
  useEffect(() => {
    dialog.current?.close();
  }, [pathname]);
  useEffect(() => {
    if (editing) dialog.current.showModal();
  }, [editing]);
  function open(device) {
    navigate(devicePath(device.host), { state: { fromList: pathname === "/" } });
  }
  useEffect(() => {
    localStorage.devices = JSON.stringify(devices);
    localStorage.removeItem("host");
  }, [devices]);
  function remember(host, lc) {
    update((list) => rememberCapabilities(list, host, lc));
  }
  function store(list) {
    // Commit address changes with the router transition so the old route never sees a missing device.
    React.startTransition(() => update(list));
    dialog.current.close();
  }
  return (
    <>
      <Routes>
        <Route path="/" element={<DeviceList devices={devices} remember={remember} edit={edit} open={open} />} />
        <Route path="/devices/:host" element={<DeviceDetails devices={devices} remember={remember} edit={edit} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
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
                if (editing.host) {
                  const saved = next[devices.findIndex(d => d.host === editing.host)];
                  if (saved.host !== editing.host)
                    navigate(devicePath(saved.host), { replace: true, state });
                }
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
                  navigate("/", { replace: true });
                }} />
              </>
            )}
          </form>
        )}
      </dialog>
    </>
  );
}

function useLampList(host, path, liveAudio) {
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
  }, [host, path, liveAudio]);
  return list;
}

function EffectSettings({ host, effect, lamp, change, onClose }) {
  const { name, controls, colors, palette, defaults } = effect;
  const rgb = lamp.lc & 1;
  const palettes = useLampList(rgb && palette ? host : null, "pal", lamp.liveAudio);
  const settings = lamp.settings ?? {};
  const update = settings => change({ on: true, settings });
  function setColor(index, hex, white) {
    const col = [...(settings.col ?? [])];
    while (col.length <= index) col.push([0, 0, 0, 0]);
    col[index] = white ? [0, 0, 0, 255] : [...hex.slice(1).match(/../g).map(byte => parseInt(byte, 16)), 0];
    update({ col });
  }
  const dialog = useRef();
  useEffect(() => { dialog.current.showModal(); }, []);
  const basic = ({ key }) => key === "sx" || key === "ix";
  const advanced = controls.filter(control => !basic(control));
  const showPalette = palette && rgb && palettes?.length;
  function renderControl({ key, label, max }) {
    if (!max) return (
      <label key={key}>
        {label}
        <input type="checkbox" checked={settings[key] ?? defaults[key]}
          onChange={e => update({ [key]: e.target.checked })} />
      </label>
    );
    const value = settings[key] ?? defaults[key];
    return (
      <div key={key}>
        <div className="row">{label}<output>{value}</output></div>
        <input type="range" aria-label={label} min="0" max={max} value={value}
          style={{ "--pct": value * 100 / max + "%" }}
          onChange={e => update({ [key]: +e.target.value })} />
      </div>
    );
  }
  return (
    <dialog className="effectSettings" ref={dialog} aria-labelledby="effectTitle" onClose={onClose}>
      <h2 id="effectTitle">
        {name}
        <IconButton label="Close" icon="lucide:x" onClick={() => dialog.current.close()} />
      </h2>
      {controls.filter(basic).map(renderControl)}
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
      {(advanced.length > 0 || !!showPalette) && (
        <details className="advanced">
          <summary>Advanced settings</summary>
          {advanced.map(renderControl)}
          {!!showPalette && (
            <label>
              Palette
              <select value={settings.pal ?? defaults.pal} onChange={e => update({ pal: +e.target.value })}>
                {palettes.map((name, id) => typeof name === "string" &&
                  <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
          )}
        </details>
      )}
      {(controls.length > 0 || !!showPalette) && (
        <Button style="ghost" text="Reset to defaults" onClick={() => update(defaults)} />
      )}
    </dialog>
  );
}

function EffectList({ lamp, select, choices }) {
  const extras = [...choices].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="extraEffects">
      {extras.map(effect => (
        <button type="button" key={effect.fx}
          aria-pressed={lamp.fx === effect.fx}
          onClick={() => select(effect)}>
          {effect.name}
        </button>
      ))}
    </div>
  );
}

function Effects({ host, lamp, change, main, other, active }) {
  const [editing, edit] = useState(null);
  const customizable = active && (active.controls.length > 0 ||
    (!!(lamp.lc & 1) && (active.colors.length > 0 || active.palette)));
  useEffect(() => { edit(null); }, [lamp.fx]);
  function select(effect) {
    if (effect.fx !== lamp.fx) change(effectUpdate(effect, lamp));
    else if (customizable) edit(effect.fx);
  }
  if (!main.length) return null;
  return (
    <div className="effects" role="group" aria-label="Effects">
      <h2>
        <Icon name="lucide:layers" /> Effects
      </h2>
      {customizable && (
        <Button style="ghost" text={`Customize ${active.name}`} trailingIcon="lucide:settings-2"
          onClick={() => edit(active.fx)} />
      )}
      {active && editing === active.fx && (
        <EffectSettings host={host} lamp={lamp} change={change} effect={active}
          onClose={() => edit(null)} />
      )}
      <div className="effectOptions">
        {main.map(effect => (
          <button type="button" key={effect.fx}
            aria-pressed={lamp.fx === effect.fx}
            onClick={() => select(effect)}>
            <EffectArt fx={effect.fx} />
            <span>{effect.name}</span>
          </button>
        ))}
      </div>
      {other.length > 0 && (
        <details className="advanced">
          <summary>other ({other.length})</summary>
          <EffectList lamp={lamp} select={select} choices={other} />
        </details>
      )}
    </div>
  );
}

function Controller({ host, name, lc: cachedLc, remember, onSettings }) {
  const navigate = useNavigate();
  const { state } = useLocation();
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
  const [digitalMic, setDigitalMic] = useState(false);
  const checkMic = lamp.liveAudio === false && !lamp.audioSource && !digitalMic;
  useEffect(() => {
    if (!checkMic) return;
    const controller = new AbortController();
    fetch(host + "/json/cfg", {
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(4000)]),
      cache: "no-store",
    }).then(r => r.ok ? r.json() : null).then(config => {
      setDigitalMic(hasDigitalMic(config));
    }).catch(() => setDigitalMic(false));
    return () => controller.abort();
  }, [host, checkMic]);
  const hasLiveAudio = typeof lamp.liveAudio === "boolean" &&
    (lamp.audioSource ? lamp.audioSource === "I2S digital" : digitalMic);
  const main = availableEffects(lamp);
  const effectHost = main.length ? host : null;
  const names = useLampList(effectHost, "eff");
  const metadata = useLampList(effectHost, "fxdata");
  const strip = lamp.count > 1;
  const other = useMemo(() => otherEffects(names, metadata, strip), [names, metadata, strip]);
  const activeEffect = lamp.fx !== 0 && [...main, ...other].find(effect => effect.fx === lamp.fx);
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
      if (!Object.keys(pending.current).length) {
        // WLED can omit the source when audio is off or a write returns only state.
        set(prev => ({ ...current, audioSource: current.audioSource ?? prev.audioSource }));
      }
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
        <IconButton label="Back to devices" icon="lucide:arrow-left" onClick={() => state?.fromList ? navigate(-1) : navigate("/", { replace: true })} />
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
          {hasLiveAudio && (
            <button type="button" role="switch" aria-checked={lamp.liveAudio}
              onClick={() => change({ liveAudio: !lamp.liveAudio })}>
              Live audio
            </button>
          )}
          {tunable && (
            <TemperaturePicker cct={cct} kelvin={kelvin} ratio={ratio}
              onChange={cct => change({
                on: true, cct,
                ...(!activeEffect && rgb && hasWhite ? { white: true, color: warmWhite } : {}),
              })} />
          )}
          {rgb && (
            <ColorPicker title="Color" showSelection={lamp.fx === 0} value={color} hasWhite={hasWhite}
              onChange={(color, white) => change({
                color, white, on: true,
                ...(hasLiveAudio && lamp.liveAudio ? { liveAudio: false } : {}),
              })} />
          )}
        </article>
      </section>
      <Effects host={host} active={activeEffect} lamp={lamp} change={change} main={main} other={other} />
    </main>
  );
}
createRoot(document.getElementById("root")).render(<HashRouter><App /></HashRouter>);
if ("serviceWorker" in navigator)
  watchUpdates(navigator.serviceWorker, document, window, applyUpdate);
