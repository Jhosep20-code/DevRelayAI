import { expect, test } from '@playwright/test';
import {mkdir} from 'node:fs/promises';

async function linesAligned(diff) {
  const xs = await diff.locator('.line').evaluateAll(lines=>lines.map(l=>Math.round(l.getBoundingClientRect().left)));
  expect(xs.length).toBeGreaterThan(1);
  expect(new Set(xs).size).toBe(1);
}
async function capture(page,name) {
  if (process.env.CAPTURE_UI !== '1') return;
  await mkdir('docs/capturas',{recursive:true});
  await page.screenshot({path:'docs/capturas/'+name+'.png',fullPage:true,animations:'disabled'});
}

test('genera el relevo de guide mediante la integración real de Workers AI', async ({ page }) => {
  test.skip(process.env.RUN_LIVE_AI !== '1', 'Prueba opcional con la cuota de Workers Free.');
  await page.goto('/');
  await page.getByRole('link',{name:'Preparar relevo'}).click();
  await page.getByRole('combobox',{name:'Rama',exact:true}).selectOption('guide');
  await page.getByLabel('Perfil ficticio').selectOption('Eva');
  await page.getByRole('button',{name:'Generar relevo con IA'}).click();
  await expect(page.getByLabel('Diff de README.md')).toBeVisible({timeout:65000});
  const data = await (await page.request.get('/api/demo')).json();
  const record = data.handoffs.find(r=>r.branch==='guide');
  console.log(JSON.stringify({branch:record.branch,fromCache:record.fromCache,latencyMs:record.latencyMs,hechos:record.handoff.hechos}));
});

test('revisar un relevo multiarchivo, reenviarlo y aceptar en una sesión aislada', async ({ page, browser, baseURL }) => {
  await page.setViewportSize({width:1440,height:900});
  const document = await page.goto('/');
  expect(document.headers()['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(document.headers()['x-content-type-options']).toBe('nosniff');
  await expect(page.getByRole('heading',{name:'Vista general'})).toBeVisible();
  await expect(page.getByText('limits.js',{exact:true})).toBeVisible();
  await expect(page.getByRole('note')).toContainText('Eres responsable de batch');
  await capture(page,'escritorio');
  await page.getByRole('link',{name:'Abrir Collision Radar'}).click();
  await expect(page.getByLabel('Diff de limits.js')).toHaveCount(2);
  await expect(page.getByText(/Ambas ramas modifican la línea 1 de main/)).toBeVisible();
  await linesAligned(page.getByLabel('Diff de limits.js').first());
  await capture(page,'radar');
  await page.getByRole('link',{name:'batch',exact:true}).click();
  await expect(page).toHaveURL(/#\/ramas\/batch\/limits\.js$/);
  await expect(page.getByRole('heading',{name:'Ramas',level:1})).toBeVisible();
  await expect(page.getByLabel('Diff de limits.js')).toContainText('-export const limit = 3;');
  await expect(page.getByLabel('Diff de limits.js')).toContainText('+export const limit = 5;');
  await linesAligned(page.getByLabel('Diff de limits.js'));
  await page.getByRole('link',{name:/1a39c34 Amplía el lote a cinco/}).click();
  await expect(page.getByRole('heading',{name:'Amplía el lote a cinco'})).toBeVisible();
  await expect(page.getByText('Ana (demo)')).toBeVisible();
  await expect(page.getByLabel('Diff de limits.js')).toContainText('+export const limit = 5;');
  await linesAligned(page.getByLabel('Diff de limits.js'));
  await expect(page.getByRole('link',{name:/Siguiente · d010b43/})).toBeVisible();
  await capture(page,'commit');
  await page.getByRole('link',{name:/Volver a/}).click();
  await page.getByRole('link',{name:'Preparar relevo'}).click();
  await page.getByLabel('Nota humana').fill('Verifica el nuevo tamaño.');
  await page.getByRole('button',{name:'Generar relevo con IA'}).click();
  await expect(page.getByText(/IA · Caché/)).toBeVisible();
  await expect(page.getByRole('link',{name:/Ver también en GitHub/})).toHaveAttribute('href',/#diff-[a-f0-9]{64}$/);
  await expect(page.getByText(/Generación original:/)).toContainText('llama');
  await page.getByRole('button',{name:'E002',exact:true}).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading',{name:'Evidencias del relevo'})).toBeFocused();
  await expect(page.getByLabel('Diff de limits.js')).toBeVisible();
  await linesAligned(page.getByLabel('Diff de limits.js'));
  await capture(page,'relevo');
  await page.getByRole('button',{name:'Continuar como Luis'}).click();
  await expect(page.getByLabel('Perfil ficticio')).toHaveValue('Luis');
  await page.getByLabel('Motivo de corrección').fill('Precisa el archivo.');
  await page.getByRole('button',{name:'Solicitar corrección'}).click();
  await expect(page.getByRole('heading',{name:/Ana → Luis · Corrección solicitada/})).toBeVisible();
  await page.getByLabel('Perfil ficticio').selectOption('Ana');
  await page.getByLabel('Nota humana').fill('El valor figura en batch.json.');
  await page.getByRole('button',{name:'Reenviar relevo'}).click();
  await expect(page.getByRole('heading',{name:/Ana → Luis · Pendiente/})).toBeVisible();
  await page.getByLabel('Perfil ficticio').selectOption('Luis');
  await page.getByRole('button',{name:'Aceptar responsabilidad'}).click();
  await expect(page.getByRole('heading',{name:/Ana → Luis · Aceptado/})).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Responsable Luis/)).toBeVisible();
  await page.getByRole('link',{name:'Historial',exact:true}).click();
  await page.locator('summary').filter({hasText:'Aceptado'}).click();
  await expect(page.getByText(/Responsabilidad transferida a Luis en esta sesión/)).toBeVisible();
  const other = await browser.newContext({baseURL, viewport:{width:390,height:844}});
  try {
    const mobile = await other.newPage();
    await mobile.goto('/');
    await expect(mobile.getByRole('link',{name:/batch.*Ana/})).toBeVisible();
    await capture(mobile,'movil');
    await mobile.goto('/#/commit/batch/1a39c34942d57fe385daed036e8a261db2c96ebf');
    await expect(mobile.getByLabel('Diff de limits.js')).toContainText('+export const limit = 5;');
    await capture(mobile,'movil-commit');
    await mobile.getByRole('button',{name:'Navegación'}).click();
    await mobile.getByRole('link',{name:'Historial',exact:true}).click();
    await expect(mobile.getByText(/Todavía no hay relevos/)).toBeVisible();
    expect(await mobile.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
  } finally { await other.close(); }
});

test('un error inicial sin JSON permite recuperar la demo y distingue carga de error',async({page})=>{
  await page.route('**/api/demo',route=>route.fulfill({status:503,contentType:'text/html',body:'Unavailable'}),{times:1});
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('datos de la demo');
  await expect(page.getByText('Consultando el repositorio…')).toHaveCount(0);
  await page.getByRole('button',{name:'Actualizar'}).click();
  await expect(page.getByRole('link',{name:'Preparar relevo'})).toBeVisible();
});
