import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { HAS, tempo } from '../assets/landing.js'; import { TOOLS } from '../assets/ferramentas.js'; import { stageOrder } from '../assets/ordem.js';
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8'), C = JSON.parse(read('data/catalog.json')), CH = Object.fromEntries(C.chapters.map(c => [c.code, c]));
const STAGES = ['Fundação', 'Núcleo', 'Aplicado', 'Avançado', 'Especialização', 'Fronteira'];
test('os números de "Como é uma lição" batem com os dados', () => {
  const n = { exercicio: 0, codigo: 0, entrevista: 0 }, key = { exercicio: 'Exercício', codigo: 'Código', entrevista: 'Entrevista' };
  for (const c of C.chapters) for (const l of JSON.parse(read(`data/${c.src || 'qf'}_${c.code}.json`))) for (const k in key) if (l.topics.some(t => /[^-–—\s]/.test(t.blocks[key[k]] || ''))) n[k]++;
  assert.deepEqual(n, HAS);
});
test('o catálogo da inicial tem os 24 capítulos, em qualquer carreira', () => {
  assert.equal(C.chapters.length, 24);
  for (const p of C.profiles) assert.equal(new Set(STAGES.flatMap(s => stageOrder(p, s, c => CH[c].weights[p.col]))).size, 24, p.id);
});
test('são 10 ferramentas, cada uma ligada a um capítulo que existe', () => {
  assert.equal(TOOLS.length, 10); assert.equal(new Set(TOOLS.map(t => t.href)).size, 10);
  for (const t of TOOLS) assert.ok(CH[t.ch], t.name);
});
test('a inicial não carrega simulador, jogo nem calculadora', () => {
  const s = read('assets/landing.js'); assert.doesNotMatch(s, /from '\.\/(lab|treino|ferramentas|charts|quant|mapa)\.js'/); assert.doesNotMatch(s, /mountFan|mountQuiz|type="range"|data-mini/);
});
test('todo arquivo guardado para uso sem internet existe', () => {
  const list = read('sw.js').match(/SHELL = \[(.*?)\]/s)[1].match(/'([^']+)'/g).map(x => x.slice(1, -1));
  for (const f of list) if (f !== './') assert.ok(fs.existsSync(new URL('../' + f, import.meta.url)), f);
  for (const f of fs.readdirSync(new URL('../assets/', import.meta.url)).filter(f => /\.(js|css)$/.test(f))) assert.ok(list.includes('assets/' + f), 'fora da lista: ' + f);
});
test('as cores antigas saíram do site', () => {
  for (const f of ['index.html', 'manifest.webmanifest', 'sw.js', 'assets/icon.svg', 'assets/logo.svg', ...fs.readdirSync(new URL('../assets/', import.meta.url)).filter(f => /\.(js|css)$/.test(f)).map(f => 'assets/' + f)])
    assert.ok(!/#(FFD369|c08a10|222831|393E46|EEEEEE)\b|--gold|--amethyst/i.test(read(f).replace('Cores trocadas para #222831, #393E46, #FFD369 e #EEEEEE', '')), f); // a versão 1.5 cita as cores no histórico
});
test('a duração aparece como hora e minuto', () => { assert.equal(tempo(45), '45 min'); assert.equal(tempo(120), '2 h'); assert.equal(tempo(162), '2 h 42'); assert.equal(tempo(65), '1 h 05'); });
