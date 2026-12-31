// Matemática dos simuladores: funções puras, sem DOM, testadas em tests/quant.test.mjs.
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function normals(rand) {
  let spare = null;
  return () => {
    if (spare !== null) { const s = spare; spare = null; return s; }
    const r = Math.sqrt(-2 * Math.log(1 - rand())), t = 2 * Math.PI * rand();
    spare = r * Math.sin(t); return r * Math.cos(t);
  };
}
export const pdf = x => Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
// Hart (1968) na forma de West (2005): precisão dupla
export function cdf(x) {
  const z = Math.abs(x); let c = 0;
  if (z <= 37) {
    const e = Math.exp(-z * z / 2);
    if (z < 7.07106781186547) {
      let b = 3.52624965998911e-2 * z + 0.700383064443688; b = b * z + 6.37396220353165; b = b * z + 33.912866078383; b = b * z + 112.079291497871; b = b * z + 221.213596169931; b = b * z + 220.206867912376;
      c = e * b;
      b = 8.83883476483184e-2 * z + 1.75566716318264; b = b * z + 16.064177579207; b = b * z + 86.7807322029461; b = b * z + 296.564248779674; b = b * z + 637.333633378831; b = b * z + 793.826512519948; b = b * z + 440.413735824752;
      c /= b;
    } else { let b = z + 0.65; b = z + 4 / b; b = z + 3 / b; b = z + 2 / b; b = z + 1 / b; c = e / b / 2.506628274631; }
  }
  return x > 0 ? 1 - c : c;
}
// Inversa da normal por bisseção: simples e suficiente aqui
export function inv(p) { let a = -10, b = 10; for (let i = 0; i < 80; i++) { const m = (a + b) / 2; cdf(m) < p ? a = m : b = m; } return (a + b) / 2; }
export const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length;
export function std(xs) { const m = mean(xs); return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1)); }
export function quantile(sorted, p) { const k = (sorted.length - 1) * p, i = Math.floor(k); return sorted[i] + (k - i) * ((sorted[i + 1] ?? sorted[i]) - sorted[i]); }

/* Movimento browniano geométrico: n trajetórias com `steps` passos em T anos */
export function gbm({ s0 = 100, mu = 0.08, sigma = 0.2, T = 1, steps = 252, n = 200, seed = 7 }) {
  const z = normals(rng(seed)), dt = T / steps, a = (mu - sigma * sigma / 2) * dt, b = sigma * Math.sqrt(dt), out = [];
  for (let i = 0; i < n; i++) { const p = new Float64Array(steps + 1); p[0] = s0; for (let t = 1; t <= steps; t++) p[t] = p[t - 1] * Math.exp(a + b * z()); out.push(p); }
  return out;
}
// P(S_T < K) exata sob o mesmo modelo
export const probBelow = ({ s0 = 100, mu, sigma, T, K = s0 }) => cdf((Math.log(K / s0) - (mu - sigma * sigma / 2) * T) / (sigma * Math.sqrt(T)));
export function varEs(pnl, conf = 0.95) { const s = [...pnl].sort((a, b) => a - b), k = Math.max(1, Math.round(s.length * (1 - conf))); return { var: -s[k - 1], es: -mean(s.slice(0, k)) }; }

/* Black-Scholes com gregas. theta por dia corrido; vega e rho por 1 ponto percentual */
export function bs({ S, K, T, r, sigma, type = 'call' }) {
  const w = type === 'call' ? 1 : -1;
  if (T <= 0 || sigma <= 0) { const v = Math.max(0, w * (S - K * Math.exp(-r * Math.max(T, 0)))); return { price: v, delta: v > 0 ? w : 0, gamma: 0, vega: 0, theta: 0, rho: 0 }; }
  const q = Math.sqrt(T), d1 = (Math.log(S / K) + (r + sigma * sigma / 2) * T) / (sigma * q), d2 = d1 - sigma * q, D = Math.exp(-r * T);
  return {
    price: w * (S * cdf(w * d1) - K * D * cdf(w * d2)), delta: w * cdf(w * d1), gamma: pdf(d1) / (S * sigma * q), vega: S * pdf(d1) * q / 100,
    theta: (-S * pdf(d1) * sigma / (2 * q) - w * r * K * D * cdf(w * d2)) / 365, rho: w * K * T * D * cdf(w * d2) / 100, d1, d2,
  };
}

/* Preço diário com regimes simples: tendência de alta, queda e lateral. É simulado, não é dado real */
export function regimePrices({ days = 1260, seed = 11, s0 = 100 }) {
  const r = rng(seed), z = normals(r), reg = [[0.22, 0.14], [-0.30, 0.32], [0.03, 0.18]], p = [s0]; let k = 0;
  for (let t = 1; t < days; t++) { if (r() < 1 / 110) k = Math.floor(r() * 3); const [m, s] = reg[k]; p.push(p[t - 1] * Math.exp((m - s * s / 2) / 252 + s / Math.sqrt(252) * z())); }
  return p;
}
export function sma(p, n) { const o = new Array(p.length).fill(null); let s = 0; for (let i = 0; i < p.length; i++) { s += p[i]; if (i >= n) s -= p[i - n]; if (i >= n - 1) o[i] = s / n; } return o; }
/* Cruzamento de médias, comprado ou fora. `peek` usa o fechamento de hoje para ganhar o retorno de hoje (erro de antecipação) */
export function backtest(p, { fast = 20, slow = 100, stop = 0, cost = 0.0005, peek = false } = {}) {
  const f = sma(p, fast), s = sma(p, slow), eq = [1], pos = [0], rets = []; let peak = 1, killed = -1, trades = 0;
  const want = i => (i >= 0 && f[i] !== null && s[i] !== null && f[i] > s[i] ? 1 : 0);
  for (let t = 1; t < p.length; t++) {
    const w = killed >= 0 ? 0 : want(peek ? t : t - 1), prev = pos[t - 1], turn = Math.abs(w - prev);
    if (turn) trades++;
    const r = w * (p[t] / p[t - 1] - 1) - turn * cost;
    rets.push(r); pos.push(w); eq.push(eq[t - 1] * (1 + r)); peak = Math.max(peak, eq[t]);
    if (stop > 0 && killed < 0 && eq[t] / peak - 1 <= -stop) killed = t;
  }
  return { eq, pos, rets, trades, killed, ...perf(eq, rets) };
}
export function perf(eq, rets) {
  let peak = eq[0], dd = 0; for (const v of eq) { peak = Math.max(peak, v); dd = Math.min(dd, v / peak - 1); }
  const sd = std(rets), years = rets.length / 252;
  return { total: eq[eq.length - 1] / eq[0] - 1, cagr: (eq[eq.length - 1] / eq[0]) ** (1 / years) - 1, vol: sd * Math.sqrt(252), sharpe: sd ? mean(rets) / sd * Math.sqrt(252) : 0, maxdd: dd };
}

/* Sharpe anual de N estratégias sem habilidade nenhuma (retornos diários normais de média zero) */
export function noiseSharpes({ n = 200, days = 252, seed = 3 }) {
  const z = normals(rng(seed)), out = [];
  for (let i = 0; i < n; i++) { let m = 0, q = 0; for (let t = 1; t <= days; t++) { const x = z(), d = x - m; m += d / t; q += d * (x - m); } out.push(m / Math.sqrt(q / (days - 1)) * Math.sqrt(252)); }
  return out;
}
// Máximo esperado de N Sharpes de ruído (Bailey e López de Prado, 2014), anualizado
export function expMaxSharpe(n, days = 252) { if (n < 2) return 0; const g = 0.5772156649; return Math.sqrt(252 / days) * ((1 - g) * inv(1 - 1 / n) + g * inv(1 - 1 / (n * Math.E))); }

/* Kelly: aposta que paga b para 1 com probabilidade p */
export const kelly = (p, b) => Math.max(0, p - (1 - p) / b);
export const growth = (f, p, b) => (f >= 1 ? -Infinity : p * Math.log(1 + f * b) + (1 - p) * Math.log(1 - f));
export function betPaths({ p, b, f, rounds = 200, n = 60, seed = 5 }) {
  const r = rng(seed), out = [];
  for (let i = 0; i < n; i++) { const w = [1]; for (let t = 1; t <= rounds; t++) w.push(w[t - 1] * (r() < p ? 1 + f * b : 1 - f)); out.push(w); }
  return out;
}

/* Fronteira eficiente sem restrição de venda a descoberto, por álgebra linear */
export function solve(A, y) {
  const n = y.length, M = A.map((r, i) => [...r, y[i]]);
  for (let c = 0; c < n; c++) { let k = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[k][c])) k = r; [M[c], M[k]] = [M[k], M[c]]; for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let j = c; j <= n; j++) M[r][j] -= f * M[c][j]; } }
  return M.map((r, i) => r[n] / r[i]);
}
export const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
export function covMatrix(vol, corr) { return vol.map((a, i) => vol.map((b, j) => a * b * corr[i][j])); }
export const portVol = (w, C) => Math.sqrt(Math.max(0, dot(w, C.map(r => dot(r, w)))));
export function frontier(mu, C, points = 40, lo = Math.min(...mu) - 0.02, hi = Math.max(...mu) + 0.03) {
  const one = mu.map(() => 1), x = solve(C, one), y = solve(C, mu), a = dot(one, x), b = dot(one, y), c = dot(mu, y), d = a * c - b * b;
  return Array.from({ length: points }, (_, i) => { const m = lo + (hi - lo) * i / (points - 1), l = (c - b * m) / d, g = (a * m - b) / d, w = x.map((v, k) => l * v + g * y[k]); return { w, ret: m, vol: portVol(w, C) }; });
}
export function minVar(C) { const x = solve(C, C.map(() => 1)), s = x.reduce((a, b) => a + b, 0); return x.map(v => v / s); }
export function tangency(mu, C, rf) { const x = solve(C, mu.map(m => m - rf)), s = x.reduce((a, b) => a + b, 0); return x.map(v => v / s); }

/* Título prefixado com cupom, convenção brasileira de 252 dias úteis por ano, cupons semestrais */
export function bond({ face = 1000, coupon = 0.10, years = 5, y }) {
  const c = coupon ? face * ((1 + coupon) ** 0.5 - 1) : 0, n = Math.round(years * 2); let P = 0, D = 0, X = 0;
  for (let k = 1; k <= n; k++) { const t = k / 2, cf = (k === n ? face : 0) + c, v = cf * (1 + y) ** -t; P += v; D += t * v; X += t * (t + 1) * v; }
  return { price: P, macaulay: D / P, modified: D / P / (1 + y), convexity: X / P / (1 + y) ** 2 };
}
