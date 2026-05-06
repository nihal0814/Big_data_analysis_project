import re

file_path = 'src/App.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Find the style block
style_pattern = r'(<style>\{`\n)(.*?)(    `\}</style>)'

replacement_css = """      :root {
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
      }\n"""

new_content = re.sub(style_pattern, r'\g<1>' + replacement_css + r'\g<3>', content, flags=re.DOTALL)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(new_content)

print('CSS replaced.')
