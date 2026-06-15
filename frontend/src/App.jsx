import { useState, useCallback } from "react";
import axios from "axios";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Bar, Line, Doughnut } from "react-chartjs-2";

ChartJS.register(
  CategoryScale, LinearScale, BarElement, LineElement, PointElement,
  ArcElement, Title, Tooltip, Legend, Filler
);

const CHART_DEFAULTS = {
  responsive: true,
  maintainAspectRatio: true,
  plugins: {
    legend: { labels: { color: "#7b80a0", font: { size: 12 } } },
    tooltip: {
      backgroundColor: "#22263a",
      borderColor: "#2e3250",
      borderWidth: 1,
      titleColor: "#e8eaf6",
      bodyColor: "#7b80a0",
    },
  },
  scales: {
    x: { ticks: { color: "#7b80a0" }, grid: { color: "#2e3250" } },
    y: { ticks: { color: "#7b80a0" }, grid: { color: "#2e3250" } },
  },
};

/* ── Grade badge ── */
function GradeBadge({ grade }) {
  const labels = { A: "Excellent", B: "Good", C: "Fair", D: "Poor", F: "Critical" };
  return (
    <div className="grade-row">
      <div className={`grade-badge grade-${grade}`}>{grade}</div>
      <div className="grade-label">
        <h3>Performance Grade: {grade}</h3>
        <p>{labels[grade] || "Unknown"} — based on P95 latency and error rate</p>
      </div>
    </div>
  );
}

/* ── Metric card ── */
function MetricCard({ label, value, unit }) {
  return (
    <div className="metric-card">
      <span className="metric-label">{label}</span>
      <span className="metric-value">{value}</span>
      {unit && <span className="metric-unit">{unit}</span>}
    </div>
  );
}

/* ── Latency Percentile Bar Chart ── */
function PercentileChart({ summary }) {
  const keys = ["latency_p50", "latency_p75", "latency_p90", "latency_p95", "latency_p99"];
  const labels = ["P50", "P75", "P90", "P95", "P99"];
  const data = {
    labels,
    datasets: [{
      label: "Latency (ms)",
      data: keys.map(k => summary[k]),
      backgroundColor: [
        "rgba(0,212,170,0.7)", "rgba(108,99,255,0.7)", "rgba(255,166,43,0.7)",
        "rgba(255,100,43,0.7)", "rgba(255,77,109,0.7)"
      ],
      borderColor: [
        "#00d4aa", "#6c63ff", "#ffa62b", "#ff642b", "#ff4d6d"
      ],
      borderWidth: 2,
      borderRadius: 6,
    }],
  };
  return (
    <Bar
      data={data}
      options={{
        ...CHART_DEFAULTS,
        plugins: { ...CHART_DEFAULTS.plugins, legend: { display: false } },
        scales: {
          ...CHART_DEFAULTS.scales,
          y: { ...CHART_DEFAULTS.scales.y, title: { display: true, text: "ms", color: "#7b80a0" } },
        },
      }}
    />
  );
}

/* ── Latency Over Time Line Chart ── */
function TimelineChart({ timeline }) {
  if (!timeline || timeline.length === 0) return <p style={{ color: "var(--muted)" }}>No timeline data.</p>;
  const data = {
    labels: timeline.map(t => `${t.second}s`),
    datasets: [
      {
        label: "Avg Latency (ms)",
        data: timeline.map(t => t.avg_latency.toFixed(1)),
        borderColor: "#6c63ff",
        backgroundColor: "rgba(108,99,255,0.12)",
        tension: 0.4,
        fill: true,
        yAxisID: "y",
      },
      {
        label: "RPS",
        data: timeline.map(t => t.rps),
        borderColor: "#00d4aa",
        backgroundColor: "rgba(0,212,170,0.08)",
        tension: 0.4,
        fill: false,
        yAxisID: "y1",
        borderDash: [4, 4],
      },
    ],
  };
  return (
    <Line
      data={data}
      options={{
        ...CHART_DEFAULTS,
        scales: {
          x: CHART_DEFAULTS.scales.x,
          y: {
            ...CHART_DEFAULTS.scales.y,
            position: "left",
            title: { display: true, text: "Latency (ms)", color: "#7b80a0" },
          },
          y1: {
            ...CHART_DEFAULTS.scales.y,
            position: "right",
            grid: { drawOnChartArea: false },
            title: { display: true, text: "RPS", color: "#7b80a0" },
          },
        },
      }}
    />
  );
}

/* ── Status Code Donut Chart ── */
function StatusDonut({ breakdown }) {
  const entries = Object.entries(breakdown);
  if (!entries.length) return <p style={{ color: "var(--muted)" }}>No data.</p>;

  const palette = ["#00d4aa", "#6c63ff", "#ffa62b", "#ff642b", "#ff4d6d", "#7b80a0"];
  const data = {
    labels: entries.map(([k]) => `HTTP ${k}`),
    datasets: [{
      data: entries.map(([, v]) => v),
      backgroundColor: palette.slice(0, entries.length).map(c => c + "cc"),
      borderColor: palette.slice(0, entries.length),
      borderWidth: 2,
    }],
  };
  return (
    <Doughnut
      data={data}
      options={{
        ...CHART_DEFAULTS,
        cutout: "60%",
        scales: {},
        plugins: {
          ...CHART_DEFAULTS.plugins,
          legend: { position: "bottom", labels: { color: "#7b80a0", padding: 16, font: { size: 12 } } },
        },
      }}
    />
  );
}

/* ── Raw Results Table ── */
function ResultsTable({ rawResults }) {
  if (!rawResults || rawResults.length === 0) return null;
  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Status</th>
            <th>Latency (ms)</th>
            <th>Error</th>
            <th>Timestamp</th>
          </tr>
        </thead>
        <tbody>
          {rawResults.map((r, i) => {
            const sc = r.status_code;
            const cls = !sc || r.error ? "status-err" : sc >= 400 ? "status-warn" : "status-ok";
            return (
              <tr key={i}>
                <td style={{ color: "var(--muted)" }}>{i + 1}</td>
                <td className={cls}>{sc ?? "—"}</td>
                <td>{r.latency_ms}</td>
                <td style={{ color: "var(--danger)", fontSize: "0.78rem", maxWidth: 340, overflow: "hidden", textOverflow: "ellipsis" }}>
                  {r.error ?? "—"}
                </td>
                <td style={{ color: "var(--muted)" }}>{new Date(r.timestamp * 1000).toISOString().split("T")[1].replace("Z", "")}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ── Header Pair Editor ── */
function HeadersEditor({ headers, setHeaders }) {
  const add = () => setHeaders(h => [...h, { key: "", value: "" }]);
  const remove = i => setHeaders(h => h.filter((_, idx) => idx !== i));
  const update = (i, field, val) =>
    setHeaders(h => h.map((item, idx) => idx === i ? { ...item, [field]: val } : item));

  return (
    <div className="headers-list">
      {headers.map((h, i) => (
        <div className="header-row" key={i}>
          <input
            type="text"
            placeholder="Key"
            value={h.key}
            onChange={e => update(i, "key", e.target.value)}
          />
          <input
            type="text"
            placeholder="Value"
            value={h.value}
            onChange={e => update(i, "value", e.target.value)}
          />
          <button className="icon-btn danger" onClick={() => remove(i)} title="Remove">×</button>
        </div>
      ))}
      <button className="add-btn" onClick={add}>+ Add Header</button>
    </div>
  );
}

/* ══════════════════════════════════════════
   Main App
   ══════════════════════════════════════════ */
export default function App() {
  const [url, setUrl] = useState("https://httpbin.org/get");
  const [method, setMethod] = useState("GET");
  const [headers, setHeaders] = useState([]);
  const [body, setBody] = useState("");
  const [concurrentUsers, setConcurrentUsers] = useState(10);
  const [duration, setDuration] = useState(15);
  const [rampUp, setRampUp] = useState(3);

  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(null);
  const [error, setError] = useState(null);

  const headersObj = Object.fromEntries(
    headers.filter(h => h.key.trim()).map(h => [h.key.trim(), h.value.trim()])
  );

  const runTest = useCallback(async (quick = false) => {
    setLoading(true);
    setError(null);
    setReport(null);
    try {
      const payload = {
        url,
        method,
        headers: headersObj,
        body: body.trim() || null,
        concurrent_users: concurrentUsers,
        duration_seconds: duration,
        ramp_up_seconds: rampUp,
      };
      const endpoint = quick ? "/test/quick" : "/test";
      const res = await axios.post(endpoint, payload, { timeout: 120000 });
      setReport(res.data);
    } catch (err) {
      const msg = err.response?.data?.detail || err.message || "Unknown error";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [url, method, headersObj, body, concurrentUsers, duration, rampUp]);

  const summary = report?.summary;
  const grade = report?.performance_grade;

  return (
    <div className="app">
      {/* ── Header ── */}
      <header className="header">
        <h1>⚡ API Load Tester</h1>
        <p>Stress-test any REST endpoint — concurrent users, latency percentiles, visual report</p>
        <div className="safety-note">
          ⚠️ Only test APIs you own or have explicit written permission to test
        </div>
      </header>

      {/* ── Config Form ── */}
      <div className="card">
        <div className="form-grid">
          {/* URL */}
          <div className="form-group full">
            <label>Target URL</label>
            <input
              type="url"
              value={url}
              onChange={e => setUrl(e.target.value)}
              placeholder="https://api.example.com/endpoint"
            />
          </div>

          {/* Method */}
          <div className="form-group">
            <label>HTTP Method</label>
            <select value={method} onChange={e => setMethod(e.target.value)}>
              {["GET", "POST", "PUT", "PATCH", "DELETE"].map(m => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </div>

          {/* Concurrent users */}
          <div className="form-group">
            <label>Concurrent Users</label>
            <div className="slider-row">
              <input
                type="range" min={1} max={100} value={concurrentUsers}
                onChange={e => setConcurrentUsers(+e.target.value)}
              />
              <span className="slider-val">{concurrentUsers}</span>
            </div>
          </div>

          {/* Duration */}
          <div className="form-group">
            <label>Duration (seconds)</label>
            <div className="slider-row">
              <input
                type="range" min={5} max={60} value={duration}
                onChange={e => setDuration(+e.target.value)}
              />
              <span className="slider-val">{duration}s</span>
            </div>
          </div>

          {/* Ramp-up */}
          <div className="form-group">
            <label>Ramp-up (seconds)</label>
            <div className="slider-row">
              <input
                type="range" min={0} max={Math.min(30, duration)} value={rampUp}
                onChange={e => setRampUp(+e.target.value)}
              />
              <span className="slider-val">{rampUp}s</span>
            </div>
          </div>

          {/* Headers */}
          <div className="form-group full">
            <label>Request Headers</label>
            <HeadersEditor headers={headers} setHeaders={setHeaders} />
          </div>

          {/* Body */}
          {["POST", "PUT", "PATCH"].includes(method) && (
            <div className="form-group full">
              <label>Request Body (JSON)</label>
              <textarea
                value={body}
                onChange={e => setBody(e.target.value)}
                placeholder='{"key": "value"}'
                rows={4}
              />
            </div>
          )}
        </div>

        <div className="btn-row">
          <button className="btn btn-primary" onClick={() => runTest(false)} disabled={loading || !url}>
            {loading ? "⏳ Running…" : "▶ Run Load Test"}
          </button>
          <button className="btn btn-secondary" onClick={() => runTest(true)} disabled={loading || !url}>
            ⚡ Quick Test (5s / 10 users)
          </button>
        </div>
      </div>

      {/* ── Loading spinner ── */}
      {loading && (
        <div className="card spinner-overlay">
          <div className="spinner" />
          <p>Running load test — {duration}s at {concurrentUsers} concurrent users…</p>
          <p style={{ fontSize: "0.82rem", color: "var(--muted)" }}>Please wait, this may take up to {duration + 5} seconds</p>
        </div>
      )}

      {/* ── Error ── */}
      {error && !loading && (
        <div className="error-box">
          <strong>Error:</strong> {typeof error === "string" ? error : JSON.stringify(error)}
        </div>
      )}

      {/* ── Results ── */}
      {report && !loading && (
        <div className="results">

          {/* Grade + headline metrics */}
          <div className="card">
            <GradeBadge grade={grade} />
          </div>

          <div className="metrics-grid">
            <MetricCard label="Throughput" value={summary.throughput_rps} unit="req/sec" />
            <MetricCard label="P95 Latency" value={`${summary.latency_p95}`} unit="ms" />
            <MetricCard label="Error Rate" value={`${summary.error_rate}%`} unit="" />
            <MetricCard label="Total Requests" value={summary.total_requests} unit="" />
            <MetricCard label="P50 Latency" value={`${summary.latency_p50}`} unit="ms" />
            <MetricCard label="P99 Latency" value={`${summary.latency_p99}`} unit="ms" />
            <MetricCard label="Min Latency" value={`${summary.latency_min}`} unit="ms" />
            <MetricCard label="Max Latency" value={`${summary.latency_max}`} unit="ms" />
          </div>

          {/* Charts */}
          <div className="charts-grid">
            <div className="chart-card">
              <h3>Latency Percentiles</h3>
              <PercentileChart summary={summary} />
            </div>
            <div className="chart-card">
              <h3>Status Code Distribution</h3>
              <StatusDonut breakdown={report.status_code_breakdown} />
            </div>
          </div>

          <div className="card">
            <h3 className="section-title">Latency + RPS Over Time</h3>
            <TimelineChart timeline={report.timeline} />
          </div>

          {/* Histogram */}
          <div className="card">
            <h3 className="section-title">Latency Histogram</h3>
            <Bar
              data={{
                labels: report.latency_histogram.map(b => b.bucket),
                datasets: [{
                  label: "Requests",
                  data: report.latency_histogram.map(b => b.count),
                  backgroundColor: "rgba(108,99,255,0.6)",
                  borderColor: "#6c63ff",
                  borderWidth: 2,
                  borderRadius: 6,
                }],
              }}
              options={{
                ...CHART_DEFAULTS,
                plugins: { ...CHART_DEFAULTS.plugins, legend: { display: false } },
                scales: {
                  x: CHART_DEFAULTS.scales.x,
                  y: { ...CHART_DEFAULTS.scales.y, title: { display: true, text: "Count", color: "#7b80a0" } },
                },
              }}
            />
          </div>

          {/* Recommendations */}
          <div className="card">
            <h3 className="section-title">Recommendations</h3>
            <ul className="recs-list">
              {report.recommendations.map((r, i) => <li key={i}>{r}</li>)}
            </ul>
          </div>

          {/* Raw results table */}
          <div className="card">
            <h3 className="section-title">Last {report.raw_results.length} Requests</h3>
            <ResultsTable rawResults={report.raw_results} />
          </div>

        </div>
      )}
    </div>
  );
}
