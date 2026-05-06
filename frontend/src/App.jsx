import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const API = `http://${window.location.hostname}:5000/api`;
const TABS = ["Overview", "Heatmap", "Trends", "District", "Model", "Predictions"];
const TOTAL_CRIME_KEY = "TOTAL IPC CRIMES";

const BAR_COLORS = ["#ff4f4f", "#ffb84d", "#4da6ff", "#9d8df1", "#2ee59d", "#94a3b8"];

const riskTone = {
  High: { bg: "rgba(255, 79, 79, 0.15)", text: "#ff8080", line: "#ff4f4f" },
  Medium: { bg: "rgba(255, 184, 77, 0.15)", text: "#ffd699", line: "#ffb84d" },
  Low: { bg: "rgba(46, 229, 157, 0.15)", text: "#8cf2c6", line: "#2ee59d" },
};

const featureColor = type =>
  type === "Lag" ? "#4da6ff" :
  type === "Rolling" ? "#9d8df1" :
  type === "Temporal" ? "#ffb84d" :
  type === "Spatial" ? "#2ee59d" :
  "#ff4f4f";

function useAPI(endpoint) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    if (!endpoint) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    fetch(`${API}${endpoint}`)
      .then(response => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then(json => {
        setData(json);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message || "Failed to fetch");
        setLoading(false);
      });
  }, [endpoint]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, error, reload: load };
}

const nf = new Intl.NumberFormat("en-IN");
const compact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });

const fmt = value => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "...";
  return nf.format(Math.round(Number(value)));
};

const fmtCompact = value => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "...";
  return compact.format(Number(value));
};

const pct = value => `${Math.max(0, Math.min(100, Number(value) || 0)).toFixed(0)}%`;

function Card({ children, className = "", tight = false }) {
  return <section className={`card ${tight ? "card-tight" : ""} ${className}`}>{children}</section>;
}

function SectionHeader({ title, eyebrow, action }) {
  return (
    <div className="section-header">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h2>{title}</h2>
      </div>
      {action}
    </div>
  );
}

function MetricCard({ label, value, sub, tone = "blue" }) {
  return (
    <Card className={`metric metric-${tone}`} tight>
      <div className="metric-label">{label}</div>
      <div className="metric-value">{value}</div>
      <div className="metric-sub">{sub}</div>
    </Card>
  );
}

function Loader({ label = "Loading data" }) {
  return (
    <div className="state-box">
      <span className="spinner" />
      <span>{label}</span>
    </div>
  );
}

function ErrorBox({ msg, onRetry }) {
  return (
    <div className="state-box error-box">
      <strong>Could not load data</strong>
      <span>{msg}. Make sure the Flask backend is running on port 5000.</span>
      <button className="ghost-button danger" onClick={onRetry}>Retry</button>
    </div>
  );
}

function DataBlock({ query, children, label }) {
  if (query.loading) return <Loader label={label} />;
  if (query.error) return <ErrorBox msg={query.error} onRetry={query.reload} />;
  return children;
}

function RiskBadge({ risk }) {
  const tone = riskTone[risk] || riskTone.Low;
  return <span className="risk-badge" style={{ background: tone.bg, color: tone.text }}>{risk}</span>;
}

function Progress({ value, color = "#4da6ff" }) {
  return (
    <div className="progress">
      <div style={{ width: pct(value), background: color }} />
    </div>
  );
}

function ChartTooltip(props) {
  const { active, payload, label } = props;
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <strong>{label}</strong>
      {payload.map(item => (
        <span key={item.dataKey} style={{ color: item.color }}>
          {item.name || item.dataKey}: {fmt(item.value)}
        </span>
      ))}
    </div>
  );
}

function OverviewTab() {
  const summary = useAPI("/summary");
  const zones = useAPI("/zones");
  const weekly = useAPI("/weekly");
  const types = useAPI("/crime_types");
  const yearly = useAPI("/hourly");

  const topZones = useMemo(() => zones.data?.slice(0, 8) || [], [zones.data]);
  const maxPred = Math.max(...topZones.map(z => z.pred || 0), 1);

  return (
    <main className="page">
      <div className="metric-grid">
        <MetricCard
          label="Predicted crimes"
          value={summary.data ? fmtCompact(summary.data.predicted_total) : "..."}
          sub="next-year national estimate"
          tone="red"
        />
        <MetricCard
          label="High-risk districts"
          value={summary.data ? fmt(summary.data.high_risk_zones) : "..."}
          sub={summary.data ? `of ${fmt(summary.data.zones)} districts` : "waiting for model"}
          tone="orange"
        />
        <MetricCard
          label="Best model R2"
          value={summary.data ? summary.data.r2 : "..."}
          sub={summary.data ? summary.data.best_model : "model selection"}
          tone="green"
        />
        <MetricCard
          label="Mean absolute error"
          value={summary.data ? fmt(summary.data.mae) : "..."}
          sub="crimes per district/year"
          tone="blue"
        />
      </div>

      <div className="dashboard-grid">
        <Card className="span-7">
          <SectionHeader title="Actual vs predicted trend" eyebrow="Yearly IPC crimes" />
          <DataBlock query={weekly} label="Loading yearly trend">
            <ResponsiveContainer width="100%" height={278}>
              <LineChart data={weekly.data} margin={{ top: 8, right: 20, bottom: 0, left: 0 }}>
                <CartesianGrid stroke="#334155" vertical={false} />
                <XAxis dataKey="week" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <YAxis tickFormatter={fmtCompact} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <Tooltip content={<ChartTooltip />} />
                <Line type="monotone" dataKey="actual" name="Actual" stroke="#4da6ff" strokeWidth={3} dot={false} />
                <Line type="monotone" dataKey="predicted" name="Predicted" stroke="#ff4f4f" strokeWidth={3} dot={false} strokeDasharray="6 4" />
              </LineChart>
            </ResponsiveContainer>
          </DataBlock>
        </Card>

        <Card className="span-5">
          <SectionHeader title="Top risk districts" eyebrow="Current model ranking" />
          <DataBlock query={zones} label="Loading districts">
            <div className="rank-list">
              {topZones.map(zone => {
                const tone = riskTone[zone.risk] || riskTone.Low;
                return (
                  <div className="rank-row" key={zone.name}>
                    <div className="rank-name">
                      <strong>{zone.name}</strong>
                      <span>{fmt(zone.crimes)} total in dataset</span>
                    </div>
                    <Progress value={(zone.pred / maxPred) * 100} color={tone.line} />
                    <div className="rank-value">{fmtCompact(zone.pred)}</div>
                    <RiskBadge risk={zone.risk} />
                  </div>
                );
              })}
            </div>
          </DataBlock>
        </Card>

        <Card className="span-6">
          <SectionHeader title="Crime category mix" eyebrow="Top IPC columns" />
          <DataBlock query={types} label="Loading crime categories">
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={types.data} layout="vertical" margin={{ left: 14, right: 16 }}>
                <CartesianGrid stroke="#334155" horizontal={false} />
                <XAxis type="number" tickFormatter={fmtCompact} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <YAxis type="category" dataKey="type" width={132} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#cbd5e1" }} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="count" name="Count" radius={[0, 4, 4, 0]}>
                  {types.data?.map((_, i) => <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </DataBlock>
        </Card>

        <Card className="span-6">
          <SectionHeader title="Yearly totals" eyebrow="Dataset coverage" />
          <DataBlock query={yearly} label="Loading yearly totals">
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={yearly.data} margin={{ left: 0, right: 12 }}>
                <CartesianGrid stroke="#334155" vertical={false} />
                <XAxis dataKey="hour" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <YAxis tickFormatter={fmtCompact} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="count" name="Crimes" radius={[4, 4, 0, 0]} fill="#4da6ff" />
              </BarChart>
            </ResponsiveContainer>
          </DataBlock>
        </Card>
      </div>
    </main>
  );
}

function HeatmapTab() {
  const crimeColumns = useAPI("/crime_columns");
  const [crimeType, setCrimeType] = useState(TOTAL_CRIME_KEY);
  const crimeQuery = crimeType && crimeType !== TOTAL_CRIME_KEY
    ? `?crime_type=${encodeURIComponent(crimeType)}`
    : "";
  const zones = useAPI(`/zones${crimeQuery}`);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    setSelected(null);
  }, [crimeType]);

  useEffect(() => {
    if (zones.data?.length && !selected) setSelected(zones.data[0]);
  }, [zones.data, selected]);

  const cells = useMemo(() => zones.data?.slice(0, 96) || [], [zones.data]);
  const topThree = useMemo(() => zones.data?.slice(0, 3) || [], [zones.data]);
  const maxPred = Math.max(...cells.map(z => z.pred || 0), 1);
  const highCount = zones.data?.filter(z => z.risk === "High").length || 0;
  const medCount = zones.data?.filter(z => z.risk === "Medium").length || 0;
  const crimeLabel = useMemo(() => {
    const match = crimeColumns.data?.find(item => item.key === crimeType);
    return match?.label || "Total IPC crimes";
  }, [crimeColumns.data, crimeType]);

  return (
    <main className="page">
      <div className="map-layout">
        <Card className="heatmap-card">
          <SectionHeader
            title="District risk surface"
            eyebrow={`Top predicted next-year ${crimeLabel.toLowerCase()} counts`}
            action={
              <div className="heat-controls">
                <label>
                  Crime type
                  <select value={crimeType} onChange={event => setCrimeType(event.target.value)}>
                    {(crimeColumns.data || []).map(item => (
                      <option value={item.key} key={item.key}>{item.label}</option>
                    ))}
                  </select>
                </label>
                <div className="heat-summary">
                  <span><strong>{fmt(cells.length)}</strong> shown</span>
                  <span><strong>{fmt(highCount)}</strong> high risk</span>
                  <span><strong>{fmt(medCount)}</strong> medium</span>
                </div>
              </div>
            }
          />
          <DataBlock query={zones} label="Loading grid">
            <div className="heat-strip">
              {topThree.map((zone, index) => {
                const tone = riskTone[zone.risk] || riskTone.Low;
                return (
                  <button key={zone.name} onClick={() => setSelected(zone)} className="heat-leader">
                    <span className="leader-rank">#{index + 1}</span>
                    <span>
                      <strong>{zone.district || zone.name}</strong>
                      <small>{zone.state} - {fmt(zone.pred)} predicted</small>
                    </span>
                    <i style={{ background: tone.line }} />
                  </button>
                );
              })}
            </div>
            <div className="tile-grid">
              {cells.map((zone, index) => {
                const tone = riskTone[zone.risk] || riskTone.Low;
                const intensity = Math.max(0.16, Math.min(1, zone.pred / maxPred));
                const size = intensity > 0.82 ? "xl" : intensity > 0.58 ? "lg" : intensity > 0.34 ? "md" : "sm";
                const district = zone.district || zone.name.split(" - ").pop();
                return (
                  <button
                    className={`risk-tile tile-${size} ${selected?.name === zone.name ? "selected" : ""}`}
                    key={zone.name}
                    onClick={() => setSelected(zone)}
                    style={{
                      "--tile-color": tone.line,
                      "--tile-bg": tone.bg,
                      "--tile-text": tone.text,
                      "--tile-alpha": intensity,
                    }}
                    title={`${zone.state} - ${district}: ${fmt(zone.pred)} predicted, ${zone.risk} risk`}
                  >
                    <span className="tile-rank">{index + 1}</span>
                    <span className="tile-name">{district}</span>
                    <span className="tile-state">{zone.state}</span>
                    <span className="tile-footer">
                      <span className="tile-value">{fmtCompact(zone.pred)}</span>
                      <span className="tile-risk">{zone.risk}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </DataBlock>
        </Card>

        <aside className="side-panel">
          <Card>
            <SectionHeader title="District detail" eyebrow={selected?.state || "Select a tile"} />
            {selected ? (
              <div className="detail-stack">
                <div>
                  <h3>{selected.district || selected.name}</h3>
                  <RiskBadge risk={selected.risk} />
                </div>
                {[
                  ["State", selected.state],
                  ["District", selected.district],
                  ["Crime type", crimeLabel],
                  ["Risk level", selected.risk],
                  ["Predicted", fmt(selected.pred)],
                  ["Actual latest year", fmt(selected.actual)],
                  ["Dataset total", fmt(selected.crimes)],
                  ["Display X", selected.lat?.toFixed(4)],
                  ["Display Y", selected.lon?.toFixed(4)],
                ].map(([label, value]) => (
                  <div className="detail-row" key={label}>
                    <span>{label}</span>
                    <strong>{value}</strong>
                  </div>
                ))}
                <div>
                  <div className="detail-caption">Prediction accuracy</div>
                  <Progress value={selected.accuracy || 0} color="#55a044" />
                </div>
              </div>
            ) : (
              <Loader label="Waiting for districts" />
            )}
          </Card>

          <Card>
            <SectionHeader title="Risk legend" />
            <div className="heat-scale">
              <span>Lower</span>
              <div />
              <span>Higher</span>
            </div>
            <div className="legend-stack">
              {Object.entries(riskTone).map(([risk, tone]) => (
                <div key={risk}>
                  <span className="legend-dot" style={{ background: tone.line }} />
                  <span>{risk}</span>
                </div>
              ))}
            </div>
          </Card>
        </aside>
      </div>
    </main>
  );
}

function TrendsTab() {
  const [years, setYears] = useState(13);
  const weekly = useAPI("/weekly");
  const types = useAPI("/crime_types");
  const yearly = useAPI("/hourly");

  const trendData = useMemo(() => weekly.data?.slice(-years) || [], [weekly.data, years]);

  return (
    <main className="page">
      <div className="toolbar">
        <div>
          <div className="eyebrow">Trend window</div>
          <h1>National IPC movement</h1>
        </div>
        <div className="segmented">
          {[5, 10, 13].map(option => (
            <button className={years === option ? "active" : ""} key={option} onClick={() => setYears(option)}>
              {option} years
            </button>
          ))}
        </div>
      </div>

      <div className="dashboard-grid">
        <Card className="span-12">
          <SectionHeader title="Actual vs predicted by year" />
          <DataBlock query={weekly} label="Loading trend">
            <ResponsiveContainer width="100%" height={330}>
              <LineChart data={trendData} margin={{ top: 10, right: 22, left: 0 }}>
                <CartesianGrid stroke="#334155" vertical={false} />
                <XAxis dataKey="week" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <YAxis tickFormatter={fmtCompact} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <Tooltip content={<ChartTooltip />} />
                <Line type="monotone" dataKey="actual" name="Actual" stroke="#4da6ff" strokeWidth={3} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="predicted" name="Predicted" stroke="#ff4f4f" strokeWidth={3} dot={{ r: 3 }} strokeDasharray="6 4" />
              </LineChart>
            </ResponsiveContainer>
          </DataBlock>
        </Card>

        <Card className="span-6">
          <SectionHeader title="Category distribution" />
          <DataBlock query={types} label="Loading categories">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={types.data} margin={{ right: 12 }}>
                <CartesianGrid stroke="#334155" vertical={false} />
                <XAxis dataKey="type" interval={0} tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "#94a3b8" }} />
                <YAxis tickFormatter={fmtCompact} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="count" name="Count" radius={[4, 4, 0, 0]}>
                  {types.data?.map((_, i) => <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </DataBlock>
        </Card>

        <Card className="span-6">
          <SectionHeader title="Yearly volume" />
          <DataBlock query={yearly} label="Loading yearly volume">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={yearly.data} margin={{ right: 12 }}>
                <CartesianGrid stroke="#334155" vertical={false} />
                <XAxis dataKey="hour" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <YAxis tickFormatter={fmtCompact} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="count" name="Crimes" fill="#2ee59d" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </DataBlock>
        </Card>
      </div>
    </main>
  );
}

function ModelTab() {
  const models = useAPI("/models");
  const features = useAPI("/features");
  const scatter = useAPI("/scatter");
  const radar = useAPI("/radar");

  return (
    <main className="page">
      <DataBlock query={models} label="Loading model metrics">
        <div className="model-grid">
          {models.data?.map(model => (
            <Card className={`model-card ${model.best ? "best" : ""}`} key={model.name}>
              <div className="model-title">
                <h3>{model.name}</h3>
                {model.best && <span>Best fit</span>}
              </div>
              {[
                ["MAE", model.mae.toFixed(2)],
                ["RMSE", model.rmse.toFixed(2)],
                ["R2", model.r2.toFixed(3)],
                ["MAPE", `${model.mape.toFixed(1)}%`],
              ].map(([label, value]) => (
                <div className="detail-row" key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
              <Progress value={model.r2 * 100} color={model.color} />
            </Card>
          ))}
        </div>
      </DataBlock>

      <div className="dashboard-grid">
        <Card className="span-6">
          <SectionHeader title="Actual vs predicted" eyebrow="Test sample" />
          <DataBlock query={scatter} label="Loading scatter">
            <ResponsiveContainer width="100%" height={292}>
              <ScatterChart margin={{ top: 12, right: 18, bottom: 18, left: 0 }}>
                <CartesianGrid stroke="#334155" />
                <XAxis dataKey="actual" name="Actual" tickFormatter={fmtCompact} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <YAxis dataKey="predicted" name="Predicted" tickFormatter={fmtCompact} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <Tooltip content={<ChartTooltip />} />
                <Scatter data={scatter.data} fill="#4da6ff" fillOpacity={0.55} />
              </ScatterChart>
            </ResponsiveContainer>
          </DataBlock>
        </Card>

        <Card className="span-6">
          <SectionHeader title="Model profile" eyebrow="Relative scoring" />
          <DataBlock query={radar} label="Loading radar">
            <ResponsiveContainer width="100%" height={292}>
              <RadarChart data={radar.data}>
                <PolarGrid stroke="#334155" />
                <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11, fill: "#cbd5e1" }} />
                <PolarRadiusAxis domain={[0, 100]} tick={false} />
                <Radar name="XGBoost" dataKey="xgb" stroke="#2ee59d" fill="#2ee59d" fillOpacity={0.18} />
                <Radar name="Random Forest" dataKey="rf" stroke="#4da6ff" fill="#4da6ff" fillOpacity={0.14} />
                <Radar name="Linear Reg." dataKey="lr" stroke="#94a3b8" fill="#94a3b8" fillOpacity={0.1} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </RadarChart>
            </ResponsiveContainer>
          </DataBlock>
        </Card>

        <Card className="span-12">
          <SectionHeader title="Feature importance" eyebrow="XGBoost explanatory signal" />
          <DataBlock query={features} label="Loading features">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={features.data} layout="vertical" margin={{ left: 16, right: 24 }}>
                <CartesianGrid stroke="#334155" horizontal={false} />
                <XAxis type="number" tickFormatter={value => `${value}%`} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <YAxis type="category" dataKey="feature" width={120} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#cbd5e1" }} />
                <Tooltip formatter={value => `${value}%`} contentStyle={{ border: "1px solid rgba(255,255,255,0.1)", background: "rgba(15,23,42,0.9)", backdropFilter: "blur(10px)", borderRadius: 8 }} />
                <Bar dataKey="importance" name="Importance" radius={[0, 4, 4, 0]}>
                  {features.data?.map(feature => <Cell key={feature.feature} fill={featureColor(feature.type)} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </DataBlock>
        </Card>
      </div>
    </main>
  );
}

function PredictionsTab() {
  const crimeColumns = useAPI("/crime_columns");
  const [crimeType, setCrimeType] = useState(TOTAL_CRIME_KEY);
  const crimeQuery = crimeType && crimeType !== TOTAL_CRIME_KEY
    ? `?crime_type=${encodeURIComponent(crimeType)}`
    : "";
  const predictions = useAPI(`/predictions${crimeQuery}`);
  const [sort, setSort] = useState("pred");
  const [query, setQuery] = useState("");
  const crimeLabel = useMemo(() => {
    const match = crimeColumns.data?.find(item => item.key === crimeType);
    return match?.label || "Total IPC crimes";
  }, [crimeColumns.data, crimeType]);

  const rows = useMemo(() => {
    const source = predictions.data || [];
    const filtered = source.filter(row =>
      `${row.name} ${row.state} ${row.district}`.toLowerCase().includes(query.trim().toLowerCase())
    );
    return filtered.sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name);
      if (sort === "crimes") return b.crimes - a.crimes;
      if (sort === "accuracy") return (b.accuracy || 0) - (a.accuracy || 0);
      return b.pred - a.pred;
    });
  }, [predictions.data, query, sort]);

  return (
    <main className="page">
      <div className="toolbar">
        <div>
          <div className="eyebrow">District table</div>
          <h1>Next-year predictions</h1>
        </div>
        <div className="table-controls">
          <select value={crimeType} onChange={event => setCrimeType(event.target.value)}>
            {(crimeColumns.data || []).map(item => (
              <option value={item.key} key={item.key}>{item.label}</option>
            ))}
          </select>
          <input
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Search district or state"
          />
          <select value={sort} onChange={event => setSort(event.target.value)}>
            <option value="pred">Risk score</option>
            <option value="crimes">Total crimes</option>
            <option value="accuracy">Accuracy</option>
            <option value="name">Name</option>
          </select>
        </div>
      </div>

      <DataBlock query={predictions} label="Loading predictions">
        <Card tight className="table-card">
          <div className="table-meta">
            Showing {fmt(rows.length)} of {fmt(predictions.data?.length || 0)} districts · {crimeLabel}
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>District</th>
                  <th>Risk</th>
                  <th>Predicted</th>
                  <th>Actual</th>
                  <th>Total crimes</th>
                  <th>Accuracy</th>
                  <th>Display X</th>
                  <th>Display Y</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(row => {
                  const tone = riskTone[row.risk] || riskTone.Low;
                  return (
                    <tr key={row.name}>
                      <td>
                        <strong>{row.district || row.name}</strong>
                        <span>{row.state}</span>
                      </td>
                      <td><RiskBadge risk={row.risk} /></td>
                      <td className="numeric emphasis" style={{ color: tone.text }}>{fmt(row.pred)}</td>
                      <td className="numeric">{fmt(row.actual)}</td>
                      <td className="numeric">{fmt(row.crimes)}</td>
                      <td>
                        <div className="accuracy-cell">
                          <Progress value={row.accuracy || 0} color={tone.line} />
                          <span>{pct(row.accuracy || 0)}</span>
                        </div>
                      </td>
                      <td className="mono">{row.lat?.toFixed(4)}</td>
                      <td className="mono">{row.lon?.toFixed(4)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </DataBlock>
    </main>
  );
}


function DistrictTab() {
  const zones = useAPI("/zones");
  const [district, setDistrict] = useState("");
  
  useEffect(() => {
    if (zones.data?.length && !district) {
      setDistrict(zones.data[0].name);
    }
  }, [zones.data, district]);

  const query = district ? `?district=${encodeURIComponent(district)}` : "";
  const trend = useAPI(district ? `/district_trend${query}` : null);
  const crimes = useAPI(district ? `/district_crimes${query}` : null);
  const insights = useAPI(district ? `/district_insights${query}` : null);

  return (
    <main className="page">
      <div className="toolbar">
        <div>
          <div className="eyebrow">District Profiler</div>
          <h1>Insights & Recommendations</h1>
        </div>
        <div className="table-controls">
          <select 
            value={district} 
            onChange={e => setDistrict(e.target.value)}
            disabled={zones.loading}
          >
            {zones.loading ? <option>Loading...</option> : null}
            {(zones.data || []).map(z => (
              <option value={z.name} key={z.name}>{z.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="dashboard-grid">
        <Card className="span-12" style={{ border: '1px solid rgba(96, 165, 250, 0.4)', background: 'rgba(15, 23, 42, 0.8)' }}>
          <SectionHeader title="Automated AI Analysis" eyebrow="Actionable Insights" />
          <DataBlock query={insights} label="Generating insights...">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {(insights.data || []).map((text, i) => (
                <div key={i} style={{ padding: '12px', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '8px', borderLeft: '4px solid var(--neon-blue)', color: 'var(--ink)' }}>
                  {text}
                </div>
              ))}
            </div>
          </DataBlock>
        </Card>

        <Card className="span-7">
          <SectionHeader title="Historical Crime Trend" eyebrow={district || "Select District"} />
          <DataBlock query={trend} label="Loading trend data...">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={trend.data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#334155" vertical={false} />
                <XAxis dataKey="year" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <YAxis tickFormatter={fmtCompact} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <Tooltip content={<ChartTooltip />} />
                <Line type="monotone" dataKey="actual" name="Actual" stroke="#4da6ff" strokeWidth={3} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="predicted" name="Predicted" stroke="#ff4f4f" strokeWidth={3} dot={{ r: 3 }} strokeDasharray="6 4" />
              </LineChart>
            </ResponsiveContainer>
          </DataBlock>
        </Card>

        <Card className="span-5">
          <SectionHeader title="Top Crime Types" eyebrow={district || "Select District"} />
          <DataBlock query={crimes} label="Loading crime types...">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={crimes.data} layout="vertical" margin={{ left: 24, right: 16 }}>
                <CartesianGrid stroke="#334155" horizontal={false} />
                <XAxis type="number" tickFormatter={fmtCompact} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <YAxis type="category" dataKey="type" width={110} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#cbd5e1" }} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="count" name="Count" radius={[0, 4, 4, 0]}>
                  {crimes.data?.map((_, i) => <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </DataBlock>
        </Card>
      </div>
    </main>
  );
}

function AppChrome({ tab, setTab, summary, children }) {
  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-block">
          <div className="mark">CS</div>
          <div>
            <div className="brand-title">CrimeSight</div>
            <div className="brand-subtitle">India crime intelligence</div>
          </div>
          {summary.data && (
            <span className="live-pill">{fmt(summary.data.total_records)} CSV rows</span>
          )}
        </div>

        <nav className="tabs">
          {TABS.map(item => (
            <button className={tab === item ? "active" : ""} key={item} onClick={() => setTab(item)}>
              {item}
            </button>
          ))}
        </nav>
      </header>

      <div className="hero-strip">
        <div>
          <div className="eyebrow">Crimes in India 2001-2013</div>
          <h1>{tab}</h1>
        </div>
        <div className="hero-stats">
          <span>{summary.data ? `${fmt(summary.data.zones)} districts` : "Loading districts"}</span>
          <span>{summary.data ? `Latest year ${summary.data.year}` : "Loading years"}</span>
          <span>{summary.data ? `${summary.data.best_model} model` : "Training model"}</span>
        </div>
      </div>

      <div className="content">{children}</div>

      <footer>
        <span>{summary.data ? `R2 ${summary.data.r2} - MAE ${fmt(summary.data.mae)}` : "Waiting for model summary"}</span>
        <span>{API}</span>
      </footer>
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState("Overview");
  const summary = useAPI("/summary");

  return (
    <>
      <Style />
      <AppChrome tab={tab} setTab={setTab} summary={summary}>
        {tab === "Overview" && <OverviewTab />}
        {tab === "Heatmap" && <HeatmapTab />}
        {tab === "Trends" && <TrendsTab />}
        {tab === "District" && <DistrictTab />}
        {tab === "Model" && <ModelTab />}
        {tab === "Predictions" && <PredictionsTab />}
      </AppChrome>
    </>
  );
}

function Style() {
  return (
    <style>{`
      :root {
        --bg: #0b0f19;
        --panel: rgba(17, 24, 39, 0.7);
        --panel-2: rgba(31, 41, 55, 0.6);
        --ink: #f3f4f6;
        --muted: #9ca3af;
        --soft: #6b7280;
        --line: rgba(255, 255, 255, 0.08);
        --line-soft: rgba(255, 255, 255, 0.04);
        --nav: rgba(11, 15, 25, 0.85);
        --blue: #3b82f6;
        --neon-blue: #60a5fa;
        --red: #ef4444;
        --neon-red: #f87171;
        --green: #10b981;
        --neon-green: #34d399;
        --orange: #f59e0b;
        --neon-orange: #fbbf24;
      }

      * { box-sizing: border-box; }
      body {
        margin: 0;
        background: var(--bg);
        color: var(--ink);
        font-family: Inter, "Segoe UI", Arial, sans-serif;
      }
      button, input, select { font: inherit; }
      button { cursor: pointer; transition: all 0.2s ease; }

      .app-shell {
        min-height: 100vh;
        display: flex;
        flex-direction: column;
        background:
          radial-gradient(circle at 15% 50%, rgba(59, 130, 246, 0.08), transparent 25%),
          radial-gradient(circle at 85% 30%, rgba(239, 68, 68, 0.08), transparent 25%),
          var(--bg);
      }

      .topbar {
        min-height: 64px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 24px;
        padding: 0 28px;
        background: var(--nav);
        color: white;
        position: sticky;
        top: 0;
        z-index: 10;
        backdrop-filter: blur(12px);
        box-shadow: 0 1px 0 var(--line) inset, 0 4px 20px rgba(0, 0, 0, 0.3);
      }

      .brand-block, .tabs, .hero-stats, .toolbar, .table-controls {
        display: flex;
        align-items: center;
      }
      .brand-block { gap: 12px; min-width: 280px; }
      .mark {
        width: 34px;
        height: 34px;
        border-radius: 8px;
        display: grid;
        place-items: center;
        background: linear-gradient(135deg, #ef4444, #b91c1c);
        box-shadow: 0 2px 10px rgba(239, 68, 68, 0.4);
        color: white;
        font-size: 12px;
        font-weight: 800;
      }
      .brand-title { font-size: 15px; font-weight: 800; letter-spacing: 0.5px; }
      .brand-subtitle { font-size: 11px; color: var(--muted); margin-top: 2px; }
      .live-pill {
        font-size: 11px;
        color: var(--neon-green);
        background: rgba(16, 185, 129, 0.15);
        border: 1px solid rgba(16, 185, 129, 0.3);
        padding: 4px 8px;
        border-radius: 999px;
      }

      .tabs {
        gap: 4px;
        padding: 5px;
        background: rgba(255,255,255,0.04);
        border-radius: 8px;
        border: 1px solid var(--line-soft);
      }
      .tabs button {
        border: 0;
        background: transparent;
        color: var(--muted);
        padding: 8px 13px;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 700;
      }
      .tabs button:hover {
        color: var(--ink);
      }
      .tabs button.active {
        background: rgba(255, 255, 255, 0.1);
        color: white;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        border: 1px solid rgba(255,255,255,0.05);
      }

      .hero-strip {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 24px;
        padding: 28px 32px 20px;
      }
      .hero-strip h1, .toolbar h1 {
        margin: 2px 0 0;
        font-size: 28px;
        line-height: 1.15;
        background: linear-gradient(90deg, #fff, #9ca3af);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
      }
      .eyebrow {
        color: var(--neon-blue);
        font-size: 11px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 1px;
      }
      .hero-stats {
        gap: 8px;
        flex-wrap: wrap;
        justify-content: flex-end;
      }
      .hero-stats span {
        padding: 7px 10px;
        border-radius: 999px;
        border: 1px solid var(--line);
        background: var(--panel);
        backdrop-filter: blur(8px);
        color: var(--muted);
        font-size: 12px;
        font-weight: 700;
      }

      .content { flex: 1; }
      .page {
        width: min(1480px, 100%);
        margin: 0 auto;
        padding: 0 32px 28px;
      }
      .metric-grid, .dashboard-grid, .model-grid {
        display: grid;
        gap: 16px;
      }
      .metric-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); margin-bottom: 16px; }
      .dashboard-grid { grid-template-columns: repeat(12, minmax(0, 1fr)); }
      .model-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); margin-bottom: 16px; }
      .span-5 { grid-column: span 5; }
      .span-6 { grid-column: span 6; }
      .span-7 { grid-column: span 7; }
      .span-12 { grid-column: span 12; }

      .card {
        background: var(--panel);
        border: 1px solid var(--line);
        border-radius: 12px;
        padding: 18px;
        backdrop-filter: blur(12px);
        box-shadow: 0 4px 6px rgba(0,0,0,0.1), 0 10px 15px rgba(0,0,0,0.1);
        transition: transform 0.2s ease, box-shadow 0.2s ease;
      }
      .card:hover {
        transform: translateY(-2px);
        box-shadow: 0 10px 25px rgba(0,0,0,0.2), 0 0 0 1px rgba(255,255,255,0.05);
      }
      .card-tight { padding: 0; overflow: hidden; }
      .section-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
        margin-bottom: 14px;
      }
      .section-header h2 {
        margin: 2px 0 0;
        font-size: 15px;
        line-height: 1.25;
        font-weight: 600;
      }

      .metric {
        padding: 16px 18px;
        min-height: 112px;
        position: relative;
        overflow: hidden;
      }
      .metric::before {
        content: "";
        position: absolute;
        inset: 0 auto 0 0;
        width: 4px;
        background: var(--neon-blue);
        box-shadow: 0 0 10px var(--neon-blue);
      }
      .metric-red::before { background: var(--neon-red); box-shadow: 0 0 10px var(--neon-red); }
      .metric-orange::before { background: var(--neon-orange); box-shadow: 0 0 10px var(--neon-orange); }
      .metric-green::before { background: var(--neon-green); box-shadow: 0 0 10px var(--neon-green); }
      .metric-label { color: var(--muted); font-size: 12px; font-weight: 750; letter-spacing: 0.5px; text-transform: uppercase; }
      .metric-value { font-size: 28px; line-height: 1.1; margin-top: 14px; font-weight: 850; }
      .metric-sub { color: var(--soft); font-size: 12px; margin-top: 6px; }

      .state-box {
        min-height: 190px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 10px;
        color: var(--muted);
        font-size: 13px;
        text-align: center;
      }
      .spinner {
        width: 24px;
        height: 24px;
        border-radius: 50%;
        border: 2px solid rgba(255,255,255,0.1);
        border-top-color: var(--neon-blue);
        animation: spin 0.8s linear infinite;
      }
      @keyframes spin { to { transform: rotate(360deg); } }
      .error-box { color: var(--neon-red); }
      .ghost-button {
        border: 1px solid var(--line);
        background: rgba(255,255,255,0.05);
        color: var(--ink);
        border-radius: 6px;
        padding: 7px 13px;
        font-weight: 750;
        font-size: 12px;
      }
      .ghost-button:hover {
        background: rgba(255,255,255,0.1);
      }
      .ghost-button.danger { border-color: rgba(239,68,68,0.3); color: var(--neon-red); }

      .chart-tooltip {
        display: flex;
        flex-direction: column;
        gap: 4px;
        background: rgba(15, 23, 42, 0.9);
        backdrop-filter: blur(8px);
        border: 1px solid var(--line);
        border-radius: 8px;
        padding: 9px 11px;
        box-shadow: 0 12px 28px rgba(0,0,0,0.3);
        font-size: 12px;
        color: var(--ink);
      }

      .rank-list { display: flex; flex-direction: column; gap: 12px; }
      .rank-row {
        display: grid;
        grid-template-columns: minmax(132px, 1.2fr) minmax(80px, 1fr) 54px 66px;
        align-items: center;
        gap: 10px;
        padding: 8px;
        border-radius: 8px;
        transition: background 0.2s;
      }
      .rank-row:hover {
        background: rgba(255,255,255,0.03);
      }
      .rank-name { min-width: 0; }
      .rank-name strong {
        display: block;
        font-size: 12px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .rank-name span { display: block; color: var(--soft); font-size: 11px; margin-top: 3px; }
      .rank-value { text-align: right; font-weight: 800; font-size: 12px; }
      .risk-badge {
        display: inline-flex;
        justify-content: center;
        min-width: 62px;
        border-radius: 999px;
        padding: 4px 9px;
        font-size: 11px;
        font-weight: 850;
        border: 1px solid rgba(255,255,255,0.1);
      }
      .progress {
        height: 6px;
        border-radius: 999px;
        background: rgba(255,255,255,0.1);
        overflow: hidden;
      }
      .progress div { height: 100%; border-radius: inherit; transition: width 0.5s ease; }

      .map-layout {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 350px;
        gap: 16px;
        align-items: start;
      }
      .side-panel { display: flex; flex-direction: column; gap: 16px; }
      .heatmap-card {
        background:
          linear-gradient(135deg, rgba(239,68,68,0.05), rgba(59,130,246,0.05) 42%, rgba(16,185,129,0.05)),
          var(--panel);
      }
      .heat-summary {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        justify-content: flex-end;
      }
      .heat-controls {
        display: flex;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
        justify-content: flex-end;
      }
      .heat-controls label {
        display: grid;
        gap: 6px;
        font-size: 11px;
        font-weight: 800;
        color: var(--muted);
      }
      .heat-controls select {
        border: 1px solid var(--line);
        background: rgba(15, 23, 42, 0.8);
        border-radius: 7px;
        padding: 6px 10px;
        font-size: 12px;
        font-weight: 700;
        color: var(--ink);
      }
      .heat-summary span {
        border: 1px solid var(--line-soft);
        background: rgba(255,255,255,0.05);
        border-radius: 999px;
        padding: 6px 9px;
        color: var(--muted);
        font-size: 11px;
        font-weight: 750;
      }
      .heat-summary strong { color: var(--ink); }
      .heat-strip {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 10px;
        margin-bottom: 14px;
      }
      .heat-leader {
        border: 1px solid var(--line);
        background: rgba(255,255,255,0.03);
        border-radius: 8px;
        min-height: 76px;
        padding: 12px;
        display: grid;
        grid-template-columns: auto minmax(0, 1fr) 8px;
        gap: 10px;
        align-items: center;
        text-align: left;
        transition: transform 0.2s ease, box-shadow 0.2s ease, background 0.2s;
      }
      .heat-leader:hover {
        transform: translateY(-4px);
        box-shadow: 0 14px 24px rgba(0,0,0,0.3);
        background: rgba(255,255,255,0.06);
      }
      .leader-rank {
        width: 32px;
        height: 32px;
        border-radius: 8px;
        display: grid;
        place-items: center;
        background: var(--bg);
        border: 1px solid var(--line);
        color: var(--ink);
        font-size: 12px;
        font-weight: 900;
      }
      .heat-leader strong {
        display: block;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 13px;
      }
      .heat-leader small {
        display: block;
        color: var(--muted);
        font-size: 11px;
        margin-top: 4px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .heat-leader i {
        width: 8px;
        height: 46px;
        border-radius: 99px;
        display: block;
      }
      .tile-grid {
        display: grid;
        grid-template-columns: repeat(16, minmax(0, 1fr));
        grid-auto-flow: dense;
        grid-auto-rows: 54px;
        gap: 8px;
      }
      .risk-tile {
        min-height: 54px;
        border: 1px solid rgba(255,255,255,0.1);
        border-radius: 7px;
        color: var(--tile-text);
        padding: 8px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        align-items: flex-start;
        text-align: left;
        position: relative;
        overflow: hidden;
        background: var(--tile-bg);
        box-shadow:
          inset 0 0 0 1px rgba(255,255,255,0.05),
          0 4px 10px rgba(0,0,0,0.2);
        transition: transform 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease;
      }
      .risk-tile::before {
        content: "";
        position: absolute;
        inset: 0;
        background:
          linear-gradient(145deg, rgba(255,255,255,0.15), rgba(255,255,255,0.02)),
          var(--tile-color);
        opacity: calc(var(--tile-alpha) * 0.4);
      }
      .risk-tile::after {
        content: "";
        position: absolute;
        right: -18px;
        top: -18px;
        width: 52px;
        height: 52px;
        border-radius: 50%;
        background: var(--tile-color);
        opacity: 0.25;
        filter: blur(8px);
      }
      .tile-xl { grid-column: span 3; grid-row: span 2; }
      .tile-lg { grid-column: span 2; grid-row: span 2; }
      .tile-md { grid-column: span 2; }
      .tile-sm { grid-column: span 1; }
      .risk-tile:hover, .risk-tile.selected {
        transform: translateY(-3px) scale(1.02);
        box-shadow: 0 12px 24px rgba(0,0,0,0.4), 0 0 0 1px var(--tile-color);
        z-index: 2;
      }
      .risk-tile.selected {
        outline: 2px solid var(--neon-blue);
        outline-offset: 2px;
      }
      .tile-rank {
        color: rgba(255,255,255,0.6);
        font-size: 10px;
        font-weight: 900;
        position: relative;
        z-index: 1;
      }
      .tile-name {
        display: block;
        width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 11px;
        font-weight: 850;
        position: relative;
        z-index: 1;
        color: #fff;
        text-shadow: 0 1px 2px rgba(0,0,0,0.8);
      }
      .tile-state {
        display: block;
        width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        color: rgba(255,255,255,0.7);
        font-size: 9px;
        font-weight: 800;
        position: relative;
        z-index: 1;
      }
      .tile-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        width: 100%;
        position: relative;
        z-index: 1;
      }
      .tile-value {
        color: rgba(255,255,255,0.9);
        font-size: 11px;
        font-weight: 900;
        text-shadow: 0 1px 2px rgba(0,0,0,0.5);
      }
      .tile-risk {
        max-width: 58px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        border-radius: 999px;
        background: rgba(0,0,0,0.4);
        border: 1px solid rgba(255,255,255,0.1);
        color: var(--tile-text);
        font-size: 9px;
        font-weight: 900;
        line-height: 1;
        padding: 4px 6px;
      }
      .tile-xl .tile-name { font-size: 14px; white-space: normal; }
      .tile-lg .tile-name { font-size: 13px; white-space: normal; }
      .tile-xl .tile-state, .tile-lg .tile-state { font-size: 10px; }
      .heat-scale {
        display: grid;
        grid-template-columns: auto 1fr auto;
        align-items: center;
        gap: 8px;
        margin-bottom: 14px;
        color: var(--muted);
        font-size: 11px;
        font-weight: 800;
      }
      .heat-scale div {
        height: 8px;
        border-radius: 999px;
        background: linear-gradient(90deg, var(--neon-green), var(--neon-orange), var(--neon-red));
        box-shadow: inset 0 1px 2px rgba(0,0,0,0.3);
      }
      .detail-stack { display: flex; flex-direction: column; gap: 14px; }
      .detail-stack h3 { margin: 0 0 8px; font-size: 20px; line-height: 1.15; color: #fff; }
      .detail-row {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        color: var(--muted);
        font-size: 13px;
        border-bottom: 1px solid var(--line-soft);
        padding-bottom: 8px;
      }
      .detail-row strong { color: var(--ink); text-align: right; }
      .detail-caption { color: var(--muted); font-size: 12px; font-weight: 750; margin-bottom: 8px; }
      .legend-stack { display: grid; gap: 10px; }
      .legend-stack div { display: flex; align-items: center; gap: 8px; color: var(--muted); font-size: 13px; }
      .legend-dot { width: 10px; height: 10px; border-radius: 3px; }

      .toolbar {
        justify-content: space-between;
        gap: 16px;
        margin-bottom: 16px;
      }
      .segmented {
        display: flex;
        gap: 4px;
        background: rgba(255,255,255,0.03);
        border: 1px solid var(--line-soft);
        border-radius: 8px;
        padding: 4px;
      }
      .segmented button {
        border: 0;
        background: transparent;
        border-radius: 6px;
        padding: 8px 12px;
        color: var(--muted);
        font-size: 12px;
        font-weight: 800;
      }
      .segmented button:hover { color: var(--ink); }
      .segmented button.active { background: rgba(255,255,255,0.1); color: white; box-shadow: 0 2px 8px rgba(0,0,0,0.2); }

      .model-card { position: relative; }
      .model-card.best { border-color: rgba(96, 165, 250, 0.4); box-shadow: 0 0 0 1px rgba(96, 165, 250, 0.2), 0 8px 24px rgba(0,0,0,0.3); }
      .model-title {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      .model-title h3 { margin: 0; font-size: 16px; color: #fff; }
      .model-title span {
        background: rgba(59, 130, 246, 0.2);
        color: var(--neon-blue);
        border-radius: 999px;
        padding: 4px 8px;
        font-size: 11px;
        font-weight: 850;
        border: 1px solid rgba(59, 130, 246, 0.3);
      }

      .table-controls { gap: 8px; }
      .table-controls input, .table-controls select {
        height: 38px;
        border: 1px solid var(--line);
        background: rgba(15, 23, 42, 0.8);
        border-radius: 7px;
        padding: 0 12px;
        color: var(--ink);
        transition: border-color 0.2s;
      }
      .table-controls input:focus, .table-controls select:focus {
        border-color: var(--neon-blue);
        outline: none;
      }
      .table-controls input { min-width: 260px; }
      .table-meta {
        padding: 12px 16px;
        border-bottom: 1px solid var(--line);
        color: var(--muted);
        font-size: 12px;
        font-weight: 750;
        background: rgba(0,0,0,0.2);
      }
      .table-wrap { overflow: auto; max-height: calc(100vh - 260px); }
      table { width: 100%; border-collapse: separate; border-spacing: 0; min-width: 980px; }
      th {
        position: sticky;
        top: 0;
        z-index: 1;
        background: rgba(15, 23, 42, 0.95);
        backdrop-filter: blur(8px);
        color: var(--muted);
        font-size: 11px;
        text-align: left;
        text-transform: uppercase;
        padding: 12px 14px;
        border-bottom: 1px solid var(--line);
        letter-spacing: 0.5px;
      }
      td {
        padding: 12px 14px;
        border-bottom: 1px solid var(--line-soft);
        font-size: 13px;
        vertical-align: middle;
      }
      tbody tr { transition: background 0.2s; }
      tbody tr:hover { background: rgba(255,255,255,0.03); }
      td strong { display: block; color: #fff; }
      td span { display: block; color: var(--soft); font-size: 11px; margin-top: 3px; }
      .numeric { text-align: right; font-variant-numeric: tabular-nums; }
      .emphasis { font-weight: 850; }
      .mono { font-family: "SFMono-Regular", Consolas, monospace; color: var(--muted); font-size: 12px; }
      .accuracy-cell {
        display: grid;
        grid-template-columns: minmax(80px, 1fr) 42px;
        align-items: center;
        gap: 8px;
      }
      .accuracy-cell span {
        margin: 0;
        color: var(--muted);
        font-size: 12px;
        text-align: right;
      }

      footer {
        display: flex;
        justify-content: space-between;
        gap: 16px;
        padding: 12px 32px;
        background: var(--nav);
        border-top: 1px solid var(--line);
        color: var(--soft);
        font-size: 12px;
      }

      @media (max-width: 1180px) {
        .metric-grid, .model-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .span-5, .span-6, .span-7 { grid-column: span 12; }
        .map-layout { grid-template-columns: 1fr; }
        .tile-grid { grid-template-columns: repeat(8, minmax(0, 1fr)); }
      }

      @media (max-width: 820px) {
        .topbar, .hero-strip, .toolbar, footer {
          align-items: flex-start;
          flex-direction: column;
        }
        .topbar { height: auto; padding: 14px 16px; }
        .tabs { width: 100%; overflow-x: auto; }
        .page, .hero-strip { padding-left: 16px; padding-right: 16px; }
        .metric-grid, .model-grid { grid-template-columns: 1fr; }
        .tile-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
        .table-controls { width: 100%; flex-direction: column; align-items: stretch; }
        .table-controls input { min-width: 0; width: 100%; }
        .rank-row { grid-template-columns: 1fr 70px; }
        .rank-row .progress { grid-column: 1 / -1; }
        .rank-value { text-align: left; }
      }
    `}</style>
  );
}
