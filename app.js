const shell = document.getElementById("appShell");
const sidebar = document.getElementById("sidebar");
const sidebarToggle = document.getElementById("sidebarToggle");
const navItems = [...document.querySelectorAll(".nav-item[data-view]")];
const views = [...document.querySelectorAll("[data-view-panel]")];
const currentViewLabel = document.getElementById("currentViewLabel");
const overlay = document.getElementById("overlay");
const chatDrawer = document.getElementById("chatDrawer");
const chatFab = document.getElementById("chatFab");
const closeChat = document.getElementById("closeChat");
const toast = document.getElementById("toast");
const themeToggle = document.getElementById("themeToggle");
const themeToggleInline = document.getElementById("themeToggleInline");
const notifBell = document.getElementById("notifBell");
const mobileNavBtn = document.getElementById("mobileNavBtn");

const state = {
  view: "dashboard",
  dark: false
};

const labels = {
  dashboard: "Dashboard",
  advisory: "Plantation Advisory",
  weather: "Weather",
  flood: "Flood Alerts",
  risk: "Farm Risk",
  wildlife: "Wildlife Detection",
  schemes: "Government Schemes",
  equipment: "Equipment Rental",
  forum: "Community Forum",
  news: "Agriculture News",
  profile: "Farmer Profile",
  notifications: "Notifications",
  settings: "Settings"
};

const chartData = {
  rainChart: [12, 18, 22, 34, 28, 39, 31, 42],
  yieldChart: [22, 26, 28, 31, 35, 41, 44, 48],
  diseaseChart: [8, 12, 11, 15, 19, 16, 13, 12],
  profitChart: [18, 21, 24, 20, 27, 32, 36, 39],
  windChart: [9, 14, 11, 16, 13, 15, 12, 14],
  rainGraph: [8, 14, 18, 23, 21, 27, 31, 28],
  tempGraph: [24, 25, 26, 28, 29, 30, 29, 27],
  riskRadar: [84, 63, 55, 47, 36, 42],
  incomeChart: [14, 18, 17, 21, 26, 24, 29, 33],
  expenseChart: [10, 12, 13, 14, 18, 16, 17, 19]
};

const forecastDays = [
  ["Mon", "🌦", "28° / 24°"],
  ["Tue", "⛈", "27° / 23°"],
  ["Wed", "🌧", "26° / 22°"],
  ["Thu", "☁️", "28° / 23°"],
  ["Fri", "🌤", "29° / 24°"],
  ["Sat", "🌧", "27° / 22°"],
  ["Sun", "⛅", "28° / 23°"]
];

function showToast(message) {
  toast.textContent = message;
  toast.classList.remove("hidden");
  window.clearTimeout(showToast._timer);
  showToast._timer = window.setTimeout(() => toast.classList.add("hidden"), 2200);
}

function setView(view) {
  state.view = view;
  navItems.forEach((btn) => btn.classList.toggle("active", btn.dataset.view === view));
  views.forEach((panel) => panel.classList.toggle("active", panel.dataset.viewPanel === view));
  currentViewLabel.textContent = labels[view] || "Dashboard";
  if (window.innerWidth <= 900) {
    shell.classList.add("sidebar-collapsed");
  }
}

function toggleChat(open) {
  const shouldOpen = typeof open === "boolean" ? open : chatDrawer.classList.contains("hidden");
  chatDrawer.classList.toggle("hidden", !shouldOpen);
  overlay.classList.toggle("hidden", !shouldOpen);
}

function toggleTheme(force) {
  state.dark = typeof force === "boolean" ? force : !state.dark;
  document.body.classList.toggle("dark", state.dark);
  localStorage.setItem("krishimitra-theme", state.dark ? "dark" : "light");
}

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = (angleDeg - 90) * Math.PI / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad)
  };
}

function describeArc(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? "0" : "1";
  return ["M", start.x, start.y, "A", r, r, 0, largeArc, 0, end.x, end.y].join(" ");
}

function linePath(values, width, height, padding = 16) {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const innerW = width - padding * 2;
  const innerH = height - padding * 2;
  const step = values.length > 1 ? innerW / (values.length - 1) : 0;
  const points = values.map((value, i) => {
    const normalized = max === min ? 0.5 : (value - min) / (max - min);
    const x = padding + i * step;
    const y = height - padding - normalized * innerH;
    return [x, y];
  });
  return points.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(" ");
}

function areaPath(values, width, height, padding = 16) {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const innerW = width - padding * 2;
  const innerH = height - padding * 2;
  const step = values.length > 1 ? innerW / (values.length - 1) : 0;
  const points = values.map((value, i) => {
    const normalized = max === min ? 0.5 : (value - min) / (max - min);
    const x = padding + i * step;
    const y = height - padding - normalized * innerH;
    return [x, y];
  });
  const baseY = height - padding;
  const path = [`M ${padding} ${baseY}`];
  points.forEach((p, i) => path.push(`${i === 0 ? "L" : "L"} ${p[0].toFixed(2)} ${p[1].toFixed(2)}`));
  path.push(`L ${(width - padding).toFixed(2)} ${baseY}`);
  path.push("Z");
  return path.join(" ");
}

function barRects(values, width, height, padding = 16) {
  const max = Math.max(...values);
  const innerW = width - padding * 2;
  const innerH = height - padding * 2;
  const barW = innerW / values.length * 0.66;
  const gap = innerW / values.length;
  return values.map((value, i) => {
    const normalized = max === 0 ? 0 : value / max;
    const h = normalized * innerH;
    const x = padding + i * gap + (gap - barW) / 2;
    const y = height - padding - h;
    return `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${barW.toFixed(2)}" height="${h.toFixed(2)}" rx="7"></rect>`;
  }).join("");
}

function renderChart(svgId, values, type = "line", color = "var(--green)") {
  const svg = document.getElementById(svgId);
  if (!svg) return;
  const width = 320;
  const height = 160;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const gridYs = [20, 56, 92, 128];
  const grid = gridYs.map((y) => `<line x1="16" y1="${y}" x2="304" y2="${y}" stroke="rgba(93,111,101,.16)" stroke-width="1"/>`).join("");
  let body = "";
  if (type === "bar") {
    body = `<g fill="${color}">${barRects(values, width, height)}</g>`;
  } else if (type === "radar") {
    const center = { x: 160, y: 80 };
    const radius = 54;
    const points = values.map((value, i) => {
      const angle = (Math.PI * 2 * i) / values.length - Math.PI / 2;
      const normalized = value / 100;
      return [center.x + Math.cos(angle) * radius * normalized, center.y + Math.sin(angle) * radius * normalized];
    });
    const polygon = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(" ") + " Z";
    body = `
      <g opacity="0.9">
        ${Array.from({ length: values.length }, (_, i) => {
          const angle = (Math.PI * 2 * i) / values.length - Math.PI / 2;
          const x = center.x + Math.cos(angle) * radius;
          const y = center.y + Math.sin(angle) * radius;
          return `<line x1="${center.x}" y1="${center.y}" x2="${x.toFixed(2)}" y2="${y.toFixed(2)}" stroke="rgba(93,111,101,.18)" stroke-width="1"/>`;
        }).join("")}
        <path d="${polygon}" fill="rgba(46,125,50,.20)" stroke="rgba(46,125,50,.9)" stroke-width="2"></path>
        ${points.map(([x, y]) => `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="4.4" fill="${color}"/>`).join("")}
      </g>
    `;
  } else {
    const d = linePath(values, width, height);
    const area = areaPath(values, width, height);
    body = `
      <path d="${area}" fill="rgba(46,125,50,.16)"></path>
      <path d="${d}" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"></path>
      ${values.map((value, i) => {
        const step = values.length > 1 ? (width - 32) / (values.length - 1) : 0;
        const maxV = Math.max(...values);
        const minV = Math.min(...values);
        const normalized = maxV === minV ? 0.5 : (value - minV) / (maxV - minV);
        const x = 16 + i * step;
        const y = height - 16 - normalized * (height - 32);
        return `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="4" fill="${color}" stroke="#fff" stroke-width="2"/>`;
      }).join("")}
    `;
  }
  svg.innerHTML = `
    <defs>
      <linearGradient id="${svgId}-grad" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0%" stop-color="#66bb6a" />
        <stop offset="100%" stop-color="#2e7d32" />
      </linearGradient>
    </defs>
    <g>${grid}</g>
    ${body}
  `;
}

function renderForecast() {
  const strip = document.getElementById("forecastStrip");
  if (!strip) return;
  strip.innerHTML = forecastDays.map(([day, icon, temp]) => `
    <div class="forecast-card">
      <span>${day}</span>
      <div style="font-size:1.6rem; margin-top:6px">${icon}</div>
      <strong>${temp}</strong>
    </div>
  `).join("");
}

function initCharts() {
  renderChart("rainChart", chartData.rainChart, "line", "#2e7d32");
  renderChart("yieldChart", chartData.yieldChart, "line", "#66bb6a");
  renderChart("diseaseChart", chartData.diseaseChart, "bar", "#f9a825");
  renderChart("profitChart", chartData.profitChart, "area", "#0288d1");
  renderChart("windChart", chartData.windChart, "line", "#0288d1");
  renderChart("rainGraph", chartData.rainGraph, "area", "#2e7d32");
  renderChart("tempGraph", chartData.tempGraph, "line", "#d32f2f");
  renderChart("riskRadar", chartData.riskRadar, "radar", "#2e7d32");
  renderChart("incomeChart", chartData.incomeChart, "bar", "#66bb6a");
  renderChart("expenseChart", chartData.expenseChart, "area", "#d32f2f");
}

navItems.forEach((btn) => btn.addEventListener("click", () => setView(btn.dataset.view)));

document.querySelectorAll("[data-view-target]").forEach((btn) => {
  btn.addEventListener("click", () => setView(btn.dataset.viewTarget));
});

document.querySelectorAll("[data-action]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const action = btn.dataset.action;
    if (action === "open-chat") toggleChat(true);
    if (action === "generate-report") showToast("Farm report generated and queued for download.");
    if (action === "focus-map") showToast("Map layers focused on flood and station overlays.");
  });
});

sidebarToggle.addEventListener("click", () => {
  shell.classList.toggle("sidebar-collapsed");
});
if (mobileNavBtn) {
  mobileNavBtn.addEventListener("click", () => {
    shell.classList.toggle("sidebar-collapsed");
  });
}

chatFab.addEventListener("click", () => toggleChat(true));
closeChat.addEventListener("click", () => toggleChat(false));
overlay.addEventListener("click", () => toggleChat(false));

themeToggle.addEventListener("click", () => toggleTheme());
if (themeToggleInline) {
  themeToggleInline.addEventListener("click", () => toggleTheme());
}

notifBell.addEventListener("click", () => {
  setView("notifications");
  showToast("You have 7 unread priority notifications.");
});

document.querySelectorAll(".rec-actions button, .post-actions button, .primary-btn, .secondary-btn, .text-btn, .tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (btn.textContent.includes("Apply Now")) showToast("Application draft opened.");
    if (btn.textContent.includes("Mark Complete")) showToast("Task marked complete.");
    if (btn.textContent.includes("Dismiss")) showToast("Recommendation dismissed.");
    if (btn.textContent.includes("Rent Now")) showToast("Rental flow started.");
    if (btn.textContent.includes("Bookmark")) showToast("Saved to your bookmarks.");
    if (btn.textContent.includes("Share")) showToast("Share sheet opened.");
    if (btn.textContent.includes("Read More")) showToast("Article opened in reading mode.");
    if (btn.textContent.includes("Generate Farm Report")) showToast("Generating report with latest data.");
    if (btn.textContent.includes("Ask AI")) toggleChat(true);
  });
});

document.querySelectorAll(".prompt").forEach((btn) => {
  btn.addEventListener("click", () => {
    toggleChat(true);
    showToast(`Prompt loaded: ${btn.textContent}`);
  });
});

window.addEventListener("resize", () => {
  if (window.innerWidth > 900) shell.classList.remove("sidebar-collapsed");
  if (window.innerWidth <= 900 && !shell.classList.contains("sidebar-collapsed")) {
    shell.classList.add("sidebar-collapsed");
  }
});

const savedTheme = localStorage.getItem("krishimitra-theme");
toggleTheme(savedTheme ? savedTheme === "dark" : false);
setView("dashboard");
renderForecast();
initCharts();

// Keep the dashboard feeling alive with subtle data updates.
setInterval(() => {
  const score = document.querySelector(".ring-value strong");
  if (!score) return;
  const current = Number(score.textContent);
  const next = Math.max(78, Math.min(91, current + (Math.random() > 0.5 ? 1 : -1)));
  score.textContent = next;
}, 8000);
