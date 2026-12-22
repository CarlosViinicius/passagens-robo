import { chromium } from 'playwright'; import assert from 'node:assert/strict';
const U = 'http://localhost:8788/', D = '/tmp/f/'; const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const erros = []; const nova = async (o) => { const c = await b.newContext(o), p = await c.newPage(); p.on('pageerror', (e) => erros.push(String(e))); p.on('console', (m) => m.type() === 'error' && erros.push(m.text())); await p.goto(U); await p.waitForSelector('.ver'); await p.waitForTimeout(500); return p; };
const cel = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
const p = await nova(cel), q = await nova({ viewport: { width: 1366, height: 800 } });
const foto = (n, x = p, f = false) => x.screenshot({ path: D + n + '.png', fullPage: f });
const tot = async (x, k) => (await x.locator(`.viagem.${k} .tot b`).innerText()).replace(/\s/g, ' ');
assert.equal(await tot(q, 'a'), 'R$7.900'.replace('$', '$')); assert.equal(await tot(q, 'b'), 'R$4.900');
await foto('1comparar'); await foto('1comparar-inteiro', p, true); await foto('pc', q);
await p.click('.nav button:nth-child(2)'); await p.waitForTimeout(400); await foto('2santiago');
await p.locator('.gasto', { hasText: 'Passagem' }).click(); await p.waitForTimeout(500); await foto('3editar');
const tec = async (t) => { for (const d of t) await p.locator('.teclas button', { hasText: new RegExp(`^${d}$`) }).click(); };
await tec('1900'); await p.click('.nao'); await p.waitForTimeout(500); assert.equal(await tot(p, 'a'), 'R$7.900');            // cancelar nao muda
await p.locator('.gasto', { hasText: 'Passagem' }).click(); await tec('1900'); await p.click('.sim'); await p.waitForTimeout(600); assert.equal(await tot(p, 'a'), 'R$7.600');
await q.waitForFunction(() => document.querySelector('.viagem.a .tot b').innerText.includes('7.600'), null, { timeout: 8000 }); // chegou no outro aparelho
// os dois mexem no mesmo gasto: um no valor, outro na divisao
await p.locator('.gasto', { hasText: 'Passeios' }).click(); await tec('1000');
await q.locator('.viagem.a .gasto', { hasText: 'Passeios' }).click(); await q.getByText('Dividir por 2').click(); await q.locator('.painel .sim').click(); await p.click('.sim'); await p.waitForTimeout(5000);
for (const x of [p, q]) assert.match(await x.locator('.viagem.a .gasto', { hasText: 'Passeios' }).innerText(), /1\.000 ÷ 2 pessoas[\s\S]*500/);
// adicionar sugestao e criar
await p.click('.mais'); await p.waitForTimeout(400); await foto('4adicionar'); await p.locator('.sugs button', { hasText: 'Esqui' }).click(); await p.waitForTimeout(400); await p.click('.sim'); await p.waitForTimeout(500);
await p.click('.mais'); await p.getByText('Criar outro gasto').click(); await p.fill('.ed-nome', 'Restaurante chique'); await tec('300'); await p.click('.sim'); await p.waitForTimeout(500);
assert.equal(await p.locator('.gasto').count(), 10); assert.equal(await tot(p, 'a'), 'R$7.850');
// excluir arrastando + desfazer
const l = p.locator('.sw', { hasText: 'Restaurante' }); await l.scrollIntoViewIfNeeded(); await l.evaluate((e) => (e.scrollLeft = 94)); await p.waitForTimeout(500); await foto('5excluir'); await l.locator('.ex').click(); await p.waitForTimeout(600); assert.equal(await p.locator('.gasto').count(), 9); await foto('6desfazer');
await p.getByText('Desfazer').click(); await p.waitForTimeout(800); assert.equal(await p.locator('.gasto').count(), 10);
// hotel 2000 por 4 pessoas = 500
await p.click('.nav button:nth-child(4)'); await p.waitForTimeout(400); await foto('7ajustes', p, true);
await p.locator('.passo').first().getByLabel('Aumentar').click(); await p.locator('.passo').first().getByLabel('Aumentar').click();
await p.click('.nav button:nth-child(2)'); await p.locator('.gasto', { hasText: 'Hospedagem' }).click(); await p.getByText('Valor total').click(); await tec('2000'); assert.match(await p.locator('.ed-val').innerText(), /500/); await p.click('.sim'); await p.waitForTimeout(500);
// data
await p.locator('.cab-viagem .data').click(); await p.waitForTimeout(400); await p.locator('.meses button', { hasText: 'Ago' }).click(); for (let i = 0; i < 28; i++) await p.locator('.painel .passo').getByLabel('Aumentar').click(); assert.match(await p.locator('.caixa').innerText(), /28 de julho de 2027[\s\S]*4 de agosto/); await foto('8data'); await p.fill('#dest', 'Florianópolis'); await p.click('.sim'); await p.waitForTimeout(500);
// botao voltar fecha painel
await p.click('.mais'); await p.goBack(); await p.waitForTimeout(400); assert.equal(await p.locator('.painel').count(), 0);
await p.click('.nav button:nth-child(1)'); await p.waitForTimeout(400); await foto('9comparar'); 
// tela pequena
await p.setViewportSize({ width: 320, height: 640 }); await p.waitForTimeout(300); await foto('10pequena'); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 320));
await p.click('.nav button:nth-child(2)'); await p.locator('.gasto').first().click(); await p.waitForTimeout(500); await foto('11pequena'); await p.click('.nao'); await p.setViewportSize(cel.viewport);
// sem internet: edita, recarrega, volta
await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(500);
await p.context().setOffline(true); await p.locator('.gasto', { hasText: 'Comida' }).click(); await tec('250'); await p.click('.sim'); await p.waitForTimeout(1200); await foto('12offline'); await p.reload(); await p.waitForSelector('.ver'); await p.click('.nav button:nth-child(2)'); assert.match(await p.locator('.gasto', { hasText: 'Comida' }).innerText(), /1\.750/);
await p.context().setOffline(false); await q.waitForFunction(() => /1\.750/.test(document.querySelector('.viagem.a').innerText), null, { timeout: 10000 });
await q.waitForTimeout(500); await foto('pc2', q); await q.locator('.pilula').click(); await q.waitForTimeout(500); await foto('pc-ajustes', q); await q.keyboard.press('Escape');
await q.locator('.viagem.b .gasto').first().click(); await q.waitForTimeout(400); await q.keyboard.type('1234'); await foto('pc-editar', q); await q.keyboard.press('Enter'); await q.waitForTimeout(500); assert.match(await q.locator('.viagem.b .gasto').first().innerText(), /1\.234/);
console.log('tudo ok', erros); await b.close();
