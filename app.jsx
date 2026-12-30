import { PowerButton } from "./components/ui/power-button.jsx";
import { Button } from "./components/ui/button.jsx";
import { watchUpdates } from "./updates.js";
import { discover } from "./discovery.js";
import { loadDevices, saveDevice, rememberCapabilities } from "./devices.js";
import { encode, request, singleWhiteOutput, capabilityName } from "./wled.js";
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Settings2,
  ExternalLink,
  ArrowLeft,
  Lightbulb,
  Sun,
  Palette,
  Check,
  Wifi,
  X,
  Layers,
  Flame,
  FlameKindling,
  Waves,
  HeartPulse,
  AudioLines,
  Plus,
} from "lucide-react";
import "./style.css";

const scenes = [
  ["Sunset", "#ff7747", 70, "#743777", "#ffa35c", "#542443"],
  ["Ocean", "#37baff", 80, "#10408e", "#68ebed", "#07436b"],
  ["Forest", "#55dd92", 55, "#105553", "#98dd9e", "#113e38"],
  ["Moonlight", "#a578ff", 30, "#37206f", "#c38bfd", "#312057"],
];
const colors = [
  "#ffcf89",
  "#ff655e",
  "#ff9c49",
  "#ffdc57",
  "#64e39c",
  "#51ccff",
  "#648aff",
  "#ba91ff",
  "#ff83c8",
];
const initial = { on: true, bri: 191, color: colors[7], white: false };
function Landscape({ i }) {
  const [, , , top, bottom, ink] = scenes[i];
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 240 120"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={"sky" + i} x2="0" y2="1">
          <stop stopColor={top} />
          <stop offset=".72" stopColor={bottom} />
        </linearGradient>
      </defs>
      <rect width="240" height="120" fill={"url(#sky" + i + ")"} />
      {i !== 2 && (
        <circle
          cx={i === 3 ? 170 : 145}
          cy={i === 3 ? 34 : 57}
          r={i === 3 ? 13 : 21}
          fill={i === 0 ? "#ffdf98" : "#efffff"}
          opacity={i === 1 ? 0.48 : 1}
        />
      )}
      {i === 3 &&
        Array.from({ length: 38 }, (_, j) => (
          <circle
            key={j}
            cx={(j * 67) % 240}
            cy={(j * j * 17) % 65}
            r=".8"
            fill="white"
          />
        ))}
      {[0, 1, 2].map((j) => (
        <g
          key={j}
          fill={ink}
          opacity={0.38 + j * 0.28}
          transform={"translate(0 " + j * 15 + ")"}
        >
          <path
            d={
              i === 1
                ? "M0 52 Q50 35 104 57 T240 43 V130 H0Z"
                : j === 1
                  ? "M0 66 L53 54 93 63 170 35 193 43 240 19V130H0Z"
                  : "M0 30 L29 43 56 37 110 65 152 70 209 47 240 55 V130 H0Z"
            }
          />
          {i === 2 &&
            Array.from({ length: 38 }, (_, k) => (
              <path
                key={k}
                transform={
                  "translate(" +
                  k * 7 +
                  " " +
                  (49 + 20 * Math.sin(k * 0.13 + j)) +
                  ") scale(" +
                  (0.5 + ((k * 13) % 11) / 10) +
                  ")"
                }
                d="M0 -26L-5 -12H-3L-8 0H-5L-11 14H11L5 0H8L3 -12H5Z"
              />
            ))}
        </g>
      ))}
    </svg>
  );
}
function DeviceRow({ device, open, remember }) {
  const type = capabilityName(device.lc);
  const [status, setStatus] = useState("Checking…");
  const [pending, setPending] = useState(false);
  const revision = useRef(0);
  const writing = useRef(false);
  const on = status === "On";

  async function sync(patch = {}) {
    if (writing.current) return;
    const id = ++revision.current;
    if ("on" in patch) {
      writing.current = true;
      setPending(true);
    }
    try {
      const state = await request(device.host, patch, colors[0], device.lc);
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
      <Button variant="ghost" className="device" onClick={() => open(device)}>
        <i className={on ? "lit" : ""}>
          <Lightbulb />
        </i>
        <div>
          <b>{device.name}</b>
          <small>{device.host.replace(/^http:\/\//, "")}</small>
          <small>{type}</small>
        </div>
        <small>{pending ? "Updating…" : status}</small>
      </Button>
      <PowerButton
        label={`Power for ${device.name}`}
        on={on}
        disabled={pending || (!on && status !== "Off")}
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
      <Button variant="ghost" className="scan" onClick={start}>
        <Wifi size={19} />
        {scan?.busy ? "Cancel scan" : scan ? "Scan again" : "Scan for WLED devices"}
      </Button>
      <div role="status" className="scanMessage">
        {scan?.busy ? "Looking for lamps on your Wi-Fi…" :
          results?.length ? "Found on your network" :
          scan?.reachable ? "No new lamps found. Check WLED node discovery or add an IP manually." :
          scan ? "No lamps responded. Check Wi-Fi and local network access, or add an IP manually." : null}
      </div>
      {!!results?.length && <ul>
        {results.map(({ host, name, lc }) => (
          <li key={host}>
            <Button variant="ghost" className="device" onClick={() => edit({ suggested: host, name, lc })}>
              <i><Lightbulb /></i>
              <div><b>{name}</b><small>{host.slice(7)} · {capabilityName(lc)}</small></div>
              <Plus size={20} /> Add
            </Button>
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
            <Lightbulb size={46} />
          </i>
          <h2>Add your first lamp</h2>
          <p>
            Connect to the same Wi-Fi as your lamp, then scan or enter its IP address.
          </p>
        </div>
      )}
      <details className="advanced setup">
        <summary>Set up a new WLED controller</summary>
        <p>1. In Wi-Fi settings, join <b>WLED-AP</b> with password <b>wled1234</b>. Stay connected even if there’s no internet.</p>
        <p>2. Choose <b>WiFi Setup</b> on the welcome page. If it doesn’t appear, open{" "}
          <a href="http://4.3.2.1/" target="_blank" rel="noopener noreferrer">WLED at 4.3.2.1</a>{" "}
          while connected to WLED-AP and choose Config → WiFi Setup.
        </p>
        <p>3. Enter your home Wi-Fi name and password in WLED. Select <b>Save &amp; Connect</b>.</p>
        <p>4. Rejoin your home Wi-Fi, return here and scan below. If the lamp isn’t listed, find its IP in your router and use Advanced.</p>
      </details>
      <Scan devices={devices} edit={edit} />
      <details className="advanced">
        <summary>Advanced</summary>
        <Button className="add" onClick={() => edit({})}>
          <Plus size={20} />
          Enter IP manually
        </Button>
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
              <Button variant="ghost" size="sm"
                aria-label="Close"
                onClick={() => dialog.current.close()}
                icon={<X />}
              />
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
            <Button type="submit">
              {editing.host ? "Save changes" : "Add device"}
            </Button>
            {editing.host && (
              <>
                <a className="wledSettings" href={editing.host + "/settings"}
                  target="_blank" rel="noopener noreferrer">
                  Open WLED settings <ExternalLink size={16} aria-hidden="true" />
                </a>
                <Button variant="ghost" className="remove" onClick={() => {
                  if (!confirm("Remove " + editing.name + " from this app?")) return;
                  store(devices.filter((d) => d.host !== editing.host));
                  history.back();
                }}>
                  Remove device
                </Button>
              </>
            )}
          </form>
        )}
      </dialog>
    </>
  );
}

const whiteEffects = [
  [0, "Solid color", Sun],
  [88, "Candle", Flame],
  [12, "Fade", Waves],
  [45, "Fire flicker", FlameKindling],
  [100, "Heartbeat", HeartPulse],
  [130, "Juggles", AudioLines],
];

function WhiteEffects({ lamp, change, host }) {
  const [supported, setSupported] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch(host + "/json/eff", {
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(4000)]),
      cache: "no-store",
    }).then(r => r.ok ? r.json() : null).then(names => {
      if (Array.isArray(names)) setSupported(names);
    }).catch(() => {
      // Older firmware can still use the standard WLED effect IDs.
    });
    return () => controller.abort();
  }, [host]);
  return (
    <div className="effects" role="group" aria-label="Effects">
      <h2><Layers /> Effects</h2>
      <div className="effectOptions">
        {whiteEffects.map(([id, name, Icon]) => {
          const selected = lamp.fx === id;
          const unavailable = id !== 0 && supported &&
            supported[id]?.replace(/^[^a-z]+/i, "").trim().toLowerCase() !== name.toLowerCase();
          return (
            <Button
              key={id}
              size="sm"
              variant="ghost"
              icon={<Icon size={21} aria-hidden="true" />}
              aria-pressed={selected}
              disabled={unavailable}
              title={unavailable ? "Unavailable on this firmware" : undefined}
              onClick={() => change({ on: true, fx: id })}>
              {name}
            </Button>
          );
        })}
      </div>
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
      const current = await request(host, patch, colors[0], lastLc.current, lastCount.current);
      if (id !== generation.current) return;
      lastLc.current = current.lc;
      lastCount.current = current.count;
      remember(host, current.lc);
      if (!Object.keys(pending.current).length) set(current);
      report("Connected");
    } catch {
      if (id === generation.current) {
        report("Disconnected");
        pending.current = {};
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
    set({ ...lamp, ...update });
    const patch = encode(update);
    if (patch.seg && pending.current.seg)
      Object.assign(patch.seg[0], {
        ...pending.current.seg[0],
        ...patch.seg[0],
      });
    Object.assign(pending.current, patch);
    clearTimeout(timer.current);
    timer.current = setTimeout(sync, 90);
  }
  return (
    <main
      style={{
        "--light": on ? light : "#797681",
        "--level": on ? 0.22 + (0.78 * bri) / 255 : 0,
      }}
    >
      <header>
        <Button variant="ghost"
          aria-label="Back to devices"
          onClick={() => history.back()}
          icon={<ArrowLeft />}
        />
        <strong>LAMP_NU31</strong>
        <span className="status" role="status">
          <Wifi size={16} />
          {status}
        </span>
        <Button variant="ghost" size="sm" aria-label="Device settings"
          aria-haspopup="dialog" onClick={onSettings} icon={<Settings2 size={21} />} />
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
            <Sun />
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
                <Sun />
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
                    ...(rgb && hasWhite
                      ? { white: true, color: colors[0] }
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
          {rgb && (
            <>
              <div className="row">
                <Palette />
                Color
                <label title="Custom color">
                  <Plus size={16} />
                  Custom
                  <input
                    aria-label="Custom color"
                    type="color"
                    value={color}
                    onChange={(e) =>
                      change({ color: e.target.value, white: false, on: true })
                    }
                  />
                </label>
              </div>
              <div className="colors">
                {colors.map((c, i) =>
                  i === 0 && !hasWhite ? null : (
                    <Button variant="ghost"
                      key={c}
                      title={i ? c : "Warm white"}
                      aria-label={
                        [
                          "Warm white",
                          "Red",
                          "Orange",
                          "Yellow",
                          "Green",
                          "Cyan",
                          "Blue",
                          "Lavender",
                          "Pink",
                        ][i]
                      }
                      style={{ background: c }}
                      onClick={() => change({ color: c, white: !i, on: true })}
                    >
                      {color === c && <Check size={17} />}
                    </Button>
                  ),
                )}
              </div>
            </>
          )}
        </article>
      </section>
      {singleWhiteOutput(lamp) && (
        <WhiteEffects lamp={lamp} change={change} host={host} />
      )}
      {rgb && (
        <>
          <h2>
            <Layers /> Scenes
          </h2>
          <footer>
            {scenes.map(([name, c, b], i) => (
              <Button variant="ghost"
                key={name}
                aria-pressed={on && color === c && bri === Math.round(b * 2.55)}
                onClick={() =>
                  change({
                    color: c,
                    bri: Math.round(b * 2.55),
                    white: false,
                    on: true,
                  })
                }
              >
                <Landscape i={i} />
                <span>{name}</span>
              </Button>
            ))}
          </footer>
        </>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")).render(<App />);
if ("serviceWorker" in navigator)
  watchUpdates(navigator.serviceWorker, document, window, applyUpdate);
