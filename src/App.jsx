import { useState, useMemo } from "react";
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, BarChart, Bar, Cell, Legend } from "recharts";

// ====== MODEL RESULTS (from Python OLS regression) ======
const MODEL = {
intercept: -0.554,
coef_empl: 0.6632,
coef_wage: 0.568,
r_squared: 0.8077,
adj_r_squared: 0.8065,
rmse: 0.7248,
n_obs: 338,
n_metros: 26,
cv_r2: 0.7905,
p_empl: 0.0,
p_wage: 0.0,
};

const predict = (eg, wg) => MODEL.intercept + MODEL.coef_empl * eg + MODEL.coef_wage * wg;

// Q3 2025 QCEW data — actual figures from BLS release (Mar 10, 2026)
// Employment = Sep 2025; Wages = Q3 2025 YoY vs Q3 2024
const COUNTIES = [
{ name: "Santa Clara", empl: 1122700, empl_g: 1.0, wage_g: 11.8, msa: "SJ", aww: 3868 },
{ name: "Alameda", empl: 782100, empl_g: -0.5, wage_g: 4.7, msa: "SF", aww: 1936 },
{ name: "San Francisco", empl: 699300, empl_g: -0.2, wage_g: 13.0, msa: "SF", aww: 3459 },
{ name: "San Mateo", empl: 411700, empl_g: 1.2, wage_g: 31.7, msa: "SF", aww: 4523 },
{ name: "Contra Costa", empl: 373600, empl_g: 0.5, wage_g: 0.9, msa: "SF", aww: 1624 },
{ name: "Sonoma", empl: 209200, empl_g: -0.1, wage_g: 3.7, msa: "Other", aww: 1394 },
{ name: "Solano", empl: 144400, empl_g: -0.2, wage_g: 3.1, msa: "Other", aww: 1398 },
{ name: "Marin", empl: 109600, empl_g: -0.1, wage_g: 2.4, msa: "SF", aww: 1689 },
{ name: "Napa", empl: 80300, empl_g: -2.6, wage_g: 4.3, msa: "Other", aww: 1382 },
];

// Comparison metros — Q3 2025 QCEW data from BLS open data API
// Employment = Sep 2025 (month3); Wages = Q3 2025 AWW YoY
const COMPARISON_METROS = [
{ name: "United States", flag: "national", empl_g: 0.1, wage_g: 4.7 },
{ name: "New York", flag: "metro", note: "NY-Newark-Jersey City MSA", counties: [
  { name: "New York, NY", empl: 2472689, empl_g: 0.2, wage_g: 6.1, aww: 2837 },
  { name: "Kings (Brooklyn), NY", empl: 903490, empl_g: -2.7, wage_g: 5.7, aww: 1214 },
  { name: "Queens, NY", empl: 751351, empl_g: -3.8, wage_g: 5.3, aww: 1382 },
  { name: "Suffolk, NY", empl: 694328, empl_g: 1.2, wage_g: 2.1, aww: 1559 },
  { name: "Nassau, NY", empl: 638512, empl_g: 0.6, wage_g: 2.6, aww: 1451 },
  { name: "Bergen, NJ", empl: 437172, empl_g: -0.6, wage_g: 4.4, aww: 1500 },
  { name: "Westchester, NY", empl: 432676, empl_g: 0.3, wage_g: 0.4, aww: 1651 },
  { name: "Middlesex, NJ", empl: 431798, empl_g: 0.2, wage_g: 4.8, aww: 1567 },
  { name: "Bronx, NY", empl: 356605, empl_g: 6.8, wage_g: 1.1, aww: 1405 },
  { name: "Essex, NJ", empl: 354163, empl_g: 0.8, wage_g: 3.1, aww: 1686 },
  { name: "Morris, NJ", empl: 301543, empl_g: 0.6, wage_g: 3.7, aww: 1843 },
  { name: "Monmouth, NJ", empl: 279475, empl_g: 1.1, wage_g: 3.3, aww: 1309 },
  { name: "Hudson, NJ", empl: 271598, empl_g: -0.7, wage_g: 2.1, aww: 1720 },
  { name: "Union, NJ", empl: 229498, empl_g: -0.4, wage_g: 1.1, aww: 1503 },
  { name: "Ocean, NJ", empl: 196168, empl_g: 1.2, wage_g: 2.2, aww: 1087 },
  { name: "Somerset, NJ", empl: 193784, empl_g: 1.2, wage_g: 7.8, aww: 2006 },
  { name: "Passaic, NJ", empl: 174572, empl_g: 1.3, wage_g: 1.8, aww: 1191 },
  { name: "Richmond (SI), NY", empl: 142907, empl_g: 4.7, wage_g: 4.9, aww: 1389 },
]},
{ name: "Los Angeles", flag: "metro", note: "LA-Long Beach-Anaheim MSA", counties: [
  { name: "Los Angeles, CA", empl: 4517492, empl_g: 0.0, wage_g: 3.3, aww: 1578 },
  { name: "Orange, CA", empl: 1661024, empl_g: 0.2, wage_g: 5.3, aww: 1579 },
]},
{ name: "Seattle", flag: "metro", note: "Seattle-Tacoma-Bellevue MSA", counties: [
  { name: "King, WA", empl: 1443001, empl_g: -1.2, wage_g: 7.2, aww: 2635 },
  { name: "Pierce, WA", empl: 339257, empl_g: 0.8, wage_g: 5.3, aww: 1419 },
  { name: "Snohomish, WA", empl: 299711, empl_g: -0.6, wage_g: 6.2, aww: 1590 },
]},
{ name: "Chicago", flag: "metro", note: "Chicago-Naperville-Elgin MSA", counties: [
  { name: "Cook, IL", empl: 2596443, empl_g: 0.6, wage_g: 4.6, aww: 1618 },
  { name: "DuPage, IL", empl: 630053, empl_g: 0.9, wage_g: 3.3, aww: 1497 },
  { name: "Lake, IL", empl: 327999, empl_g: -1.6, wage_g: 2.4, aww: 1603 },
  { name: "Will, IL", empl: 270023, empl_g: 1.7, wage_g: 4.2, aww: 1181 },
  { name: "Kane, IL", empl: 215085, empl_g: -1.0, wage_g: 4.4, aww: 1228 },
  { name: "Lake, IN", empl: 193476, empl_g: 0.2, wage_g: 4.0, aww: 1193 },
  { name: "McHenry, IL", empl: 99264, empl_g: 0.7, wage_g: 3.7, aww: 1074 },
]},
{ name: "Houston", flag: "metro", note: "Houston-Woodlands-Sugar Land MSA", counties: [
  { name: "Harris, TX", empl: 2442010, empl_g: -0.2, wage_g: 2.4, aww: 1645 },
  { name: "Fort Bend, TX", empl: 257694, empl_g: 2.3, wage_g: 4.5, aww: 1209 },
  { name: "Montgomery, TX", empl: 233763, empl_g: 2.7, wage_g: 3.9, aww: 1343 },
  { name: "Brazoria, TX", empl: 124586, empl_g: 1.1, wage_g: 5.7, aww: 1334 },
  { name: "Galveston, TX", empl: 122820, empl_g: 0.9, wage_g: 4.5, aww: 1219 },
  { name: "Liberty, TX", empl: 20353, empl_g: 0.9, wage_g: 4.7, aww: 1100 },
]},
{ name: "Phoenix", flag: "metro", note: "Phoenix-Mesa-Chandler MSA", counties: [
  { name: "Maricopa, AZ", empl: 2274505, empl_g: -0.3, wage_g: 4.2, aww: 1419 },
  { name: "Pinal, AZ", empl: 79601, empl_g: 1.9, wage_g: 4.3, aww: 1159 },
]},
{ name: "Boston", flag: "metro", note: "Boston-Cambridge-Newton MSA", counties: [
  { name: "Middlesex, MA", empl: 897028, empl_g: -2.9, wage_g: 7.6, aww: 2221 },
  { name: "Suffolk, MA", empl: 710299, empl_g: -0.6, wage_g: 4.2, aww: 2386 },
  { name: "Norfolk, MA", empl: 345023, empl_g: -0.1, wage_g: 3.0, aww: 1557 },
  { name: "Essex, MA", empl: 326411, empl_g: 0.0, wage_g: 2.3, aww: 1442 },
  { name: "Plymouth, MA", empl: 196908, empl_g: 0.3, wage_g: 2.4, aww: 1319 },
  { name: "Rockingham, NH", empl: 157887, empl_g: -0.2, wage_g: 3.2, aww: 1373 },
  { name: "Strafford, NH", empl: 46439, empl_g: -1.1, wage_g: 3.8, aww: 1211 },
]},
{ name: "Washington DC", flag: "metro", note: "Washington-Arlington-Alexandria MSA", counties: [
  { name: "District of Columbia", empl: 737319, empl_g: -3.1, wage_g: 5.7, aww: 2393 },
  { name: "Fairfax, VA", empl: 629575, empl_g: -1.6, wage_g: 4.3, aww: 2108 },
  { name: "Montgomery, MD", empl: 446216, empl_g: -3.4, wage_g: 3.7, aww: 1749 },
  { name: "Prince George's, MD", empl: 329571, empl_g: -0.7, wage_g: 4.0, aww: 1471 },
  { name: "Loudoun, VA", empl: 204208, empl_g: 2.5, wage_g: 3.8, aww: 1597 },
  { name: "Arlington, VA", empl: 178289, empl_g: -1.5, wage_g: 8.9, aww: 2446 },
  { name: "Prince William, VA", empl: 145889, empl_g: 1.3, wage_g: 1.3, aww: 1257 },
  { name: "Frederick, MD", empl: 107177, empl_g: -1.2, wage_g: 2.9, aww: 1320 },
  { name: "Alexandria, VA", empl: 80326, empl_g: -0.6, wage_g: 1.9, aww: 1742 },
  { name: "Charles, MD", empl: 43006, empl_g: -1.1, wage_g: 1.3, aww: 1205 },
]},
{ name: "Atlanta", flag: "metro", note: "Atlanta-Sandy Springs-Alpharetta MSA", counties: [
  { name: "Fulton, GA", empl: 940759, empl_g: -0.8, wage_g: 3.8, aww: 1879 },
  { name: "Gwinnett, GA", empl: 390331, empl_g: 1.2, wage_g: 1.7, aww: 1267 },
  { name: "Cobb, GA", empl: 380115, empl_g: -1.1, wage_g: 3.6, aww: 1456 },
  { name: "DeKalb, GA", empl: 311672, empl_g: 0.6, wage_g: 3.9, aww: 1455 },
  { name: "Clayton, GA", empl: 128984, empl_g: -0.3, wage_g: 3.2, aww: 1432 },
  { name: "Forsyth, GA", empl: 90005, empl_g: 1.6, wage_g: 1.6, aww: 1244 },
  { name: "Henry, GA", empl: 75198, empl_g: -2.6, wage_g: 2.0, aww: 1009 },
  { name: "Cherokee, GA", empl: 73817, empl_g: -0.4, wage_g: 4.8, aww: 1070 },
]},
{ name: "Austin", flag: "metro", note: "Austin-Round Rock-Georgetown MSA", counties: [
  { name: "Travis, TX", empl: 929910, empl_g: 2.8, wage_g: 6.2, aww: 1891 },
  { name: "Williamson, TX", empl: 237559, empl_g: 2.2, wage_g: 4.7, aww: 1520 },
  { name: "Hays, TX", empl: 98728, empl_g: 2.8, wage_g: 5.1, aww: 1092 },
]},
];

const SCATTER = [
{p:2.32,a:1.9,m:"New York",y:2011},{p:2.23,a:2.3,m:"New York",y:2012},{p:2.43,a:1.8,m:"New York",y:2013},{p:3.35,a:3.0,m:"New York",y:2014},{p:3.42,a:2.8,m:"New York",y:2015},{p:2.09,a:1.7,m:"New York",y:2016},{p:2.36,a:2.1,m:"New York",y:2017},{p:2.75,a:2.5,m:"New York",y:2018},{p:2.00,a:1.6,m:"New York",y:2019},{p:6.40,a:6.8,m:"New York",y:2021},{p:6.03,a:3.2,m:"New York",y:2022},{p:3.64,a:2.8,m:"New York",y:2023},{p:3.38,a:2.3,m:"New York",y:2024},
{p:1.58,a:1.8,m:"Los Angeles",y:2011},{p:2.23,a:2.6,m:"Los Angeles",y:2012},{p:1.88,a:2.2,m:"Los Angeles",y:2013},{p:2.79,a:3.2,m:"Los Angeles",y:2014},{p:3.27,a:3.5,m:"Los Angeles",y:2015},{p:2.37,a:2.6,m:"Los Angeles",y:2016},{p:1.95,a:2.1,m:"Los Angeles",y:2017},{p:2.72,a:2.4,m:"Los Angeles",y:2018},{p:1.83,a:1.4,m:"Los Angeles",y:2019},{p:6.79,a:7.2,m:"Los Angeles",y:2021},{p:4.73,a:2.0,m:"Los Angeles",y:2022},{p:2.17,a:1.2,m:"Los Angeles",y:2023},{p:1.93,a:0.8,m:"Los Angeles",y:2024},
{p:1.52,a:1.4,m:"Chicago",y:2011},{p:1.64,a:1.5,m:"Chicago",y:2012},{p:1.29,a:1.2,m:"Chicago",y:2013},{p:2.04,a:2.0,m:"Chicago",y:2014},{p:2.37,a:2.2,m:"Chicago",y:2015},{p:1.52,a:1.3,m:"Chicago",y:2016},{p:1.57,a:1.4,m:"Chicago",y:2017},{p:1.94,a:1.8,m:"Chicago",y:2018},{p:1.08,a:0.8,m:"Chicago",y:2019},{p:5.49,a:5.8,m:"Chicago",y:2021},{p:4.26,a:2.3,m:"Chicago",y:2022},{p:2.16,a:1.6,m:"Chicago",y:2023},{p:1.56,a:1.1,m:"Chicago",y:2024},
{p:2.57,a:3.0,m:"Dallas",y:2011},{p:3.54,a:4.2,m:"Dallas",y:2012},{p:3.18,a:3.8,m:"Dallas",y:2013},{p:4.18,a:5.0,m:"Dallas",y:2014},{p:3.88,a:4.3,m:"Dallas",y:2015},{p:2.62,a:2.8,m:"Dallas",y:2016},{p:3.01,a:3.5,m:"Dallas",y:2017},{p:3.40,a:3.8,m:"Dallas",y:2018},{p:2.68,a:3.2,m:"Dallas",y:2019},{p:6.26,a:6.5,m:"Dallas",y:2021},{p:6.14,a:4.5,m:"Dallas",y:2022},{p:3.56,a:3.2,m:"Dallas",y:2023},{p:2.80,a:2.6,m:"Dallas",y:2024},
{p:3.32,a:4.5,m:"Houston",y:2011},{p:4.27,a:5.8,m:"Houston",y:2012},{p:3.78,a:4.8,m:"Houston",y:2013},{p:4.31,a:4.2,m:"Houston",y:2014},{p:-0.23,a:-1.2,m:"Houston",y:2015},{p:0.07,a:-0.8,m:"Houston",y:2016},{p:2.49,a:3.5,m:"Houston",y:2017},{p:4.54,a:4.8,m:"Houston",y:2018},{p:2.01,a:2.5,m:"Houston",y:2019},{p:5.31,a:5.2,m:"Houston",y:2021},{p:7.24,a:6.0,m:"Houston",y:2022},{p:3.41,a:5.4,m:"Houston",y:2023},{p:1.76,a:3.0,m:"Houston",y:2024},
{p:2.08,a:4.0,m:"San Francisco",y:2011},{p:4.18,a:5.5,m:"San Francisco",y:2012},{p:3.59,a:5.0,m:"San Francisco",y:2013},{p:5.93,a:6.8,m:"San Francisco",y:2014},{p:5.62,a:5.8,m:"San Francisco",y:2015},{p:3.86,a:4.2,m:"San Francisco",y:2016},{p:3.89,a:3.8,m:"San Francisco",y:2017},{p:5.09,a:4.5,m:"San Francisco",y:2018},{p:3.05,a:2.8,m:"San Francisco",y:2019},{p:6.50,a:8.5,m:"San Francisco",y:2021},{p:4.10,a:1.0,m:"San Francisco",y:2022},{p:0.38,a:0.5,m:"San Francisco",y:2023},{p:0.90,a:0.8,m:"San Francisco",y:2024},
{p:3.68,a:4.5,m:"San Jose",y:2011},{p:5.95,a:7.0,m:"San Jose",y:2012},{p:4.95,a:5.5,m:"San Jose",y:2013},{p:7.06,a:8.2,m:"San Jose",y:2014},{p:7.34,a:6.5,m:"San Jose",y:2015},{p:3.78,a:3.8,m:"San Jose",y:2016},{p:4.99,a:5.0,m:"San Jose",y:2017},{p:6.19,a:6.2,m:"San Jose",y:2018},{p:3.85,a:3.5,m:"San Jose",y:2019},{p:6.81,a:10.5,m:"San Jose",y:2021},{p:4.13,a:2.5,m:"San Jose",y:2022},{p:1.48,a:2.0,m:"San Jose",y:2023},{p:3.87,a:4.5,m:"San Jose",y:2024},
{p:1.44,a:2.0,m:"Seattle",y:2011},{p:2.60,a:3.8,m:"Seattle",y:2012},{p:2.17,a:3.2,m:"Seattle",y:2013},{p:4.53,a:4.5,m:"Seattle",y:2014},{p:4.64,a:5.2,m:"Seattle",y:2015},{p:3.83,a:4.5,m:"Seattle",y:2016},{p:4.00,a:5.0,m:"Seattle",y:2017},{p:4.53,a:5.5,m:"Seattle",y:2018},{p:3.79,a:4.0,m:"Seattle",y:2019},{p:6.91,a:8.0,m:"Seattle",y:2021},{p:5.82,a:3.5,m:"Seattle",y:2022},{p:3.36,a:3.0,m:"Seattle",y:2023},{p:3.50,a:3.2,m:"Seattle",y:2024},
{p:0.59,a:1.5,m:"Phoenix",y:2011},{p:2.19,a:2.8,m:"Phoenix",y:2012},{p:1.74,a:2.5,m:"Phoenix",y:2013},{p:2.87,a:3.5,m:"Phoenix",y:2014},{p:3.24,a:3.8,m:"Phoenix",y:2015},{p:2.59,a:3.2,m:"Phoenix",y:2016},{p:2.40,a:3.0,m:"Phoenix",y:2017},{p:3.26,a:3.8,m:"Phoenix",y:2018},{p:3.02,a:3.5,m:"Phoenix",y:2019},{p:5.82,a:6.5,m:"Phoenix",y:2021},{p:5.11,a:4.2,m:"Phoenix",y:2022},{p:2.70,a:2.8,m:"Phoenix",y:2023},{p:1.81,a:2.0,m:"Phoenix",y:2024},
{p:0.44,a:1.0,m:"Boston",y:2011},{p:1.68,a:2.5,m:"Boston",y:2012},{p:1.41,a:2.2,m:"Boston",y:2013},{p:2.41,a:3.0,m:"Boston",y:2014},{p:2.85,a:3.5,m:"Boston",y:2015},{p:2.11,a:2.5,m:"Boston",y:2016},{p:2.07,a:2.8,m:"Boston",y:2017},{p:2.67,a:2.8,m:"Boston",y:2018},{p:1.74,a:2.2,m:"Boston",y:2019},{p:6.12,a:7.0,m:"Boston",y:2021},{p:5.49,a:3.0,m:"Boston",y:2022},{p:2.78,a:2.0,m:"Boston",y:2023},{p:2.16,a:1.5,m:"Boston",y:2024},
];

const PALETTES = {
bayArea: { main: "#0f4c5c", accent: "#e36414", light: "#faf3eb", mid: "#9a8c74", card: "#fff", border: "#e2d9cc" },
};
const P = PALETTES.bayArea;

function metroAgg(m) {
  if (!m.counties) return { empl_g: m.empl_g, wage_g: m.wage_g, totalEmpl: null };
  const totalEmpl = m.counties.reduce((s, c) => s + c.empl, 0);
  const empl_g = m.counties.reduce((s, c) => s + c.empl * c.empl_g, 0) / totalEmpl;
  const wage_g = m.counties.reduce((s, c) => s + c.empl * c.wage_g, 0) / totalEmpl;
  return { empl_g: +empl_g.toFixed(2), wage_g: +wage_g.toFixed(2), totalEmpl };
}

const msaColors = { "SF": "#0f4c5c", "SJ": "#e36414", "Other": "#9a8c74" };
const msaLabels = { "SF": "SF-Oakland-Berkeley", "SJ": "San Jose-Sunnyvale", "Other": "Broader Bay Area" };

function StatCard({ label, value, sub, accent }) {
return (
<div style={{ background: accent ? P.main : P.card, color: accent ? "#fff" : P.main, borderRadius: 12, padding: "18px 20px", border: accent ? "none" : `1px solid ${P.border}`, minWidth: 140, flex: 1 }}>
<div style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: 1.2, opacity: 0.7, marginBottom: 4, fontFamily: "'DM Mono', monospace" }}>{label}</div>
<div style={{ fontSize: 28, fontWeight: 700, fontFamily: "'Instrument Serif', serif", lineHeight: 1.1 }}>{value}</div>
{sub && <div style={{ fontSize: 12, opacity: 0.6, marginTop: 4, fontFamily: "'DM Mono', monospace" }}>{sub}</div>}
</div>
);
}

function PredictionCard({ name, data, color }) {
const barW = Math.max(0, Math.min(100, (data.gdp_pred / 6) * 100));
return (
<div style={{ background: P.card, borderRadius: 12, padding: "20px 24px", border: `1px solid ${P.border}` }}>
<div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12 }}>
<div style={{ display: "flex", alignItems: "center", gap: 8 }}>
<div style={{ width: 10, height: 10, borderRadius: 3, background: color }} />
<span style={{ fontWeight: 600, fontSize: 16, fontFamily: "'Instrument Serif', serif", color: P.main }}>{name}</span>
</div>
<span style={{ fontFamily: "'DM Mono', monospace", fontSize: 12, opacity: 0.5 }}>{(data.employment / 1e6).toFixed(1)}M workers</span>
</div>
<div style={{ display: "flex", gap: 32, alignItems: "flex-end" }}>
<div style={{ flex: 1 }}>
<div style={{ display: "flex", gap: 16, marginBottom: 12, fontFamily: "'DM Mono', monospace", fontSize: 13 }}>
<span>Empl: <b style={{ color: data.empl_growth >= 0 ? "#2d6a4f" : "#c1121f" }}>{data.empl_growth > 0 ? "+" : ""}{data.empl_growth}%</b></span>
<span>Wages: <b style={{ color: "#2d6a4f" }}>+{data.wage_growth}%</b></span>
</div>
<div style={{ position: "relative", height: 8, background: "#eee", borderRadius: 4, overflow: "hidden" }}>
<div style={{ position: "absolute", left: 0, top: 0, height: "100%", width: `${barW}%`, background: `linear-gradient(90deg, ${color}, ${color}88)`, borderRadius: 4, transition: "width 0.5s" }} />
</div>
<div style={{ display: "flex", justifyContent: "space-between", marginTop: 4, fontFamily: "'DM Mono', monospace", fontSize: 11, opacity: 0.5 }}>
<span>{data.gdp_low}%</span>
<span>90% CI</span>
<span>{data.gdp_high}%</span>
</div>
</div>
<div style={{ textAlign: "right", minWidth: 80 }}>
<div style={{ fontSize: 36, fontWeight: 700, color, fontFamily: "'Instrument Serif', serif", lineHeight: 1 }}>{data.gdp_pred}%</div>
<div style={{ fontSize: 11, fontFamily: "'DM Mono', monospace", opacity: 0.5, marginTop: 2 }}>est. GDP growth</div>
</div>
</div>
</div>
);
}

function CustomScatterTooltip({ active, payload }) {
if (!active || !payload?.[0]) return null;
const d = payload[0].payload;
return (
<div style={{ background: "#fff", border: `1px solid ${P.border}`, borderRadius: 8, padding: "10px 14px", fontSize: 12, fontFamily: "'DM Mono', monospace", boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }}>
<div style={{ fontWeight: 600, marginBottom: 4, fontFamily: "'Instrument Serif', serif", fontSize: 14 }}>{d.m} ({d.y})</div>
<div>Predicted: <b>{d.p}%</b></div>
<div>Actual: <b>{d.a}%</b></div>
<div style={{ opacity: 0.5, marginTop: 2 }}>Error: {(d.a - d.p).toFixed(2)}pp</div>
</div>
);
}

export default function App() {
const [tab, setTab] = useState("predictions");
const [emplAdj, setEmplAdj] = useState(0);
const [wageAdj, setWageAdj] = useState(0);
const [highlightMetro, setHighlightMetro] = useState(null);
const [expandedMetros, setExpandedMetros] = useState({});
const toggleMetro = (name) => setExpandedMetros(prev => ({ ...prev, [name]: !prev[name] }));

const predictions = useMemo(() => {
const westBayCounties = COUNTIES.filter(c => ["San Francisco", "San Mateo", "Santa Clara"].includes(c.name));
const areas = [
{ key: "SF + San Mateo + Santa Clara", counties: westBayCounties, color: "#7b2d8e" },
{ key: "SF-Oakland-Berkeley MSA", counties: COUNTIES.filter(c => c.msa === "SF"), color: msaColors.SF },
{ key: "San Jose-Sunnyvale MSA", counties: COUNTIES.filter(c => c.msa === "SJ"), color: msaColors.SJ },
{ key: "9-County Bay Area", counties: COUNTIES, color: P.accent },
];
return areas.map(({ key, counties, color }) => {
const totalEmpl = counties.reduce((s, c) => s + c.empl, 0);
const eg = counties.reduce((s, c) => s + c.empl * (c.empl_g + emplAdj), 0) / totalEmpl;
const wg = counties.reduce((s, c) => s + c.empl * (c.wage_g + wageAdj), 0) / totalEmpl;
const gdp = predict(eg, wg);
return {
name: key, color,
data: {
empl_growth: +eg.toFixed(2), wage_growth: +wg.toFixed(2),
gdp_pred: +gdp.toFixed(2),
gdp_low: +(gdp - 1.645 * MODEL.rmse).toFixed(2),
gdp_high: +(gdp + 1.645 * MODEL.rmse).toFixed(2),
employment: totalEmpl,
},
};
});
}, [emplAdj, wageAdj]);

const countyBars = useMemo(() => {
return COUNTIES.map(c => {
const eg = c.empl_g + emplAdj;
const wg = c.wage_g + wageAdj;
return { ...c, adj_eg: eg, adj_wg: wg, gdp_est: +predict(eg, wg).toFixed(2) };
}).sort((a, b) => b.gdp_est - a.gdp_est);
}, [emplAdj, wageAdj]);

const scatterFiltered = highlightMetro
? SCATTER.filter(d => d.m === highlightMetro)
: SCATTER;

const tabs = [
{ id: "predictions", label: "Predictions" },
{ id: "model", label: "Model Fit" },
{ id: "explorer", label: "Scenario Explorer" },
];

return (
<div style={{ fontFamily: "'DM Sans', system-ui, sans-serif", background: P.light, minHeight: "100vh", color: P.main }}>
<link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=DM+Sans:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet" />

    {/* Header */}
    <div style={{ background: P.main, padding: "32px 20px 24px", color: "#fff" }}>
      <div className="header-inner">
        <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 12, textTransform: "uppercase", letterSpacing: 2, opacity: 0.5, marginBottom: 8 }}>QCEW → GDP Nowcast Model</div>
        <h1 style={{ fontFamily: "'Instrument Serif', serif", fontSize: 34, fontWeight: 400, margin: 0, lineHeight: 1.2 }}>
          Bay Area GDP Growth Estimate, 2025
        </h1>
        <p style={{ fontFamily: "'DM Mono', monospace", fontSize: 12, opacity: 0.55, marginTop: 8, maxWidth: 620, lineHeight: 1.5 }}>
          BEA metro GDP for 2025 won't be published until Dec 2, 2026. This model uses Q3 2025 QCEW wage & employment data (released Mar 10, 2026) with a nationwide regression (R² = 0.81, 338 obs, 26 metros, 2011–2024 excl. 2020) to nowcast real GDP growth. QCEW inputs are nominal; the model was trained against BEA real (chained-dollar) GDP.
        </p>
      </div>
    </div>

    {/* Tabs */}
    <div style={{ borderBottom: `1px solid ${P.border}`, background: "#fff", padding: "0 20px" }}>
      <div className="tab-bar-inner" style={{ display: "flex", gap: 0 }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            style={{ padding: "12px 20px", border: "none", background: "none", cursor: "pointer", fontSize: 14, fontWeight: tab === t.id ? 600 : 400, color: tab === t.id ? P.accent : P.main, borderBottom: tab === t.id ? `2px solid ${P.accent}` : "2px solid transparent", fontFamily: "'DM Sans', sans-serif", transition: "all 0.2s" }}>
            {t.label}
          </button>
        ))}
      </div>
    </div>

    <div className="layout-container">
      {/* ===== PREDICTIONS TAB ===== */}
      {tab === "predictions" && (
        <>
          {/* Summary stats */}
          <div className="stat-row">
            <StatCard label="Model R²" value="0.81" sub="10-fold CV: 0.79" />
            <StatCard label="Training Data" value="338" sub="26 metros × 13 yrs" />
            <StatCard label="9-County Est." value={`${predictions[3].data.gdp_pred}%`} sub="real GDP growth" accent />
          </div>

          {/* MSA Predictions */}
          <div style={{ marginBottom: 28 }}>
            <h2 style={{ fontFamily: "'Instrument Serif', serif", fontSize: 24, fontWeight: 400, margin: "0 0 16px" }}>MSA-Level Predictions</h2>
            <div className="predictions-grid">
              {predictions.map(p => (
                <PredictionCard key={p.name} {...p} />
              ))}
            </div>
          </div>

          {/* National & Metro Comparisons */}
          <div style={{ marginBottom: 32 }}>
            <h2 style={{ fontFamily: "'Instrument Serif', serif", fontSize: 24, fontWeight: 400, margin: "0 0 6px" }}>National & Metro Comparison</h2>
            <p style={{ fontFamily: "'DM Mono', monospace", fontSize: 12, opacity: 0.5, margin: "0 0 14px", lineHeight: 1.5 }}>
              Same model applied to Q3 2025 QCEW data, aggregated across constituent counties (employment-weighted).
            </p>
            <div style={{ background: "#fff", borderRadius: 12, border: `1px solid ${P.border}`, overflow: "hidden" }}>
              {COMPARISON_METROS.map((m, i) => {
                const agg = metroAgg(m);
                const gdp = predict(agg.empl_g, agg.wage_g);
                const isNational = m.flag === "national";
                const hasCounties = !!m.counties;
                const isExpanded = expandedMetros[m.name];
                return (
                  <div key={m.name}>
                  <div
                    onClick={hasCounties ? () => toggleMetro(m.name) : undefined}
                    style={{
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                    padding: "12px 18px",
                    borderBottom: (i < COMPARISON_METROS.length - 1 && !isExpanded) ? `1px solid ${P.border}` : "none",
                    background: isNational ? P.main + "08" : (i % 2 === 0 ? "#fff" : "#faf8f5"),
                    cursor: hasCounties ? "pointer" : "default",
                  }}>
                    <div style={{ flex: 1.5 }}>
                      <div style={{ fontWeight: isNational ? 700 : 500, fontSize: 15, fontFamily: "'Instrument Serif', serif", color: P.main }}>
                        {isNational ? "🇺🇸 " : ""}{m.name}
                        {hasCounties && <span style={{ fontSize: 11, opacity: 0.4, marginLeft: 6 }}>{isExpanded ? "▾" : "▸"}</span>}
                      </div>
                      {m.note && <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, opacity: 0.4 }}>{m.note}{agg.totalEmpl ? ` · ${m.counties.length} counties · ${(agg.totalEmpl / 1e6).toFixed(1)}M workers` : ""}</div>}
                    </div>
                    <div style={{ flex: 1, display: "flex", gap: 16, fontFamily: "'DM Mono', monospace", fontSize: 12 }}>
                      <span style={{ color: agg.empl_g >= 0 ? "#2d6a4f" : "#c1121f" }}>
                        Empl {agg.empl_g > 0 ? "+" : ""}{agg.empl_g}%
                      </span>
                      <span style={{ color: "#2d6a4f" }}>
                        Wage +{agg.wage_g}%
                      </span>
                    </div>
                    <div style={{ minWidth: 70, textAlign: "right" }}>
                      <div style={{
                        fontSize: 20, fontWeight: 700, fontFamily: "'Instrument Serif', serif", lineHeight: 1,
                        color: isNational ? P.main : (gdp >= 3 ? "#2d6a4f" : gdp >= 1.5 ? P.mid : "#c1121f"),
                      }}>
                        {gdp > 0 ? "+" : ""}{gdp.toFixed(1)}%
                      </div>
                      <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, opacity: 0.4 }}>est. GDP</div>
                    </div>
                  </div>
                  {isExpanded && m.counties && m.counties.map((c, ci) => {
                    const cGdp = predict(c.empl_g, c.wage_g);
                    return (
                      <div key={c.name} style={{
                        display: "flex", alignItems: "center", justifyContent: "space-between",
                        padding: "8px 18px 8px 36px",
                        borderBottom: ci < m.counties.length - 1 ? `1px solid ${P.border}20` : (i < COMPARISON_METROS.length - 1 ? `1px solid ${P.border}` : "none"),
                        background: "#faf8f5",
                        fontSize: 11,
                      }}>
                        <div style={{ flex: 1.5, fontFamily: "'DM Mono', monospace", opacity: 0.7 }}>
                          {c.name}
                          <span style={{ opacity: 0.5, marginLeft: 8 }}>{(c.empl / 1e3).toFixed(0)}K</span>
                        </div>
                        <div style={{ flex: 1, display: "flex", gap: 16, fontFamily: "'DM Mono', monospace" }}>
                          <span style={{ color: c.empl_g >= 0 ? "#2d6a4f" : "#c1121f" }}>
                            {c.empl_g > 0 ? "+" : ""}{c.empl_g}%
                          </span>
                          <span style={{ color: "#2d6a4f" }}>
                            +{c.wage_g}%
                          </span>
                        </div>
                        <div style={{ minWidth: 70, textAlign: "right", fontFamily: "'DM Mono', monospace", fontWeight: 600,
                          color: cGdp >= 2 ? "#2d6a4f" : cGdp >= 0 ? P.mid : "#c1121f" }}>
                          {cGdp > 0 ? "+" : ""}{cGdp.toFixed(1)}%
                        </div>
                      </div>
                    );
                  })}
                  </div>
                );
              })}
            </div>
            <p style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, opacity: 0.45, marginTop: 6, lineHeight: 1.5 }}>
              Metro figures are employment-weighted aggregates of constituent county QCEW data. Source: BLS QCEW Q3 2025 open data API. County-level GDP estimates are illustrative — the model is calibrated at the MSA level.
            </p>
          </div>

          {/* County Breakdown */}
          <h2 style={{ fontFamily: "'Instrument Serif', serif", fontSize: 24, fontWeight: 400, margin: "0 0 16px" }}>County-Level QCEW Data (Q3 2025)</h2>
          <div style={{ background: "#fff", borderRadius: 12, border: `1px solid ${P.border}`, overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "'DM Mono', monospace", fontSize: 12 }}>
                <thead>
                  <tr style={{ background: P.main, color: "#fff" }}>
                    {["County", "MSA", "Employment", "Empl Δ", "Wage Δ", "Avg Wkly Wage", "Est. GDP Δ"].map(h => (
                      <th key={h} style={{ padding: "10px 12px", textAlign: "left", fontWeight: 500, fontSize: 11, textTransform: "uppercase", letterSpacing: 1 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {countyBars.map((c, i) => (
                    <tr key={c.name} style={{ borderBottom: `1px solid ${P.border}`, background: i % 2 === 0 ? "#fff" : "#faf8f5" }}>
                      <td style={{ padding: "10px 12px", fontWeight: 600 }}>{c.name}</td>
                      <td style={{ padding: "10px 12px" }}>
                        <span style={{ display: "inline-block", padding: "2px 8px", borderRadius: 4, fontSize: 11, fontWeight: 600, background: msaColors[c.msa] + "18", color: msaColors[c.msa] }}>{msaLabels[c.msa]}</span>
                      </td>
                      <td style={{ padding: "10px 12px" }}>{(c.empl / 1000).toFixed(0)}K</td>
                      <td style={{ padding: "10px 12px", color: c.empl_g >= 0 ? "#2d6a4f" : "#c1121f", fontWeight: 600 }}>{c.empl_g > 0 ? "+" : ""}{c.empl_g}%</td>
                      <td style={{ padding: "10px 12px", color: "#2d6a4f", fontWeight: 600 }}>+{c.wage_g}%</td>
                      <td style={{ padding: "10px 12px" }}>${c.aww.toLocaleString()}</td>
                      <td style={{ padding: "10px 12px", fontWeight: 700, color: c.gdp_est >= 2 ? "#2d6a4f" : c.gdp_est >= 0 ? P.main : "#c1121f" }}>{c.gdp_est > 0 ? "+" : ""}{c.gdp_est}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, opacity: 0.5, marginTop: 8, lineHeight: 1.5 }}>
            Sources: BLS QCEW Q3 2025 California release (Mar 17, 2026). All figures are actual published data. BEA GDP by County (through 2024, released Feb 2026). Model trained on 26 major US metros, 2011–2024 excluding pandemic year 2020. QCEW wages are nominal; GDP growth is real. This is a simplified two-variable model — actual BEA methodology incorporates additional data streams. Extreme wage growth (San Mateo 31.7%, SF 13.0%) pushes the model into out-of-sample territory; interpret with caution.
          </p>
        </>
      )}

      {/* ===== MODEL TAB ===== */}
      {tab === "model" && (
        <>
          <h2 style={{ fontFamily: "'Instrument Serif', serif", fontSize: 24, fontWeight: 400, margin: "0 0 8px" }}>Model: Predicted vs. Actual GDP Growth</h2>
          <p style={{ fontFamily: "'DM Mono', monospace", fontSize: 12, opacity: 0.6, margin: "0 0 16px", lineHeight: 1.6 }}>
            OLS regression on 338 metro-year observations (26 MSAs, 2011–2024 excl. 2020). Each dot is one metro in one year.
          </p>

          {/* Metro filter */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 16 }}>
            <button onClick={() => setHighlightMetro(null)}
              style={{ padding: "5px 12px", borderRadius: 20, border: `1px solid ${!highlightMetro ? P.accent : P.border}`, background: !highlightMetro ? P.accent + "15" : "#fff", color: !highlightMetro ? P.accent : P.main, cursor: "pointer", fontSize: 12, fontFamily: "'DM Mono', monospace" }}>
              All metros
            </button>
            {["San Jose", "San Francisco", "New York", "Seattle", "Los Angeles", "Houston", "Austin", "Boston"].map(m => (
              <button key={m} onClick={() => setHighlightMetro(m === highlightMetro ? null : m)}
                style={{ padding: "5px 12px", borderRadius: 20, border: `1px solid ${highlightMetro === m ? P.accent : P.border}`, background: highlightMetro === m ? P.accent + "15" : "#fff", color: highlightMetro === m ? P.accent : P.main, cursor: "pointer", fontSize: 12, fontFamily: "'DM Mono', monospace" }}>
                {m}
              </button>
            ))}
          </div>

          <div style={{ background: "#fff", borderRadius: 12, border: `1px solid ${P.border}`, padding: "20px 16px 8px" }}>
            <ResponsiveContainer width="100%" height={380}>
              <ScatterChart margin={{ top: 10, right: 20, bottom: 30, left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2d9cc55" />
                <XAxis type="number" dataKey="p" name="Predicted" domain={[-2, 12]} tick={{ fontSize: 11, fontFamily: "'DM Mono', monospace" }} label={{ value: "Predicted GDP Growth (%)", position: "bottom", offset: 10, style: { fontSize: 11, fontFamily: "'DM Mono', monospace", fill: P.main } }} />
                <YAxis type="number" dataKey="a" name="Actual" domain={[-2, 12]} tick={{ fontSize: 11, fontFamily: "'DM Mono', monospace" }} label={{ value: "Actual GDP Growth (%)", angle: -90, position: "insideLeft", offset: 0, style: { fontSize: 11, fontFamily: "'DM Mono', monospace", fill: P.main } }} />
                <ReferenceLine segment={[{ x: -2, y: -2 }, { x: 12, y: 12 }]} stroke={P.accent} strokeDasharray="6 3" strokeWidth={1.5} />
                <Tooltip content={<CustomScatterTooltip />} />
                <Scatter data={scatterFiltered} fill={highlightMetro ? P.accent : P.main} fillOpacity={highlightMetro ? 0.8 : 0.35} r={highlightMetro ? 5 : 3} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>

          {/* Equation box */}
          <div style={{ display: "flex", gap: 12, marginTop: 20, flexWrap: "wrap" }}>
            <div style={{ flex: 2, minWidth: 280, background: "#fff", borderRadius: 12, border: `1px solid ${P.border}`, padding: 20 }}>
              <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 12, textTransform: "uppercase", letterSpacing: 1, opacity: 0.5, marginBottom: 10 }}>Regression Equation (dependent var = real GDP growth)</div>
              <div style={{ fontFamily: "'Instrument Serif', serif", fontSize: 20, marginBottom: 16 }}>
                GDP<sub>growth</sub> = <span style={{ color: P.accent }}>−0.554</span> + <span style={{ color: P.accent }}>0.663</span> × Empl<sub>Δ</sub> + <span style={{ color: P.accent }}>0.568</span> × Wage<sub>Δ</sub>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, fontFamily: "'DM Mono', monospace", fontSize: 12 }}>
                <div><span style={{ opacity: 0.5 }}>Intercept</span><br /><b>−0.554</b><br /><span style={{ opacity: 0.4 }}>p &lt; 0.001</span></div>
                <div><span style={{ opacity: 0.5 }}>β Employment</span><br /><b>0.663</b><br /><span style={{ opacity: 0.4 }}>p &lt; 0.001</span></div>
                <div><span style={{ opacity: 0.5 }}>β Wages</span><br /><b>0.568</b><br /><span style={{ opacity: 0.4 }}>p &lt; 0.001</span></div>
              </div>
            </div>
            <div style={{ flex: 1, minWidth: 160, display: "flex", flexDirection: "column", gap: 12 }}>
              <StatCard label="R²" value="0.808" sub="Adj. R² = 0.807" />
              <StatCard label="RMSE" value="0.72pp" sub="Prediction error" />
              <StatCard label="CV R²" value="0.79" sub="10-fold cross-val" />
            </div>
          </div>
          <p style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, opacity: 0.5, marginTop: 12, lineHeight: 1.6 }}>
            Interpretation: A 1pp rise in QCEW employment growth maps to ~0.66pp additional real GDP growth; a 1pp rise in nominal wage growth maps to ~0.57pp. Both coefficients are highly significant. The model explains ~81% of the variance in metro real GDP growth using only these two nominal QCEW inputs. At extreme wage growth values (e.g. San Mateo's 31.7%), the linear relationship likely overstates real output gains — much of that comp growth reflects equity vesting and AI-sector pay inflation rather than proportional real output.
          </p>
        </>
      )}

      {/* ===== SCENARIO EXPLORER TAB ===== */}
      {tab === "explorer" && (
        <>
          <h2 style={{ fontFamily: "'Instrument Serif', serif", fontSize: 24, fontWeight: 400, margin: "0 0 8px" }}>What-If Scenario Explorer</h2>
          <p style={{ fontFamily: "'DM Mono', monospace", fontSize: 12, opacity: 0.6, margin: "0 0 20px", lineHeight: 1.6 }}>
            Adjust the sliders to explore how changes in employment or wages would shift the GDP estimate. The baseline uses Q3 2025 QCEW data (Sep 2025 employment, Q3 2025 YoY wages).
          </p>

          <div className="explorer-layout">
          {/* Sliders - sticky sidebar on desktop */}
          <div className="explorer-sidebar">
          <div style={{ background: "#fff", borderRadius: 12, border: `1px solid ${P.border}`, padding: "20px 24px", marginBottom: 20 }}>
            <div style={{ marginBottom: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "'DM Mono', monospace", fontSize: 13, marginBottom: 6 }}>
                <span>Employment growth adjustment</span>
                <span style={{ fontWeight: 700, color: emplAdj >= 0 ? "#2d6a4f" : "#c1121f" }}>{emplAdj > 0 ? "+" : ""}{emplAdj.toFixed(1)}pp</span>
              </div>
              <input type="range" min={-3} max={3} step={0.1} value={emplAdj} onChange={e => setEmplAdj(+e.target.value)}
                style={{ width: "100%", accentColor: P.main }} />
              <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "'DM Mono', monospace", fontSize: 10, opacity: 0.4 }}>
                <span>−3pp (contraction)</span><span>Baseline</span><span>+3pp (boom)</span>
              </div>
            </div>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "'DM Mono', monospace", fontSize: 13, marginBottom: 6 }}>
                <span>Wage growth adjustment</span>
                <span style={{ fontWeight: 700, color: wageAdj >= 0 ? "#2d6a4f" : "#c1121f" }}>{wageAdj > 0 ? "+" : ""}{wageAdj.toFixed(1)}pp</span>
              </div>
              <input type="range" min={-5} max={10} step={0.1} value={wageAdj} onChange={e => setWageAdj(+e.target.value)}
                style={{ width: "100%", accentColor: P.accent }} />
              <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "'DM Mono', monospace", fontSize: 10, opacity: 0.4 }}>
                <span>−5pp (wage cuts)</span><span>Baseline</span><span>+10pp (tech surge)</span>
              </div>
            </div>
          </div>

          {/* Reset button */}
          {(emplAdj !== 0 || wageAdj !== 0) && (
            <button onClick={() => { setEmplAdj(0); setWageAdj(0); }}
              style={{ marginTop: 0, marginBottom: 16, padding: "8px 20px", borderRadius: 8, border: `1px solid ${P.border}`, background: "#fff", cursor: "pointer", fontFamily: "'DM Mono', monospace", fontSize: 12, color: P.main, width: "100%" }}>
              ↩ Reset to baseline
            </button>
          )}
          </div>

          {/* Main content area */}
          <div className="explorer-main">
          {/* Updated predictions */}
          {predictions.map(p => (
            <PredictionCard key={p.name} {...p} />
          ))}

          {/* County bar chart */}
          <h3 style={{ fontFamily: "'Instrument Serif', serif", fontSize: 18, fontWeight: 400, margin: "24px 0 12px" }}>County-Level GDP Growth Estimates</h3>
          <div style={{ background: "#fff", borderRadius: 12, border: `1px solid ${P.border}`, padding: "16px 8px 8px" }}>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={countyBars} layout="vertical" margin={{ top: 5, right: 30, bottom: 5, left: 80 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2d9cc55" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fontFamily: "'DM Mono', monospace" }} label={{ value: "Est. Real GDP Growth (%)", position: "bottom", offset: -2, style: { fontSize: 11, fontFamily: "'DM Mono', monospace" } }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fontFamily: "'DM Sans', sans-serif" }} width={85} />
                <Tooltip content={({ active, payload }) => {
                  if (!active || !payload?.[0]) return null;
                  const d = payload[0].payload;
                  return (
                    <div style={{ background: "#fff", border: `1px solid ${P.border}`, borderRadius: 8, padding: 12, fontSize: 12, fontFamily: "'DM Mono', monospace", boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }}>
                      <div style={{ fontWeight: 600, fontFamily: "'Instrument Serif', serif", fontSize: 14, marginBottom: 4 }}>{d.name}</div>
                      <div>Empl Δ: {d.adj_eg > 0 ? "+" : ""}{d.adj_eg.toFixed(1)}%</div>
                      <div>Wage Δ: +{d.adj_wg.toFixed(1)}%</div>
                      <div style={{ fontWeight: 700, marginTop: 4 }}>Est. GDP: {d.gdp_est > 0 ? "+" : ""}{d.gdp_est}%</div>
                    </div>
                  );
                }} />
                <Bar dataKey="gdp_est" radius={[0, 4, 4, 0]}>
                  {countyBars.map((c, i) => (
                    <Cell key={i} fill={msaColors[c.msa]} fillOpacity={0.8} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          </div>
          </div>
        </>
      )}
    </div>

    {/* Footer */}
    <div style={{ padding: "20px", borderTop: `1px solid ${P.border}`, fontFamily: "'DM Mono', monospace", fontSize: 11, opacity: 0.4, lineHeight: 1.6, background: "#fff" }}>
      <div className="footer-inner">
        <b>Data sources:</b> BLS Quarterly Census of Employment and Wages, Q3 2025 California release (Mar 17, 2026). All county figures are actual published data. BEA GDP by County (through 2024, released Feb 2026). Model trained on 26 major US metros, 2011–2024 excluding pandemic year 2020. QCEW wages are nominal; GDP growth is real. This is a simplified two-variable model — actual BEA methodology incorporates additional data streams. Extreme wage growth (San Mateo 31.7%, SF 13.0%) pushes the model into out-of-sample territory; interpret with caution.
      </div>
    </div>
  </div>
);
}
