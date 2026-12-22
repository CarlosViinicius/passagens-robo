// Valores de partida. Só entram na primeira vez; depois vale o que o grupo editar.
const L = {
  a: [['Passagem', 2200, 0, 'p', 0], ['Hospedagem', 600, 1, 'h', 1], ['Comida', 200, 1, 'c', 0], ['Passeios', 1200, 0, 't', 0], ['Transporte lá', 250, 0, 'b', 0], ['Roupa de frio', 400, 0, 'r', 0], ['Seguro e chip', 180, 0, 's', 0], ['Taxas e câmbio', 170, 0, 'x', 0]],
  b: [['Passagem', 1400, 0, 'p', 0], ['Hospedagem', 400, 1, 'h', 1], ['Comida', 150, 1, 'c', 0], ['Passeios', 500, 0, 't', 0], ['Transporte lá', 300, 0, 'b', 0], ['Itens de praia', 100, 0, 'r', 0], ['Taxas e bagagem', 150, 0, 'x', 0]],
  sa: [['Mala despachada', 300, 0, 'm', 0], ['Esqui na neve', 650, 0, 'k', 0], ['Ir ao aeroporto', 240, 0, 'b', 1], ['Presentes', 300, 0, 'g', 0], ['Imprevistos', 500, 0, 'i', 0], ['Gorjetas', 150, 0, 'n', 0]],
  sb: [['Mala despachada', 220, 0, 'm', 0], ['Barraca de praia', 350, 0, 'u', 0], ['Ir ao aeroporto', 240, 0, 'b', 1], ['Presentes', 200, 0, 'g', 0], ['Imprevistos', 300, 0, 'i', 0], ['Alugar carro', 600, 0, 'b', 1]],
};
export const INICIAL = Object.entries(L).flatMap(([k, rs]) => rs.map(([n, v, dia, ic, divi], i) => ({ id: `${k}${i + 1}`, k, n, v, dia, ic, divi, pos: i + 1, sug: k.length > 1 ? 1 : 0 })));
export const CONFIG_INICIAL = { na: 'Santiago', nb: 'Maceió', ma: [6, 7], mb: [2], da: 0, db: 1, n: 2, d: 7, lim: 1500 };
