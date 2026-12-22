import { html, render, useState, useEffect, useRef } from '/preact.js';
import * as K from '/conta.js';

const I = { p: 'M3 13l18-8-6 16-3-7z', h: 'M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-8v5', c: 'M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 12V3c-2 2-3 5-3 9h3v9', t: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7', b: 'M5 17V5h14v12zM5 12h14M8 17v2M16 17v2', r: 'M8 4L3 8l2 4 2-1v9h10v-9l2 1 2-4-5-4c-1 2-7 2-8 0z', s: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z', x: 'M3 6h18v12H3zM3 10h18', n: 'M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z', m: 'M6 8h12l1 12H5zM9 8V6a3 3 0 0 1 6 0v2', k: 'M12 3v18M4 7.5l16 9M20 7.5l-16 9', u: 'M3 12a9 9 0 0 1 18 0zM12 12v7a2 2 0 0 0 4 0', g: 'M4 10h16v10H4zM3 7h18v3H3zM12 7v13', i: 'M12 4l9 16H3zM12 10v4M12 17v.1',
  lixo: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', lapis: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3', mais: 'M12 5v14M5 12h14', menos: 'M6 12h12', apaga: 'M9 6h12v12H9l-6-6zM12 10l4 4M16 10l-4 4', gente: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M16 5a3 3 0 0 1 0 6M18 14c2.5.5 4 2.5 4 5', monte: 'M2 20L9 6l4 7 3-4 6 11z', barco: 'M11 3v12M11 3c5 3 7 7 7 11h-7M4 19c2-2 4-2 6 0s4 2 6 0 3-1 4 0', balanca: 'M12 4v16M5 8h14M5 8l-3 6a3 3 0 0 0 6 0zM19 8l-3 6a3 3 0 0 0 6 0zM8 20h8', ajuste: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M8 14.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5' };
const Ic = ({ d, z = 22 }) => html`<svg aria-hidden="true" width=${z} height=${z} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d=${I[d] || I.n} /></svg>`;

/* ---------- dados: o que está no servidor + o que ainda não foi enviado ---------- */
const ler = (c, p) => { try { return JSON.parse(localStorage.getItem(c)) ?? p; } catch { return p; } };
const gravar = (c, v) => { try { localStorage.setItem(c, JSON.stringify(v)); } catch { /* sem espaço: segue só na memória */ } };
let base = ler('viagem', null), fila = ler('viagem-fila', []), enviando = 0, falhou = false, relogio, avisar = () => {};
const nova = (d) => { if (d.itens && (!base || d.rev >= base.rev)) { base = d; gravar('viagem', base); } };
async function pedir(corpo) {
  const r = await fetch('/api/viagem' + (corpo || !base ? '' : '?rev=' + base.rev), corpo ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(15000) } : { cache: 'no-store', signal: AbortSignal.timeout(15000) });
  if (r.status === 400) return { recusado: true };
  if (!r.ok) throw new Error(r.status);
  return r.json();
}
async function sincronizar() {
  if (enviando) return;
  const lote = fila.slice(0, 60);
  enviando = lote.length || -1;
  try {
    const d = await pedir(lote.length ? { ops: lote } : null);
    if (lote.length) { fila = fila.slice(lote.length); gravar('viagem-fila', fila); }
    if (!d.recusado) nova(d);
    falhou = false;
  } catch { falhou = true; }
  enviando = 0;
  avisar();
  if (fila.length && !falhou) agendar(50);
}
const agendar = (ms) => { clearTimeout(relogio); relogio = setTimeout(sincronizar, ms); };
function mudar(...ops) {
  for (const o of ops) {
    // Junta com a mudança anterior do mesmo lugar, se ela ainda não saiu daqui.
    const j = fila.findIndex((q, x) => x >= Math.max(0, enviando) && q.t === o.t && (o.t === 'cfg' ? q.chave === o.chave : q.id === o.id));
    if (j < 0) fila = [...fila, o];
    else fila = fila.map((q, x) => (x !== j ? q : o.t === 'cfg' ? o : { ...q, novo: q.novo || o.novo, set: { ...q.set, ...o.set } }));
  }
  gravar('viagem-fila', fila);
  avisar();
  agendar(350);
}
const cfg = (chave, valor) => mudar({ t: 'cfg', chave, valor });
setInterval(() => { if (!document.hidden) sincronizar(); }, 4000);
document.addEventListener('visibilitychange', () => { sincronizar(); });
addEventListener('online', sincronizar);

/* ---------- peças ---------- */
const FOTO = { a: ['/santiago.webp', 'Lago entre montanhas nevadas ao pôr do sol, em Portillo, no Chile', '75% 50%'], b: ['/maceio.webp', 'Bugue espirrando água na beira da praia', '49% 50%'] };
const Foto = ({ k, c = '' }) => html`<div class=${'foto ' + c}><img src=${FOTO[k][0]} alt=${FOTO[k][1]} style=${{ objectPosition: FOTO[k][2] }} /></div>`;
const Rs = ({ v }) => html`<span class="cifra">R$</span>${K.milhar(v)}`;
const nomeDe = (c, k) => c['n' + k] || (k === 'a' ? 'Destino 1' : 'Destino 2');
const cabe = (t, px, folga) => Math.min(px, Math.floor((px * folga) / Math.max(1, t.length))) + 'px';
const Passo = ({ t, menos, mais }) => html`<div class="passo"><button aria-label="Diminuir" onClick=${menos}><${Ic} d="menos" z=${24} /></button><span>${t}</span><button aria-label="Aumentar" onClick=${mais}><${Ic} d="mais" z=${24} /></button></div>`;

function Data({ k, v, abrir, curto, lado = '' }) {
  return html`<button class=${'data ' + lado} aria-label=${'Mudar destino e data de ' + nomeDe(v.cfg, k)} onClick=${() => abrir({ q: 'data', k })}>${curto ? K.quandoCurto(v.cfg, k) : K.quando(v.cfg, k) + (v.cfg['m' + k].length ? ' de ' + K.ANO : '')}<${Ic} d="lapis" z=${17} /></button>`;
}

function Viagem({ k, v, abrir, excluir }) {
  const c = v.cfg, tot = K.soma(v.itens, k, c), n = nomeDe(c, k), itens = v.itens.filter((r) => r.k === k);
  const sub = (r) => (!r.v ? (r.divi ? 'Dividido por ' + c.n : 'Por pessoa') + (r.dia ? ', por dia' : '') : r.divi ? K.reais(r.v) + (r.dia ? '/dia' : '') + ' ÷ ' + K.pessoas(c.n) : r.dia ? K.reais(r.v) + ' por dia' : Math.round((K.porPessoa(r, c) / (tot || 1)) * 100) + '% do total');
  return html`<section class=${'viagem ' + k} aria-label=${n}>
    <div class="cab-viagem"><${Foto} k=${k} /><div class="nome"><h2>${n}</h2><${Data} k=${k} v=${v} abrir=${abrir} /></div>
      <div class="tot"><b><${Rs} v=${tot} /></b><span>por pessoa<br />${K.reais(tot * c.n)} no grupo</span></div></div>
    <div class="gastos">
      ${itens.map((r) => html`<div class="sw" key=${r.id}>
        <button class="gasto" onClick=${() => abrir({ q: 'gasto', k, id: r.id })}><span class="ico"><${Ic} d=${r.ic} /></span><span class="m"><b>${r.n || 'Sem nome'}</b><span>${sub(r)}</span></span>${r.v ? html`<span class="q">${K.reais(K.porPessoa(r, c))}</span>` : html`<span class="q sem">Colocar preço</span>`}</button>
        <button class="ex" tabindex="-1" aria-label=${'Excluir ' + (r.n || 'gasto')} onClick=${() => excluir(r)}>Excluir</button></div>`)}
      ${!itens.length && html`<p class="vazio">Nenhum gasto aqui ainda.</p>`}
      <button class="mais" onClick=${() => abrir({ q: 'novo', k })}><${Ic} d="mais" />Adicionar gasto</button>
    </div></section>`;
}

function Comparacao({ v, irAjustes, mesa }) {
  const c = v.cfg, a = K.soma(v.itens, 'a', c), b = K.soma(v.itens, 'b', c), [tudo, setTudo] = useState(false);
  const [lim, setLim] = useState(null), L = lim ?? c.lim, cc = { ...c, na: nomeDe(c, 'a'), nb: nomeDe(c, 'b'), lim: L };
  const ver = K.veredito(cc, a, b), lista = K.comparar(v.itens, c).filter((x) => x.v[0] || x.v[1]), mx = Math.max(1, ...lista.map((x) => Math.max(...x.v)));
  const soltar = () => { if (lim !== null) { cfg('lim', lim); setLim(null); } };
  const dif = (x) => { const d = Math.round(x.v[0]) - Math.round(x.v[1]); return d ? (d > 0 ? cc.na : cc.nb) + ' +' + K.milhar(Math.abs(d)) : 'igual'; };
  return html`
    <button class="pilula" onClick=${irAjustes}><${Ic} d="gente" z=${20} />${K.pessoas(c.n)}, ${K.dias(c.d)}</button>
    <div class="ver" aria-live="polite"><h1>${ver.t}</h1><p>${ver.d}</p></div>
    <div class="regua"><div class="top"><label for="lim">Pago a mais por ${cc.na}</label><span>até ${K.reais(L)}</span></div>
      <div class="trilho"><i></i><i style=${{ width: `calc(16px + (100% - 32px) * ${L / 5000})` }}></i><input id="lim" class="rg" type="range" min="0" max="5000" step="100" value=${L} onInput=${(e) => setLim(Number(e.target.value))} onChange=${soltar} /></div>
      ${!ver.vazio && html`<div class="hoje"><div style=${{ left: Math.max(9, Math.min(91, ver.dif / 50)) + '%' }}><svg aria-hidden="true" width="14" height="8" viewBox="0 0 14 8"><path d="M7 0l7 8H0z" fill="#F4702A" /></svg>hoje ${K.reais(Math.max(0, ver.dif))}</div></div>`}</div>
    ${lista.length > 0 && html`<div class="difs"><div class="cab"><h2>Onde está a diferença</h2>${lista.length > 3 && html`<button onClick=${() => setTudo(!tudo)}>${tudo ? 'Ver menos' : 'Ver tudo'}</button>`}</div>
      <div class="lista">${(tudo ? lista : lista.slice(0, 3)).map((x) => html`<div key=${x.id}><div class="lin"><span>${x.n}</span><span style=${{ color: x.v[0] >= x.v[1] ? '#1D3F7A' : '#A8410A' }}>${dif(x)}</span></div><div class="barra" style=${{ width: (x.v[0] / mx) * 100 + '%' }}></div><div class="barra l" style=${{ width: (x.v[1] / mx) * 100 + '%' }}></div></div>`)}</div></div>`}
    <div class="nota">${mesa ? `Azul é ${cc.na}, laranja é ${cc.nb}. ` : ''}Todo mundo que abre o app vê e edita esta mesma lista.</div>`;
}

function Ajustes({ v, abrir }) {
  const c = v.cfg, on = K.tipos(v.itens, ['a', 'b']), off = K.tipos(v.itens, ['sa', 'sb'], on);
  const Regra = (t) => {
    const marca = (divi) => mudar(...v.itens.filter((r) => K.tipo(r) === t.id && r.divi !== divi).map((r) => ({ t: 'item', id: r.id, set: { divi } })));
    const d = t.itens.every((r) => r.divi), i = t.itens.every((r) => !r.divi);
    return html`<div class="regra" key=${t.id}><${Ic} d=${t.ic} /><b>${t.n}</b><div class="chave" role="group" aria-label=${t.n}><button class=${i ? 'on' : ''} aria-pressed=${i} onClick=${() => marca(0)}>Individual</button><button class=${d ? 'on div' : ''} aria-pressed=${d} onClick=${() => marca(1)}>Dividido</button></div></div>`;
  };
  const Dest = (k) => html`<button class=${'dest ' + k} onClick=${() => abrir({ q: 'data', k })}><span class="mini"><${Foto} k=${k} /></span><span class="m"><b>${nomeDe(c, k)}</b><span>${K.quando(c, k)}${c['m' + k].length ? ' de ' + K.ANO : ''}</span></span><${Ic} d="lapis" z=${20} /></button>`;
  return html`<div class="aj"><h1>Ajustes</h1>
    <section><h2>Quem vai e quantos dias</h2><div class="sub">Vale para as duas viagens.</div><div class="pilha"><${Passo} t=${K.pessoas(c.n)} menos=${() => cfg('n', Math.max(1, c.n - 1))} mais=${() => cfg('n', Math.min(12, c.n + 1))} /><${Passo} t=${K.dias(c.d)} menos=${() => cfg('d', Math.max(1, c.d - 1))} mais=${() => cfg('d', Math.min(30, c.d + 1))} /></div></section>
    <section><h2>Destinos e datas</h2><div class="pilha">${Dest('a')}${Dest('b')}</div></section>
    <section><h2>Individual ou dividido</h2><div class="sub">O que você marcar aqui vale para as duas viagens.</div><div style="padding-top:14px">${Object.values(on).map(Regra)}</div></section>
    ${Object.keys(off).length > 0 && html`<section><h2>Se você adicionar depois</h2><div class="sub">Já entram na lista do jeito marcado aqui.</div><div style="padding-top:14px">${Object.values(off).map(Regra)}</div></section>`}
    <div class="nota">Fotos: <a href="https://commons.wikimedia.org/wiki/File:Pink_sunset_at_Laguna_del_Inca,_Ski_Portillo,_Chile_-_Puesta_de_sol_rosada_en_la_Laguna_del_Inca,_Ski_Portillo_Chile.jpg" target="_blank" rel="noopener">Nbendersky</a> e <a href="https://commons.wikimedia.org/wiki/File:Mega_Aventures_Buggies.jpg" target="_blank" rel="noopener">Funcheta</a>, via Wikimedia Commons, <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br" target="_blank" rel="noopener">CC BY-SA 4.0</a>, cortadas.</div></div>`;
}

/* ---------- painéis ---------- */
function EditarGasto({ r, novo, v, ras, setRas, salvar, cancelar, excluir, mesa }) {
  const x = { ...r, ...ras }, c = v.cfg, [zerar, setZerar] = useState(true), campo = useRef();
  const muda = (q) => setRas({ ...ras, ...q });
  const tecla = (t) => { muda({ v: Number(((zerar ? '' : String(x.v)) + t).slice(0, 6)) }); setZerar(false); };
  useEffect(() => { if (mesa) { campo.current.focus(); campo.current.select(); } }, []);
  const S = (p, q, l) => html`<button class=${x[p] === q ? 'on' : ''} aria-pressed=${x[p] === q} onClick=${() => muda({ [p]: q })}>${l}</button>`;
  return html`<div class="ed-top"><span class="ico"><${Ic} d=${x.ic} /></span><div class="m"><input class="ed-nome" aria-label="Nome do gasto" placeholder="Nome do gasto" maxlength="40" autocomplete="off" enterkeyhint="done" value=${x.n} onInput=${(e) => muda({ n: e.target.value })} onKeyDown=${(e) => e.key === 'Enter' && e.target.blur()} />${nomeDe(c, r.k.slice(-1))}</div>${!novo && html`<button class="lixo" aria-label="Excluir gasto" onClick=${excluir}><${Ic} d="lixo" /></button>`}</div>
    <div class="ed-val"><input ref=${campo} aria-label="Valor em reais" inputmode="none" autocomplete="off" value=${K.milhar(x.v)} onInput=${(e) => { const n = Number(e.target.value.replace(/\D/g, '').slice(0, 6)) || 0; e.target.value = K.milhar(n); muda({ v: n }); setZerar(false); }} onKeyDown=${(e) => e.key === 'Enter' && salvar()} /><div>${x.v ? 'Cada um paga ' + K.reais(K.porPessoa(x, c)) + (x.dia ? ' em ' + K.dias(c.d) : '') : 'Digite o preço'}</div></div>
    <div class="segs">${S('divi', 0, 'Por pessoa')}${S('divi', 1, 'Dividir por ' + c.n)}</div>
    <div class="segs">${S('dia', 0, 'Valor total')}${S('dia', 1, 'Por dia')}</div>
    <div class="teclas">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0'].map((t) => html`<button key=${t} onClick=${() => tecla(t)}>${t}</button>`)}<button aria-label="Apagar" onClick=${() => { muda({ v: zerar ? 0 : Math.floor(x.v / 10) }); setZerar(false); }}><${Ic} d="apaga" z=${26} /></button></div>
    <div class="fim"><button class="nao" onClick=${cancelar}>Cancelar</button><button class="sim" onClick=${salvar}>${novo ? 'Adicionar' : 'Pronto'}</button></div>`;
}
function EditarData({ k, v, ras, setRas, salvar, cancelar }) {
  const c = { ...v.cfg, ...ras }, m = c['m' + k], d = c['d' + k], muda = (q) => setRas({ ...ras, ...q });
  const marca = (x) => { const z = m.includes(x) ? m.filter((y) => y !== x) : [...m, x].sort((p, q) => p - q); muda({ ['m' + k]: z, ['d' + k]: z.length === 1 ? Math.min(d, K.ultimo(z[0])) : 0 }); };
  return html`<div><label class="rot" for="dest">Destino</label><input id="dest" class="dest-in" maxlength="14" autocomplete="off" enterkeyhint="done" value=${c['n' + k]} onInput=${(e) => muda({ ['n' + k]: e.target.value })} onKeyDown=${(e) => e.key === 'Enter' && e.target.blur()} /></div>
    <div><div class="rot">Mês, pode marcar mais de um</div><div class="meses">${K.MES.map((n, x) => html`<button key=${x} class=${m.includes(x) ? 'on' : ''} aria-pressed=${m.includes(x)} onClick=${() => marca(x)}>${K.inicial(n.slice(0, 3))}</button>`)}</div></div>
    ${m.length === 1 && html`<div><div class="rot" style="padding-bottom:10px">Dia da ida</div><${Passo} t=${d ? 'Dia ' + d : 'Sem dia certo'} menos=${() => muda({ ['d' + k]: Math.max(0, d - 1) })} mais=${() => muda({ ['d' + k]: Math.min(K.ultimo(m[0]), d + 1) })} /></div>`}
    <div class="caixa"><b>${m.length ? K.quando(c, k) + ' de ' + K.ANO : 'Nenhum mês marcado'}</b>${K.volta(c, k)}</div>
    <div class="fim"><button class="nao" onClick=${cancelar}>Cancelar</button><button class="sim" onClick=${salvar}>Pronto</button></div>`;
}
const Sugestoes = ({ k, v, escolher, criar }) => {
  const s = v.itens.filter((r) => r.k === 's' + k);
  return html`<div><h2 class="g">${s.length ? 'Já pensou nisso?' : 'Novo gasto'}</h2><div class="exp">${s.length ? `Toque para incluir em ${nomeDe(v.cfg, k)}.` : 'As sugestões já estão todas na lista.'}</div></div>
    ${s.length > 0 && html`<div class="sugs">${s.map((r) => html`<button key=${r.id} onClick=${() => escolher(r)}><${Ic} d=${r.ic} z=${26} /><span><b>${r.n}</b><span>${r.v ? K.reais(r.v) + (r.divi ? ' do grupo' : '') : r.divi ? 'Dividido' : 'Por pessoa'}</span></span></button>`)}</div>`}
    <button class="sim" onClick=${criar}>Criar outro gasto</button>`;
};

/* ---------- app ---------- */
const larga = matchMedia('(min-width: 1000px)');
function App() {
  const [, volta] = useState(0), [mesa, setMesa] = useState(larga.matches), [aba, setAba] = useState(1), [p, setP] = useState(null), [ras, setRas] = useState({}), [desf, setDesf] = useState(null), [troca, setTroca] = useState(null), [, setInst] = useState(0);
  const caixa = useRef(), aberto = useRef(false);
  useEffect(() => {
    avisar = () => volta((x) => x + 1);
    sincronizar();
    larga.addEventListener('change', (e) => setMesa(e.matches));
    addEventListener('popstate', () => { aberto.current = false; setP(null); }); // botão voltar do celular fecha o painel
    avisarInstalar = () => setInst((x) => x + 1);
    atualizacoes(setTroca, () => aberto.current);
  }, []);
  useEffect(() => {
    document.body.style.overflow = p ? 'hidden' : '';
    if (p && caixa.current) caixa.current.scrollTop = 0;
    if (!p) return;
    const t = (e) => { if (e.key === 'Escape') fechar(); };
    addEventListener('keydown', t);
    return () => removeEventListener('keydown', t);
  }, [p]);
  useEffect(() => { if (!desf) return; const t = setTimeout(() => setDesf(null), 7000); return () => clearTimeout(t); }, [desf]);
  if (!base) return html`<p class="carregando">${falhou ? 'Sem internet. Assim que voltar, eu abro.' : 'Abrindo as viagens…'}</p>`;

  const v = K.aplicar(base, fila);
  const abrir = (q) => { if (!aberto.current) { history.pushState({ painel: 1 }, ''); aberto.current = true; } setDesf(null); setRas({}); setP(q); };
  const fechar = () => { setP(null); if (aberto.current) { aberto.current = false; history.back(); } };
  const excluir = (r) => { mudar({ t: 'item', id: r.id, set: r.sug ? { k: 's' + r.k } : { fora: 1 } }); if (p) fechar(); setDesf({ id: r.id, n: r.n || 'Gasto', set: r.sug ? { k: r.k } : { ...r, id: undefined, fora: 0 }, novo: !r.sug }); };
  const desfazer = () => { const { id: _, ...set } = desf.set; mudar({ t: 'item', id: desf.id, novo: desf.novo, set }); setDesf(null); };
  const ir = (t) => { setAba(t); setDesf(null); scrollTo(0, 0); };

  // Painel de um gasto: "ras" é o rascunho, só vai para o grupo no Pronto (ou tocando fora).
  const fim = Math.max(0, ...v.itens.map((r) => r.pos)) + 1;
  const alvo = p?.q === 'gasto' ? (p.novo ? p.r : v.itens.find((r) => r.id === p.id)) : null;
  const guardar = () => {
    const mud = Object.fromEntries(Object.entries(ras).map(([c, x]) => [c, typeof x === 'string' ? x.trim() : x]));
    if (p.q === 'gasto' && p.novo) {
      const { id, ...tudo } = { ...p.r, ...mud };
      if (p.r.sug) mudar({ t: 'item', id, set: { ...mud, k: p.k, pos: fim } });
      else if (tudo.v || tudo.n) mudar({ t: 'item', id, novo: true, set: { ...tudo, n: tudo.n || 'Outro gasto', k: p.k, pos: fim } });
    } else if (p.q === 'gasto' && alvo) {
      const set = Object.fromEntries(Object.entries(mud).filter(([c, x]) => alvo[c] !== x && !(c === 'n' && !x)));
      if (Object.keys(set).length) mudar({ t: 'item', id: alvo.id, set });
    } else if (p.q === 'data') for (const [c, x] of Object.entries(mud)) if (!(c[0] === 'n' && !x) && JSON.stringify(v.cfg[c]) !== JSON.stringify(x)) cfg(c, x);
    fechar();
  };
  const tocarFora = () => (p.novo ? fechar() : guardar());
  const vazio = (k) => ({ id: 'n' + (crypto.randomUUID?.() ?? Date.now() + '-' + Math.random().toString(36).slice(2)), k, n: '', v: 0, dia: 0, ic: 'n', divi: 0, sug: 0 });
  const ed = { v, ras, setRas, salvar: guardar, cancelar: fechar, mesa };
  const painel = p && !(p.q === 'gasto' && !alvo) && html`<div class="veu"><button class="fora" aria-label="Fechar" tabindex="-1" onClick=${tocarFora}></button>
    <div class=${'painel ' + (p.k || '')} role="dialog" aria-modal="true" aria-label=${{ gasto: 'Gasto', novo: 'Adicionar gasto', data: 'Destino e data', ajustes: 'Ajustes', icone: 'Trocar o ícone' }[p.q]} ref=${caixa} key=${p.q + (p.id || p.r?.id || '')}><div class="puxa"></div>
      ${p.q === 'gasto' && html`<${EditarGasto} ...${ed} r=${alvo} novo=${p.novo} excluir=${() => excluir(alvo)} />`}
      ${p.q === 'novo' && html`<${Sugestoes} k=${p.k} v=${v} escolher=${(r) => abrir({ q: 'gasto', k: p.k, novo: true, r })} criar=${() => abrir({ q: 'gasto', k: p.k, novo: true, r: vazio(p.k) })} />`}
      ${p.q === 'data' && html`<${EditarData} ...${ed} k=${p.k} />`}
      ${p.q === 'icone' && html`<${TrocarIcone} fechar=${fechar} />`}
      ${p.q === 'ajustes' && html`<${Ajustes} v=${v} abrir=${abrir} /><button class="sim" onClick=${fechar}>Pronto</button>`}
    </div></div>`;
  const aviso = desf ? html`<div class="aviso" role="status"><span>${desf.n} excluído</span><button onClick=${desfazer}>Desfazer</button></div>`
    : falhou && !p ? html`<div class="aviso" role="status"><span>${fila.length ? 'Sem internet. Guardei aqui e envio quando voltar.' : 'Sem internet. Mostrando os últimos valores.'}</span></div>` : null;
  const tela = html`<${Atualizando} t=${troca} />`, icone = html`<${CartaoIcone} abrir=${abrir} mesa=${mesa} />`;
  const com = { v, abrir, excluir };

  if (mesa) return html`<div class="mesa"><div class="tres"><${Viagem} k="a" ...${com} /><div class="meio">${icone}<${Comparacao} v=${v} mesa irAjustes=${() => abrir({ q: 'ajustes' })} /></div><${Viagem} k="b" ...${com} /></div>${aviso}${painel}${tela}</div>`;

  const Lado = (k, l, t) => { const n = nomeDe(v.cfg, k), s = K.soma(v.itens, k, v.cfg); return html`<button class=${'lado ' + l} onClick=${() => ir(t)} aria-label=${`Ver ${n}, ${K.reais(s)} por pessoa`}><b style=${{ fontSize: cabe(n, 32, 9) }}>${n}</b><span class="val" style=${s >= 9999.5 ? { fontSize: '32px' } : {}}><${Rs} v=${s} /></span></button>`; };
  const Aba = (t, d, l, c = '') => html`<button class=${c + (aba === t ? ' on' : '')} aria-current=${aba === t ? 'page' : undefined} onClick=${() => ir(t)}><${Ic} d=${d} /><span>${l}</span></button>`;
  return html`<div class="fone"><main class="in" key=${aba}>
      ${aba === 1 && html`<div class="capa"><${Foto} k="b" c="dir" /><div class="risco"></div><div class="esq"><${Foto} k="a" /></div>${Lado('a', 'l', 0)}${Lado('b', 'r', 2)}<${Data} k="a" v=${v} abrir=${abrir} curto lado="l" /><${Data} k="b" v=${v} abrir=${abrir} curto lado="r" /></div><div class="corpo">${icone}<${Comparacao} v=${v} irAjustes=${() => ir(3)} /></div>`}
      ${aba === 0 && html`<${Viagem} k="a" ...${com} />`}
      ${aba === 2 && html`<${Viagem} k="b" ...${com} />`}
      ${aba === 3 && html`<div class="pag-aj"><${Ajustes} v=${v} abrir=${abrir} /></div>`}
    </main><div class="nevoa"></div><nav class="nav" aria-label="Principal">${Aba(1, 'balanca', 'Comparar')}${Aba(0, 'monte', nomeDe(v.cfg, 'a'), 'a')}${Aba(2, 'barco', nomeDe(v.cfg, 'b'), 'b')}${Aba(3, 'ajuste', 'Ajustes')}</nav>${aviso}${painel}${tela}</div>`;
}

/* ---------- instalação e versão nova ---------- */
async function atualizacoes(setTroca, ocupado) {
  if (!('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker, tinha = sw.controller;
  let trocando = false, inicio = 0;
  const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
  sw.addEventListener('message', ({ data }) => {
    if (data?.feito && trocando) setTroca({ feito: data.feito });
    if (data?.versao) {
      const antes = ler('versao', base && tinha ? 'antiga' : null);
      gravar('versao', data.versao);
      if (antes && antes !== data.versao) { setTroca({ pronto: true }); setTimeout(() => setTroca(null), 1800); }
    }
  });
  sw.addEventListener('controllerchange', async () => {
    if (!trocando) return;
    setTroca({ feito: 1 });
    await dormir(Math.max(0, 1200 - (Date.now() - inicio))); // dá tempo de ver que está atualizando
    location.reload();
  });
  const baixar = async (novo) => {
    if (!novo || !sw.controller || trocando) return;
    novo.postMessage('eu cuido');
    while (ocupado()) await dormir(400); // não interrompe quem está editando
    if (novo.state === 'redundant') return;
    if (novo.state === 'activated') return location.reload();
    trocando = true; inicio = Date.now(); setTroca({ feito: 0.05 });
    // Pede a troca até ela acontecer: um pedido só às vezes se perde.
    for (let i = 0; i < 60; i++) {
      if (novo.state === 'activated') return; // o controllerchange recarrega
      if (novo.state === 'redundant') break;
      if (novo.state === 'installed') novo.postMessage('atualizar');
      await dormir(500);
    }
    trocando = false; setTroca(null);
  };
  sw.controller?.postMessage('versao');
  const reg = await sw.register('/sw.js', { updateViaCache: 'none' }).catch(() => null);
  if (!reg) return;
  reg.pushManager?.getSubscription().then((s) => s?.unsubscribe()).catch(() => {}); // avisos do app antigo de passagens
  reg.addEventListener('updatefound', () => baixar(reg.installing));
  baixar(reg.installing || reg.waiting);
  const procurar = () => { if (!document.hidden) reg.update().catch(() => {}); };
  document.addEventListener('visibilitychange', procurar);
  setInterval(procurar, 5 * 60000);
}
const Atualizando = ({ t }) => t && html`<div class=${'atu' + (t.pronto ? ' fim-atu' : '')} role="status"><img src="/praonde-192.png" alt="" width="96" height="96" /><b>${t.pronto ? 'Tudo atualizado' : 'Atualizando o app'}</b><p>${t.pronto ? 'Você já está na versão nova.' : 'Só um instante, ele volta sozinho.'}</p><div class="atu-barra"><i style=${{ width: (t.pronto ? 100 : t.feito * 100) + '%' }}></i></div></div>`;

let convite = null, avisarInstalar = () => {};
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); convite = e; avisarInstalar(); });
addEventListener('appinstalled', () => { convite = null; gravar('icone', 2); avisarInstalar(); });
const instalado = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const maca = /iphone|ipad|ipod/i.test(navigator.userAgent) || (/mac/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
function CartaoIcone({ abrir, mesa }) {
  const [, vai] = useState(0);
  const Cartao = (t, d, acoes) => html`<div class="cartao"><img src="/praonde-192.png" alt="" width="56" height="56" /><div><b>${t}</b><p>${d}</p><div class="acoes">${acoes}</div></div></div>`;
  if (instalado()) {
    if (mesa || ler('icone', 0) === 2) return null;
    return Cartao('O ícone do app é este', 'Na sua tela inicial ainda está o antigo? Dá pra trocar rapidinho.', html`<button class="cheio" onClick=${() => abrir({ q: 'icone' })}>Trocar</button><button onClick=${() => { gravar('icone', 2); vai((x) => x + 1); }}>Já está certo</button>`);
  }
  if (!convite) return null;
  return Cartao('Coloca na tela inicial', 'Abre como aplicativo, com um toque.', html`<button class="cheio" onClick=${async () => { const c = convite; convite = null; await c.prompt(); vai((x) => x + 1); }}>Instalar</button>`);
}
function TrocarIcone({ fechar }) {
  const [ok, setOk] = useState(false), link = location.origin;
  const passos = maca
    ? ['Copia o link aqui embaixo.', 'Na tela inicial, segura o ícone antigo e toca em Remover App.', 'Abre o link no Safari, toca em Compartilhar e em Adicionar à Tela de Início.']
    : ['Copia o link aqui embaixo.', 'Na tela inicial, segura o ícone antigo e toca em Desinstalar.', 'Abre o link no Chrome e toca em Instalar.'];
  return html`<div><h2 class="g">Trocar o ícone</h2><div class="exp">Seus valores não se perdem, eles ficam guardados na internet.</div></div>
    <ol class="passos">${passos.map((x) => html`<li key=${x}><span>${x}</span></li>`)}</ol>
    <button class="sim" onClick=${async () => { try { await navigator.clipboard.writeText(link); setOk(true); } catch { setOk('falha'); } }}>${ok === true ? 'Link copiado' : 'Copiar link'}</button>
    ${ok === 'falha' && html`<div class="nota">Não consegui copiar. O link é ${link}</div>`}
    <button class="nao larg" onClick=${fechar}>Agora não</button>`;
}

const raiz = document.getElementById('app');
raiz.textContent = '';
render(html`<${App} />`, raiz);
