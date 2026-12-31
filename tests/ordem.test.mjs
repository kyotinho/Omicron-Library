import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { PRE, stageOrder } from '../assets/ordem.js';
const C = JSON.parse(fs.readFileSync(new URL('../data/catalog.json', import.meta.url))), CH = Object.fromEntries(C.chapters.map(c => [c.code, c]));
const STAGES = ['Fundação', 'Núcleo', 'Aplicado', 'Avançado', 'Especialização', 'Fronteira'];
test('o grafo só usa capítulos existentes e não tem ciclo', () => {
  const go = (c, path) => { assert.ok(CH[c], c); assert.ok(!path.includes(c), [...path, c].join(' > ')); for (const q of PRE[c] || []) go(q, [...path, c]); };
  Object.keys(PRE).forEach(c => go(c, []));
});
test('cada perfil: todos os capítulos uma vez, e nenhum antes de um pré-requisito que não seja opcional', () => {
  for (const p of C.profiles) {
    const w = c => CH[c].weights[p.col], all = STAGES.flatMap(s => stageOrder(p, s, w));
    assert.deepEqual([...all].sort(), p.track.filter(t => t.code).map(t => t.code).sort(), p.id);
    for (const [c, qs] of Object.entries(PRE)) for (const q of qs) if (w(q) !== 'O' && w(c) !== 'O') assert.ok(all.indexOf(q) < all.indexOf(c), `${p.id}: ${c} antes de ${q}`);
  }
});
