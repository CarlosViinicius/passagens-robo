# Pra Onde?

Compara o custo por pessoa de duas viagens. Todo mundo que abre edita a mesma lista.

- `public/`: telas. `conta.js` tem toda a conta, `app.js` as telas, `sw.js` a instalação e o uso sem internet.
- `src/worker.js`: API e banco (D1, tabelas `viagem_*`).
- Cada envio para a `main` publica sozinho pelo Cloudflare (pasta raiz `app`).

Endereço: https://passagens-chile.baudelaire-aviso.workers.dev
