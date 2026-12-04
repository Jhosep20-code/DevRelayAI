import { expect, test } from '@playwright/test';

test('genera el relevo de guide mediante la integración real de Workers AI', async ({ page }) => {
  test.skip(process.env.RUN_LIVE_AI !== '1', 'Prueba opcional con la cuota de Workers Free.');
  await page.goto('/');
  await page.getByRole('button',{name:/guide Eva/}).click();
  await page.getByLabel('Perfil ficticio').selectOption('Eva');
  await page.getByRole('button',{name:'Generar relevo con IA'}).click();
  await expect(page.getByRole('link',{name:/E001 · README.md/})).toBeVisible({timeout:65000});
  const data = await (await page.request.get('/api/demo')).json();
  const record = data.handoffs.find(r=>r.branch==='guide');
  console.log(JSON.stringify({branch:record.branch,fromCache:record.fromCache,latencyMs:record.latencyMs,hechos:record.handoff.hechos}));
});

test('revisar un relevo multiarchivo, reenviarlo y aceptar en una sesión aislada', async ({ page, browser, baseURL }) => {
  const document = await page.goto('/');
  expect(document.headers()['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(document.headers()['x-content-type-options']).toBe('nosniff');
  await expect(page.getByRole('heading',{name:'Relevos de rama'})).toBeVisible();
  await expect(page.getByRole('complementary').getByText('limits.js',{exact:true})).toBeVisible();
  await page.getByLabel('Nota humana').fill('Verifica el nuevo tamaño.');
  await page.getByRole('button',{name:'Generar relevo con IA'}).click();
  await expect(page.getByText(/IA · Caché/)).toBeVisible();
  await expect(page.getByRole('link',{name:/E001 · batch.json/})).toHaveAttribute('href',/#diff-[a-f0-9]{64}$/);
  await expect(page.getByText(/Generación original:/)).toContainText('llama');
  await expect(page.getByRole('link',{name:/E002 · limits.js/})).toBeVisible();
  await page.getByLabel('Perfil ficticio').selectOption('Luis');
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
  const other = await browser.newContext({baseURL, viewport:{width:390,height:844}});
  try {
    const mobile = await other.newPage();
    await mobile.goto('/');
    await expect(mobile.getByText(/Responsable Ana/)).toBeVisible();
    await expect(mobile.getByRole('heading',{name:'Historial de la rama'})).toHaveCount(0);
    expect(await mobile.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
  } finally { await other.close(); }
});

test('un error inicial sin JSON permite recuperar la demo y distingue carga de error',async({page})=>{
  await page.route('**/api/demo',route=>route.fulfill({status:503,contentType:'text/html',body:'Unavailable'}),{times:1});
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('datos de la demo');
  await expect(page.getByText('Consultando el repositorio…')).toHaveCount(0);
  await page.getByRole('button',{name:'Actualizar'}).click();
  await expect(page.getByRole('heading',{name:'Relevos de rama'})).toBeVisible();
});
