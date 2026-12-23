const $ = id => document.getElementById(id);
const out = $("out"), expr = $("expr"), list = $("histList");
const SYM = { "+": "+", "-": "−", "*": "×", "/": "÷" };
const MAX = 12;
const keys = new Map([...document.querySelectorAll("[data-v]")].map(b => [b.dataset.v, b]));

let s, history = [];
function reset() { s = { cur: "0", prev: null, op: null, over: false, expr: "", err: false }; }
reset();

// ---------- helpers ----------
const clean = n => parseFloat(n.toPrecision(12));          // fixes 0.1 + 0.2
function fmt(x) {                                          // 1234567 -> 1,234,567
  x = String(x);
  if (x.includes("e")) return x;
  const neg = x[0] === "-", [i, d] = x.replace("-", "").split(".");
  return (neg ? "-" : "") + i.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (d !== undefined ? "." + d : "");
}
function calc(a, b, o) {
  return o === "+" ? a + b : o === "-" ? a - b : o === "*" ? a * b : b === 0 ? null : a / b;
}
function fail() {
  Object.assign(s, { cur: "Error", expr: "Cannot divide by zero", prev: null, op: null, over: true, err: true });
}

// ---------- actions ----------
function digit(d) {
  if (s.over) { s.cur = d; s.over = false; if (!s.op) s.expr = ""; }
  else if (s.cur === "0") s.cur = d;
  else if (s.cur.replace(/[-.]/g, "").length < MAX) s.cur += d;
}
function dot() {
  if (s.over) { s.cur = "0."; s.over = false; if (!s.op) s.expr = ""; }
  else if (!s.cur.includes(".")) s.cur += ".";
}
function operator(o) {
  if (s.op && !s.over) {                                   // chained: 5 + 3 + ...
    const r = calc(s.prev, parseFloat(s.cur), s.op);
    if (r === null || !isFinite(r)) return fail();
    s.prev = clean(r);
    s.cur = String(s.prev);
  } else if (!s.op) s.prev = parseFloat(s.cur);
  s.op = o; s.over = true;
  s.expr = `${fmt(s.prev)} ${SYM[o]}`;
}
function equals() {
  if (!s.op || s.over) return;
  const a = s.prev, b = parseFloat(s.cur), r = calc(a, b, s.op);
  if (r === null || !isFinite(r)) return fail();
  const e = `${fmt(a)} ${SYM[s.op]} ${fmt(b)}`, res = String(clean(r));
  history.unshift({ e, r: res });
  history = history.slice(0, 20);
  Object.assign(s, { expr: e + " =", cur: res, prev: null, op: null, over: true });
  drawHistory();
}
function back() {
  if (s.over) return;
  s.cur = s.cur.slice(0, -1);
  if (s.cur === "" || s.cur === "-") s.cur = "0";
}
function sign() {
  if (s.cur !== "0" && !(s.over && s.op)) s.cur = s.cur[0] === "-" ? s.cur.slice(1) : "-" + s.cur;
}
function percent() {
  if (!(s.over && s.op)) s.cur = String(clean(parseFloat(s.cur) / 100));
}

function handle(v) {
  if (s.err && v !== "clear") reset();
  if (/^\d$/.test(v)) digit(v);
  else if (v === ".") dot();
  else if (SYM[v]) operator(v);
  else if (v === "=") equals();
  else if (v === "clear") reset();
  else if (v === "back") back();
  else if (v === "sign") sign();
  else if (v === "pct") percent();
  render();
}

// ---------- screen ----------
function render() {
  const text = s.err ? s.cur : fmt(s.cur);
  out.textContent = text;
  expr.textContent = s.expr;
  out.classList.toggle("m", text.length > 8 && text.length <= 12);
  out.classList.toggle("s", text.length > 12);
  keys.forEach((b, k) => b.classList.toggle("act", k === s.op && s.over && b.classList.contains("op")));
}

function drawHistory() {
  list.innerHTML = history.length ? "" : '<li class="empty">No calculations yet</li>';
  history.forEach(h => {
    const li = document.createElement("li"), b = document.createElement("button");
    b.innerHTML = `<small>${h.e} =</small><b>${fmt(h.r)}</b>`;
    b.onclick = () => {                                    // click a result to reuse it
      Object.assign(s, { cur: h.r, expr: h.e + " =", prev: null, op: null, over: true, err: false });
      render();
    };
    li.append(b);
    list.append(li);
  });
}

// ---------- events ----------
document.querySelector(".calc").addEventListener("click", e => {
  const b = e.target.closest("button[data-v]");
  if (b) handle(b.dataset.v);
});
$("clearHist").onclick = () => { history = []; drawHistory(); };

const KEY = { Enter: "=", "=": "=", Backspace: "back", Escape: "clear", Delete: "clear", c: "clear", C: "clear", "%": "pct", ",": ".", x: "*", X: "*" };
document.addEventListener("keydown", e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const v = KEY[e.key] ?? e.key, b = keys.get(v);
  if (!b) return;
  e.preventDefault();
  handle(v);
  b.classList.add("press");
  setTimeout(() => b.classList.remove("press"), 120);
});

drawHistory();
render();