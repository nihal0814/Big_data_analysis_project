import re

file_path = 'src/App.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Replace JS color configs
content = content.replace('["#d94a3a", "#ef9f27", "#2878bd", "#6d62c7", "#148a66", "#74716a"]', '["#ff4f4f", "#ffb84d", "#4da6ff", "#9d8df1", "#2ee59d", "#94a3b8"]')

content = content.replace('High: { bg: "#fff0ed", text: "#a3261d", line: "#d94a3a" }', 'High: { bg: "rgba(255, 79, 79, 0.15)", text: "#ff8080", line: "#ff4f4f" }')
content = content.replace('Medium: { bg: "#fff5df", text: "#86520c", line: "#ef9f27" }', 'Medium: { bg: "rgba(255, 184, 77, 0.15)", text: "#ffd699", line: "#ffb84d" }')
content = content.replace('Low: { bg: "#eef8ec", text: "#276219", line: "#55a044" }', 'Low: { bg: "rgba(46, 229, 157, 0.15)", text: "#8cf2c6", line: "#2ee59d" }')

content = content.replace('"#2878bd"', '"#4da6ff"') # Blue
content = content.replace('"#6d62c7"', '"#9d8df1"') # Purple
content = content.replace('"#ef9f27"', '"#ffb84d"') # Orange
content = content.replace('"#148a66"', '"#2ee59d"') # Green
content = content.replace('"#d94a3a"', '"#ff4f4f"') # Red

# Recharts components styles
content = content.replace('stroke="#e6e4df"', 'stroke="#334155"')
content = content.replace('fill: "#74716a"', 'fill: "#94a3b8"')
content = content.replace('fill: "#403f3a"', 'fill: "#cbd5e1"')
content = content.replace('fill="#55a044"', 'fill="#2ee59d"')
content = content.replace('stroke="#55a044"', 'stroke="#2ee59d"')
content = content.replace('fill="#74716a"', 'fill="#94a3b8"')
content = content.replace('stroke="#74716a"', 'stroke="#94a3b8"')
content = content.replace('border: "1px solid #ddd8ce"', 'border: "1px solid rgba(255,255,255,0.1)", background: "rgba(15,23,42,0.9)", backdropFilter: "blur(10px)"')
content = content.replace('background: "#ede9e1"', 'background: "rgba(255, 255, 255, 0.1)"')

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

print('JS Color replacements done.')
