import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { parseNum, right, conta, prova, questaoDoDia } from '../assets/treino.js';
const T = JSON.parse(fs.readFileSync(new URL('../data/treino.json', import.meta.url)));
const val = s => parseNum(s)?.v, calc = q => Function(`return ${q.replace('×', '*').replace('÷', '/').replace('−', '-').replace('²', '**2').replace(/(\d+)% de (\d+)/, '$1*$2/100').replace(/(\d),(\d)/g, '$1.$2')}`)();
test('leitura de números em português', () => {
  assert.equal(val('1/4'), .25); assert.equal(val('0,25'), .25); assert.equal(val('0.25'), .25); assert.equal(val('1.250'), 1250); assert.equal(val('1.250,5'), 1250.5); assert.equal(val('R$ 7,50'), 7.5); assert.equal(val('−3'), -3); assert.equal(val('12%'), 12);
  for (const s of ['', 'abc', '1/0', '1,2,3', '--2']) assert.equal(parseNum(s), null, s);
});
test('correção aceita arredondamento e porcentagem, e recusa o resto', () => {
  assert.ok(right(parseNum('33%'), 1 / 3)); assert.ok(right(parseNum('0,33'), 1 / 3)); assert.ok(right(parseNum('14,1%'), 14.14)); assert.ok(!right(parseNum('0,3'), 1 / 3)); assert.ok(!right(parseNum('0'), .02)); assert.ok(!right(null, 1));
});
test('a resposta escrita de cada questão é aceita', () => { for (const x of T.itens) { const v = parseNum(String(x.r).replace('.', ',')); assert.ok(right(v, x.r), x.id); } });
test('contas e prova: gabarito certo e quatro alternativas distintas', () => {
  for (let i = 0; i < 3000; i++) { const [q, r] = conta(); assert.ok(Math.abs(calc(q) - r) < 1e-9, q); const p = prova(); assert.equal(new Set(p.op).size, 4); assert.ok(p.op.includes(p.r)); assert.ok(Math.abs(calc(p.q) - parseNum(p.r).v) < 6e-4, `${p.q} = ${p.r}`); }
});
test('questão do dia não repete em 36 dias', () => { const s = new Set(); for (let d = 0; d < 36; d++) s.add(questaoDoDia(T.itens, new Date(Date.UTC(2026, 11, 1 + d)).toISOString().slice(0, 10)).id); assert.equal(s.size, 36); });
