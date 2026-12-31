// Ordem de estudo: pré-requisitos e prioridade de cada perfil.
// Pré-requisitos diretos, definidos a partir do conteúdo dos capítulos
export const PRE = { M2: ['M1'], M3: ['M1'], M4: ['M1'], M5: ['M2', 'M3'], M6: ['M1'], M7: ['M4', 'M3'], M8: ['M7', 'M6'], M9: ['M4', 'C2'], C2: ['C1'], C3: ['C1'], C4: ['C2'], C5: ['C2', 'M4'], F2: ['F1'], F3: ['F1', 'M3', 'M4'], F4: ['F1', 'M1'], O1: ['F4'], O2: ['F1', 'M1'], O3: ['C5'], O4: ['F1', 'M4'], O5: ['C5', 'M5'], O6: ['C4', 'F2'] };
// Maior foco do perfil primeiro e opcionais no fim, sem passar à frente de um pré-requisito da mesma etapa.
// Um pré-requisito opcional para o perfil não é puxado para cima.
export function stageOrder(p, stage, weight) {
  const pos = c => p.track.findIndex(t => t.code === c), opt = c => weight(c) === 'O';
  const cs = p.track.filter(t => t.stage === stage && t.code).map(t => t.code).sort((a, b) => opt(a) - opt(b) || p.focus[b] - p.focus[a] || pos(a) - pos(b));
  const out = [], visit = c => { if (out.includes(c)) return; for (const q of cs) if ((PRE[c] || []).includes(q) && (!opt(q) || opt(c))) visit(q); out.push(c); };
  cs.forEach(visit); return out;
}
