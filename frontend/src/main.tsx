import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

type Specs = {
  brand: string;
  type: string;
  cpu: string;
  gpu: string;
  os: string;
  ram: number;
  hdd: number;
  ssd: number;
  weight: number;
  screen: number;
  resolution: string;
  touchscreen: boolean;
  ips: boolean;
};
type Options = {
  [
    K in Exclude<keyof Specs, "weight" | "screen" | "touchscreen" | "ips">
  ]: Specs[K][];
};
type Comparable = {
  brand: string;
  type: string;
  cpu: string;
  ram: number;
  ssd: number;
  price: number;
};
type Estimate = { price: number; comparables: Comparable[] };
const DEFAULT: Specs = {
  brand: "Lenovo",
  type: "Notebook",
  cpu: "Intel Core i5",
  gpu: "Intel",
  os: "Windows",
  ram: 8,
  ssd: 256,
  hdd: 0,
  weight: 1.8,
  screen: 15.6,
  resolution: "1920x1080",
  touchscreen: false,
  ips: true,
};
const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const glyphs: Record<string, ReactNode> = {
  laptop: (
    <>
      <rect x="4" y="4" width="16" height="12" rx="2" />
      <path d="M2 20h20M8 20h8" />
    </>
  ),
  sliders: (
    <>
      <path d="M4 7h16M4 17h16" />
      <circle cx="8" cy="7" r="2" fill="currentColor" />
      <circle cx="16" cy="17" r="2" fill="currentColor" />
    </>
  ),
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  chart: (
    <>
      <path d="M4 4v16h16M9 15l4-4 3 2 4-6" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5m0-8v.01" />
    </>
  ),
  chip: (
    <>
      <rect x="6" y="6" width="12" height="12" rx="2" />
      <rect x="9" y="9" width="6" height="6" />
      <path d="M9 3v3m6-3v3M9 18v3m6-3v3M3 9h3m-3 6h3m12-6h3m-3 6h3" />
    </>
  ),
};
function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {glyphs[name]}
    </svg>
  );
}

function HeroDevice() {
  return (
    <svg
      className="device"
      viewBox="0 0 360 194"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="screen"
          x1="85"
          y1="35"
          x2="284"
          y2="175"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#383c78" />
          <stop offset="1" stopColor="#151b44" />
        </linearGradient>
        <linearGradient
          id="line"
          x1="143"
          y1="121"
          x2="280"
          y2="50"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#8f89ff" />
          <stop offset="1" stopColor="#7cf6d4" />
        </linearGradient>
      </defs>
      <circle cx="209" cy="93" r="83" stroke="#555a95" strokeDasharray="4 8" />
      <circle cx="209" cy="93" r="70" stroke="#464d83" />
      <rect
        x="91"
        y="38"
        width="228"
        height="119"
        rx="12"
        fill="#212754"
        stroke="#777abd"
        strokeWidth="2"
      />
      <rect x="101" y="48" width="208" height="99" rx="6" fill="url(#screen)" />
      <path
        d="M123 77h161m-161 22h161m-161 22h161m-136-56v66m39-66v66m39-66v66m39-66v66"
        stroke="#7579ad"
        opacity=".25"
      />
      <path
        d="m126 116 24-14 21 8 30-24 23 9 28-21 28-12"
        stroke="url(#line)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="280" cy="62" r="5" fill="#7cf6d4" />
      <path d="M63 157h284l-15 14H79z" fill="#656aa9" />
      <path d="M174 157h62l-5 6h-52z" fill="#272d5f" />
      <rect
        x="43"
        y="85"
        width="61"
        height="45"
        rx="10"
        fill="#262d63"
        stroke="#777abd"
      />
      <text
        x="73.5"
        y="115"
        fill="#9cf9e3"
        textAnchor="middle"
        fontSize="25"
        fontWeight="700"
      >
        ₹
      </text>
      <path
        d="M56 47h16m-8-8v16m262 55h14m-7-7v14"
        stroke="#9799fc"
        strokeLinecap="round"
        strokeWidth="2"
      />
    </svg>
  );
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch("/api/" + path, {
    ...init,
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(
      typeof data?.detail === "string"
        ? data.detail
        : response.status === 422
          ? "Check the selected specifications and try again."
          : "The estimator is unavailable. Please try again.",
    );
  }
  return response.json() as Promise<T>;
}

function App() {
  const [specs, setSpecs] = useState(DEFAULT);
  const [options, setOptions] = useState<Options | null>(null);
  const [optionsError, setOptionsError] = useState(false);
  const [load, setLoad] = useState(0);
  const [result, setResult] = useState<{ data: Estimate; specs: Specs } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [advanced, setAdvanced] = useState(false);
  const output = useRef<HTMLElement>(null);
  useEffect(() => {
    let active = true;
    api<Options>("options")
      .then((o) => {
        if (!active) return;
        setOptions(o);
        setSpecs((p) => ({
          ...p,
          brand: o.brand.includes(p.brand) ? p.brand : o.brand[0]!,
          type: o.type.includes(p.type) ? p.type : o.type[0]!,
          cpu: o.cpu.includes(p.cpu) ? p.cpu : o.cpu[0]!,
          gpu: o.gpu.includes(p.gpu) ? p.gpu : o.gpu[0]!,
          os: o.os.includes(p.os) ? p.os : o.os[0]!,
          ram: o.ram.includes(p.ram) ? p.ram : o.ram[0]!,
          ssd: o.ssd.includes(p.ssd) ? p.ssd : o.ssd[0]!,
          hdd: o.hdd.includes(p.hdd) ? p.hdd : o.hdd[0]!,
        }));
      })
      .catch(() => {
        if (active) setOptionsError(true);
      });
    return () => {
      active = false;
    };
  }, [load]);
  const set = <K extends keyof Specs>(key: K, val: Specs[K]) =>
    setSpecs((p) => ({ ...p, [key]: val }));
  const pick = <K extends keyof Options>(
    key: K,
    label: string,
    unit?: string,
  ) => (
    <label className="field" key={key}>
      <span>{label}</span>
      <select
        name={key}
        value={String(specs[key])}
        onChange={(e) =>
          set(
            key,
            (typeof specs[key] === "number"
              ? Number(e.target.value)
              : e.target.value) as Specs[K],
          )
        }
      >
        {options?.[key].map((v) => (
          <option key={v} value={v}>
            {unit ? (v === 0 ? "None" : v + " " + unit) : v}
          </option>
        ))}
      </select>
    </label>
  );
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || !options) return;
    setError("");
    if (
      !Number.isFinite(specs.screen) ||
      specs.screen < 10 ||
      specs.screen > 18.4 ||
      !Number.isFinite(specs.weight) ||
      specs.weight < 0.5 ||
      specs.weight > 5
    ) {
      setAdvanced(true);
      setError(
        "Enter a screen size from 10 to 18.4 in and a weight from 0.5 to 5 kg.",
      );
      return;
    }
    if (!specs.ssd && !specs.hdd) {
      setAdvanced(true);
      setError("Choose an SSD or hard drive before estimating.");
      return;
    }
    setBusy(true);
    setResult(null);
    try {
      const data = await api<Estimate>("predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(specs),
      });
      setResult({ data, specs });
      requestAnimationFrame(() => {
        output.current?.focus({ preventScroll: true });
        if (matchMedia("(max-width: 720px)").matches)
          output.current?.scrollIntoView({ block: "start" });
      });
    } catch (e) {
      setError(
        e instanceof Error && e.name !== "TimeoutError"
          ? e.message
          : "The estimate timed out. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <a className="skip" href="#estimator">
        Skip to estimator
      </a>
      <header className="site-head">
        <div className="wrap head-inner">
          <a href="./" className="brand">
            <span className="logo">
              <Icon name="laptop" size={19} />
            </span>
            Laptop<span>IQ</span>
          </a>
          <span className="head-tag">
            Price estimator<span> · </span>India
          </span>
        </div>
      </header>
      <main className="wrap" id="estimator">
        <section className="hero">
          <div className="hero-copy">
            <p className="kicker">
              <span></span> LAPTOP PRICE ESTIMATOR
            </p>
            <h1>
              Know what a laptop
              <br className="desktop" /> is worth.
            </h1>
            <p>
              Choose your specs for a model estimate in rupees, then see how it
              compares with similar laptops.
            </p>
          </div>
          <HeroDevice />
        </section>
        <div className="workbench">
          <section className="panel configure" aria-labelledby="configuration">
            <div className="panel-title">
              <span className="icon-tile">
                <Icon name="sliders" />
              </span>
              <div>
                <h2 id="configuration">Configure your laptop</h2>
                <p>Start with the essentials. Fine-tune below.</p>
              </div>
            </div>
            {optionsError ? (
              <div className="inline-error" role="alert">
                <p>
                  The options couldn’t load. Make sure the estimator is running,
                  then try again.
                </p>
                <button
                  className="secondary"
                  onClick={() => {
                    setOptionsError(false);
                    setLoad((n) => n + 1);
                  }}
                >
                  Try again
                </button>
              </div>
            ) : !options ? (
              <p role="status" className="loading">
                Loading configurations…
              </p>
            ) : (
              <form noValidate onSubmit={submit}>
                <fieldset disabled={busy}>
                  <legend className="sr-only">Core specifications</legend>
                  <div className="fields">
                    {pick("brand", "Brand")}
                    {pick("type", "Laptop type")}
                    {pick("cpu", "Processor family")}
                    {pick("ram", "Memory", "GB")}
                    {pick("ssd", "SSD storage", "GB")}
                    {pick("os", "Operating system")}
                  </div>
                  <div className="advanced">
                    <button
                      type="button"
                      className="advanced-button"
                      aria-expanded={advanced}
                      aria-controls="advanced-settings"
                      onClick={() => setAdvanced((v) => !v)}
                    >
                      <span>
                        <Icon name="chip" size={18} />
                        Display, graphics & more
                      </span>
                      <span aria-hidden="true">{advanced ? "−" : "+"}</span>
                    </button>
                    <div
                      id="advanced-settings"
                      hidden={!advanced}
                      className="advanced-content"
                    >
                      <div className="fields">
                        {pick("gpu", "Graphics brand")}
                        {pick("hdd", "Hard drive", "GB")}
                        {pick("resolution", "Resolution")}
                        <label className="field">
                          <span>Screen size (in)</span>
                          <input
                            type="number"
                            min="10"
                            max="18.4"
                            step=".1"
                            required
                            value={
                              Number.isFinite(specs.screen) ? specs.screen : ""
                            }
                            onChange={(e) =>
                              set("screen", e.target.valueAsNumber)
                            }
                          />
                        </label>
                        <label className="field">
                          <span>Weight (kg)</span>
                          <input
                            type="number"
                            min=".5"
                            max="5"
                            step=".1"
                            required
                            value={
                              Number.isFinite(specs.weight) ? specs.weight : ""
                            }
                            onChange={(e) =>
                              set("weight", e.target.valueAsNumber)
                            }
                          />
                        </label>
                      </div>
                      <div className="checks">
                        <label>
                          <input
                            type="checkbox"
                            checked={specs.touchscreen}
                            onChange={(e) =>
                              set("touchscreen", e.target.checked)
                            }
                          />
                          Touchscreen
                        </label>
                        <label>
                          <input
                            type="checkbox"
                            checked={specs.ips}
                            onChange={(e) => set("ips", e.target.checked)}
                          />
                          IPS display
                        </label>
                      </div>
                    </div>
                  </div>
                </fieldset>
                {error && (
                  <p className="inline-error" role="alert">
                    {error}
                  </p>
                )}
                <button className="primary" disabled={busy}>
                  {busy ? "Estimating…" : "Estimate price"}
                  <Icon name="arrow" size={19} />
                </button>
              </form>
            )}
          </section>
          <section
            className="panel result"
            aria-labelledby="result-heading"
            tabIndex={-1}
            ref={output}
            aria-busy={busy}
          >
            <div className="panel-title">
              <span className="icon-tile green">
                <Icon name="chart" />
              </span>
              <div>
                <h2 id="result-heading">Price estimate</h2>
                <p>Model output, in Indian rupees.</p>
              </div>
            </div>
            <div className="result-live" aria-live="polite">
              {result ? (
                <>
                  <div className="price">
                    <span>ESTIMATED PRICE</span>
                    <strong>{inr.format(result.data.price)}</strong>
                    <p>
                      {result.specs.brand} · {result.specs.ram} GB RAM
                      {result.specs.ssd
                        ? " · " + result.specs.ssd + " GB SSD"
                        : ""}
                    </p>
                  </div>
                  <h3>Comparable configurations</h3>
                  <p className="reference-note">
                    Reference prices from the model’s dataset, not current store
                    listings.
                  </p>
                  <ul className="comparables">
                    {result.data.comparables.map((c, i) => (
                      <li key={i}>
                        <span className="compare-icon">
                          <Icon name="laptop" size={17} />
                        </span>
                        <div>
                          <b>
                            {c.brand} {c.type}
                          </b>
                          <small>
                            {c.cpu} · {c.ram} GB RAM
                            {c.ssd ? " · " + c.ssd + " GB SSD" : ""}
                          </small>
                        </div>
                        <strong>{inr.format(c.price)}</strong>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <div className="empty">
                  <span className="empty-icon">
                    <Icon name={busy ? "chart" : "laptop"} size={35} />
                  </span>
                  <h3>
                    {busy
                      ? "Running the price model…"
                      : "Your estimate goes here"}
                  </h3>
                  <p>
                    {busy
                      ? "Comparing your specifications with dataset examples."
                      : "Pick your specs and select Estimate price to see a predicted price and three similar configurations."}
                  </p>
                </div>
              )}
            </div>
            <div className="notice">
              <Icon name="info" size={18} />
              <span>
                Estimates are based on historical training data. They are not a
                quote or a current retail price.
              </span>
            </div>
          </section>
        </div>
      </main>
      <footer className="wrap footer">
        <span>LaptopIQ</span>
        <span>Model estimates · Dataset comparisons</span>
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
