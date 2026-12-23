"use strict";
const $ = (id) => document.getElementById(id);
const years = Object.keys(enacted);
const funds = [
  "General Fund",
  "Special Funds",
  "Bond Funds",
  "All state funds",
];
const colors = ["#0b7669", "#69b9ac", "#f4af5b"];
const fmt = (n) => n.toLocaleString("en-US");
const money = (n) =>
  (n < 0 ? "−" : "") +
  "$" +
  (Math.abs(n) >= 1000
    ? (Math.abs(n) / 1000).toFixed(2) + "B"
    : Math.abs(n) + "M");
const pct = (n) =>
  (n !== 0 && Math.abs(n) < 0.05 ? (n < 0 ? ">−0.1" : "<0.1") : n.toFixed(1)) +
  "%";
const url = (y) =>
  "https://ebudget.ca.gov/" +
  y +
  "/pdf/Enacted/BudgetSummary/SummaryCharts.pdf#page=3";
const names = (y) =>
  y === "2026-27"
    ? [
        agencies[0],
        "Business and Consumer Services",
        "Housing and Homelessness",
        ...agencies.slice(2),
      ]
    : agencies;
const rows = (y) => {
  const raw = enacted[y];
  // Add the two published rows, including their separately rounded totals.
  return y === "2026-27"
    ? [raw[0], raw[1].map((v, i) => v + raw[2][i]), ...raw.slice(3)]
    : raw;
};
let expanded = false,
  tabular = false;
const year = () => $("fy").value,
  fund = () => Number($("fund").value);
$("fy").innerHTML = years
  .map((y) => "<option>" + y + "</option>")
  .reverse()
  .join("");
$("refs").innerHTML = years
  .map((y) => '<a href="' + url(y) + '">' + y + " PDF ↗</a>")
  .join("");
function track(values, scale) {
  return (
    '<div class="track" aria-hidden="true">' +
    values
      .map(
        (v, i) =>
          '<i style="background:' +
          (v < 0 ? "#b34827" : colors[i]) +
          ";width:" +
          (100 * Math.abs(v)) / scale +
          '%"></i>',
      )
      .join("") +
    "</div>"
  );
}
function trend(vals, index) {
  const min = Math.min(...vals),
    range = Math.max(...vals) - min;
  const points = vals.map((v, i) => [
    30 + 75 * i,
    96 - (66 * (v - min)) / range,
  ]);
  const path = "M" + points.join(" L");
  $("trend").innerHTML =
    '<svg viewBox="0 0 360 118" aria-hidden="true"><defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="#94eacc" stop-opacity=".38"/><stop offset="1" stop-color="#94eacc" stop-opacity="0"/></linearGradient></defs><path d="M30 30H330 M30 63H330 M30 96H330" stroke="#ffffff40" stroke-dasharray="3 5"/><path d="' +
    path +
    'V117H30Z" fill="url(#wash)"/><path d="' +
    path +
    '" fill="none" stroke="#9ee8cf" stroke-width="3"/>' +
    points
      .map(
        ([x, y], i) =>
          '<circle cx="' +
          x +
          '" cy="' +
          y +
          '" r="' +
          (index === i ? 6 : 4) +
          '" fill="' +
          (index === i ? "#ffbb69" : "#9ee8cf") +
          '"/><text x="' +
          x +
          '" y="' +
          (y - 13) +
          '" fill="white" font-size="12" text-anchor="middle">' +
          money(vals[i]) +
          "</text>",
      )
      .join("") +
    '</svg><div class="years">' +
    years
      .map(
        (y, i) =>
          '<button aria-label="' +
          y +
          ", $" +
          fmt(vals[i]) +
          ' million" aria-pressed="' +
          (i === index) +
          '">' +
          y +
          "</button>",
      )
      .join("") +
    "</div>";
  $("trend")
    .querySelectorAll("button")
    .forEach(
      (b, i) =>
        (b.onclick = () => {
          $("fy").value = years[i];
          render();
          $("trend").querySelectorAll("button")[i].focus();
        }),
    );
}
function detail(id) {
  const f = fund();
  $("detail").innerHTML =
    '<div class="tag">Enacted allocations</div><h2 id="detailTitle">' +
    agencies[id] +
    "</h2><p>Millions of dollars · Selected year highlighted</p><table><thead><tr><th>FY</th><th>General</th><th>Special</th><th>Bond</th><th>Total</th></tr></thead><tbody>" +
    years
      .map(
        (y) =>
          '<tr class="' +
          (y === year() ? "current" : "") +
          '"><th>' +
          y +
          "</th>" +
          rows(y)
            [id].map(
              (v, j) =>
                "<td>" + (j === f ? "<b>" + fmt(v) + "</b>" : fmt(v)) + "</td>",
            )
            .join("") +
          "</tr>",
      )
      .join("") +
    "</tbody></table><p>" +
    (id === 1 ? "The final year combines the two successor categories. " : "") +
    'Figures may differ from summed components due to rounding.</p><a href="' +
    url(year()) +
    '">View the state table ↗</a>';
  document.querySelector("dialog").showModal();
}
function render() {
  const y = year(),
    f = fund(),
    idx = years.indexOf(y),
    data = rows(y),
    total = data.at(-1);
  const vals = years.map((k) => enacted[k].at(-1)[f]),
    v = vals[idx],
    diff = v - vals[idx - 1],
    sign = diff > 0 ? "+" : "";
  $("metric").innerHTML =
    '<div class="tag">' +
    funds[f] +
    " · " +
    y +
    '</div><div class="amount">' +
    money(v) +
    '</div><div class="sub">' +
    (idx
      ? '<span class="delta">' +
        sign +
        money(diff) +
        " (" +
        sign +
        pct((100 * diff) / vals[idx - 1]) +
        ")</span> vs. " +
        years[idx - 1]
      : "First year in this series") +
    "</div>";
  trend(vals, idx);
  $("mixLabel").textContent = "Share of all state funds · " + y;
  $("mix").innerHTML =
    track(total.slice(0, 3), total[3]) +
    funds
      .slice(0, 3)
      .map(
        (name, i) =>
          '<button class="key" aria-pressed="' +
          (f === i) +
          '"><i style="background:' +
          colors[i] +
          '"></i>' +
          name +
          "<b>" +
          money(total[i]) +
          "</b><span>" +
          pct((total[i] * 100) / total[3]) +
          "</span></button>",
      )
      .join("");
  $("mix")
    .querySelectorAll("button")
    .forEach(
      (b, i) =>
        (b.onclick = () => {
          $("fund").value = f === i ? 3 : i;
          render();
          $("mix").querySelectorAll("button")[i].focus();
        }),
    );
  const ids = agencies.map((_, i) => i).sort((a, b) => data[b][f] - data[a][f]);
  const max = Math.max(...ids.map((i) => Math.abs(data[i][f])));
  const share = (i) => pct((data[i][f] * 100) / v);
  $("hint").textContent = tabular
    ? "Millions of dollars · Select a row name for its history."
    : "Select an agency for its history. Bars scale to the largest allocation." +
      (ids.some((i) => data[i][f] < 0)
        ? " Rust indicates a negative amount."
        : "");
  $("chart").setAttribute("aria-pressed", String(!tabular));
  $("table").setAttribute("aria-pressed", String(tabular));
  $("list").innerHTML = tabular
    ? "<table><thead><tr><th>Agency</th><th>Amount</th><th>Share</th></tr></thead><tbody>" +
      ids
        .map(
          (i) =>
            '<tr><th><button data-id="' +
            i +
            '">' +
            agencies[i] +
            "</button></th><td>" +
            fmt(data[i][f]) +
            "</td><td>" +
            share(i) +
            "</td></tr>",
        )
        .join("") +
      "</tbody></table>"
    : ids
        .slice(0, expanded ? 14 : 7)
        .map(
          (i) =>
            '<button class="row" data-id="' +
            i +
            '"><span>' +
            agencies[i] +
            "</span><b>" +
            money(data[i][f]) +
            "</b><small>" +
            share(i) +
            '</small><em aria-hidden="true">›</em>' +
            track([data[i][f]], max) +
            "</button>",
        )
        .join("");
  $("list")
    .querySelectorAll("button")
    .forEach((b) => (b.onclick = () => detail(+b.dataset.id)));
  $("more").hidden = tabular;
  $("more").textContent = expanded
    ? "Show top 7 ↑"
    : "Show all 14 categories ↓";
  $("more").setAttribute("aria-expanded", String(expanded));
}
$("csv").onclick = () => {
  const y = year(),
    labels = [...names(y), "Total"];
  const csv = [
    "Fiscal year,Agency,General Fund (millions),Special Funds (millions),Bond Funds (millions),Total (millions),Source",
    ...enacted[y].map((row, i) =>
      [y, '"' + labels[i] + '"', ...row, url(y)].join(","),
    ),
  ].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }),
  );
  a.download = "California-enacted-" + y + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$("close").onclick = () => document.querySelector("dialog").close();
$("more").onclick = () => {
  expanded = !expanded;
  render();
};
$("chart").onclick = () => {
  tabular = false;
  render();
};
$("table").onclick = () => {
  tabular = true;
  render();
};
$("fy").onchange = $("fund").onchange = render;
render();
