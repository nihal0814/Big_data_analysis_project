import re

file_path = 'src/App.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Update TABS
content = content.replace(
    'const TABS = ["Overview", "Heatmap", "Trends", "Model", "Predictions"];',
    'const TABS = ["Overview", "Heatmap", "Trends", "District", "Model", "Predictions"];'
)

# 2. Update useAPI
use_api_old = """  const load = useCallback(() => {
    setLoading(true);
    setError(null);"""

use_api_new = """  const load = useCallback(() => {
    if (!endpoint) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);"""
content = content.replace(use_api_old, use_api_new)

# 3. Add DistrictTab Component before AppChrome
district_tab_code = """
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

function AppChrome"""
content = content.replace("function AppChrome", district_tab_code)

# 4. Inject Tab in App()
app_render_old = """        {tab === "Trends" && <TrendsTab />}
        {tab === "Model" && <ModelTab />}"""
app_render_new = """        {tab === "Trends" && <TrendsTab />}
        {tab === "District" && <DistrictTab />}
        {tab === "Model" && <ModelTab />}"""
content = content.replace(app_render_old, app_render_new)


with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

print("District Tab Added successfully.")
