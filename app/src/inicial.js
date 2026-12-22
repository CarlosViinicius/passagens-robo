// Gastos de partida, sem preço. Só entram na primeira vez; depois vale o que o grupo editar.
const L = {
  a: [['Passagem', 0, 0, 'p', 0], ['Hospedagem', 0, 1, 'h', 1], ['Comida', 0, 1, 'c', 0], ['Passeios', 0, 0, 't', 0], ['Transporte lá', 0, 0, 'b', 0], ['Roupa de frio', 0, 0, 'r', 0], ['Seguro e chip', 0, 0, 's', 0], ['Taxas e câmbio', 0, 0, 'x', 0]],
  b: [['Passagem', 0, 0, 'p', 0], ['Hospedagem', 0, 1, 'h', 1], ['Comida', 0, 1, 'c', 0], ['Passeios', 0, 0, 't', 0], ['Transporte lá', 0, 0, 'b', 0], ['Itens de praia', 0, 0, 'r', 0], ['Taxas e bagagem', 0, 0, 'x', 0]],
  sa: [['Mala despachada', 0, 0, 'm', 0], ['Esqui na neve', 0, 0, 'k', 0], ['Ir ao aeroporto', 0, 0, 'b', 1], ['Presentes', 0, 0, 'g', 0], ['Imprevistos', 0, 0, 'i', 0], ['Gorjetas', 0, 0, 'n', 0]],
  sb: [['Mala despachada', 0, 0, 'm', 0], ['Barraca de praia', 0, 0, 'u', 0], ['Ir ao aeroporto', 0, 0, 'b', 1], ['Presentes', 0, 0, 'g', 0], ['Imprevistos', 0, 0, 'i', 0], ['Alugar carro', 0, 0, 'b', 1]],
};
export const INICIAL = Object.entries(L).flatMap(([k, rs]) => rs.map(([n, v, dia, ic, divi], i) => ({ id: `${k}${i + 1}`, k, n, v, dia, ic, divi, pos: i + 1, sug: k.length > 1 ? 1 : 0 })));
export const CONFIG_INICIAL = { na: 'Santiago', nb: 'Maceió', ma: [6, 7], mb: [2], da: 0, db: 1, n: 2, d: 7, lim: 1500 };
