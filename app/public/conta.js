// Toda a conta da viagem fica aqui, separada da tela, para dar para testar.
export const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const ANO = 2027;
export const milhar = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, '.');
export const reais = (v) => 'R$\u00a0' + milhar(v);
export const inicial = (t) => t.charAt(0).toUpperCase() + t.slice(1);
export const dia = (d) => (d === 1 ? '1º' : String(d));
export const ultimo = (m) => new Date(ANO, m + 1, 0).getDate();
export const pessoas = (n) => n + (n > 1 ? ' pessoas' : ' pessoa');
export const dias = (d) => d + (d > 1 ? ' dias' : ' dia');

/** Quanto UMA pessoa paga por este gasto. */
export const porPessoa = (r, c) => (r.v * (r.dia ? c.d : 1)) / (r.divi ? c.n : 1);
export const soma = (itens, k, c) => itens.reduce((t, r) => (r.k === k ? t + porPessoa(r, c) : t), 0);

export const quando = (c, k) => {
  const m = c['m' + k], d = c['d' + k];
  if (!m.length) return 'Escolher data';
  if (m.length === 1 && d) return dia(d) + ' de ' + MES[m[0]];
  const nomes = m.map((x) => MES[x]);
  return inicial(m.length > 2 ? nomes.slice(0, -1).join(', ') + ' ou ' + nomes.at(-1) : nomes.join(' ou '));
};
export const quandoCurto = (c, k) => {
  const m = c['m' + k];
  if (m.length > 2) return inicial(m.slice(0, 3).map((x) => MES[x].slice(0, 3)).join(', ')) + (m.length > 3 ? '…' : '');
  if (m.length === 2) return inicial(m.map((x) => (MES[x].length > 6 ? MES[x].slice(0, 3) : MES[x])).join(' ou '));
  return quando(c, k);
};
export const volta = (c, k) => {
  const m = c['m' + k], d = c['d' + k];
  if (!m.length) return 'Marque pelo menos um mês';
  if (m.length > 1) return 'Data em aberto';
  if (!d) return 'Ainda sem dia certo';
  const r = new Date(ANO, m[0], d + c.d);
  return 'Volta em ' + dia(r.getDate()) + ' de ' + MES[r.getMonth()] + ', com ' + dias(c.d);
};

/** Junta o mesmo tipo de gasto das duas viagens (Passagem com Passagem). */
export const tipo = (r) => ('phctrsxmkugi'.includes(r.ic) ? r.ic : r.ic + ':' + r.n.trim().toLowerCase());
const NOME = { r: 'Roupa e itens', x: 'Taxas' };

export function comparar(itens, c) {
  const by = {};
  for (const r of itens) {
    if (r.k !== 'a' && r.k !== 'b') continue;
    const id = tipo(r), g = (by[id] ??= { id, n: NOME[r.ic] || r.n || 'Sem nome', v: [0, 0] });
    g.v[r.k === 'a' ? 0 : 1] += porPessoa(r, c);
  }
  return Object.values(by).sort((p, q) => Math.abs(q.v[0] - q.v[1]) - Math.abs(p.v[0] - p.v[1]));
}
export function tipos(itens, ks, pular = {}) {
  const m = {};
  for (const r of itens) {
    const id = tipo(r);
    if (!ks.includes(r.k) || pular[id]) continue;
    (m[id] ??= { id, n: NOME[r.ic] || r.n || 'Sem nome', ic: r.ic, itens: [] }).itens.push(r);
  }
  return m;
}
export function veredito(c, a, b) {
  const dif = Math.round(a) - Math.round(b);
  if (!a && !b) return { dif, vazio: true, t: 'Bora colocar os preços', d: `Abre ${c.na} ou ${c.nb} e toca em um gasto. A comparação aparece aqui.` };
  if (!a || !b) return { dif, vazio: true, t: 'Falta um lado', d: `Coloca os preços de ${a ? c.nb : c.na} para comparar.` };
  if (dif <= 0) return { dif, t: c.na + ', sem pensar', d: dif ? `${c.na} está ${reais(-dif)} mais barato por pessoa.` : 'As duas viagens custam o mesmo por pessoa.' };
  if (dif <= c.lim) return { dif, t: 'Dá pra ir de ' + c.na, d: `São só ${reais(dif)} a mais por pessoa, dentro do que você topa.` };
  return { dif, t: c.nb + ' está na frente', d: `${c.na} custa ${reais(dif)} a mais por pessoa. Se cair ${reais(dif - c.lim)}, compensa.` };
}
/** Aplica por cima do que veio do servidor o que ainda não foi enviado. */
export function aplicar(base, ops) {
  const itens = new Map(base.itens.map((r) => [r.id, r])), cfg = { ...base.cfg };
  for (const o of ops) {
    if (o.t === 'cfg') cfg[o.chave] = o.valor;
    else {
      const r = itens.get(o.id);
      if (r) itens.set(o.id, { ...r, ...o.set });
      else if (o.novo) itens.set(o.id, { id: o.id, n: '', v: 0, dia: 0, ic: 'n', divi: 0, pos: 0, sug: 0, fora: 0, ...o.set });
    }
  }
  return { rev: base.rev, cfg, itens: [...itens.values()].filter((r) => !r.fora).sort((p, q) => p.pos - q.pos) };
}
