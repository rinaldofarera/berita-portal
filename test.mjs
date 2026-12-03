import assert from 'node:assert/strict';
import { execSync, spawn } from 'node:child_process';

const PORT = 4399;
const BASE = `http://127.0.0.1:${PORT}`;
const child = spawn('npx.cmd', ['astro', 'dev', '--port', String(PORT), '--host', '127.0.0.1'], {
  shell: true,
  stdio: 'pipe'
});

async function waitForServer() {
  for (let i = 0; i < 80; i++) {
    try {
      const res = await fetch(`${BASE}/api/articles`);
      if (res.ok) return;
      if (res.status >= 500) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
    } catch (err) {
      if (String(err.message).startsWith('HTTP ')) throw err;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('Astro dev server tidak merespons');
}

try {
  await waitForServer();

  const home = await fetch(`${BASE}/`);
  assert.equal(home.status, 200);
  const html = await home.text();
  assert.match(html, /Kabar Harian/);

  const listRes = await fetch(`${BASE}/api/articles`);
  assert.equal(listRes.status, 200);
  const { articles } = await listRes.json();
  assert.ok(Array.isArray(articles) && articles.length >= 2);

  const detailRes = await fetch(`${BASE}/berita/${articles[0].id}`);
  assert.equal(detailRes.status, 200);

  const postRes = await fetch(`${BASE}/api/articles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Uji Coba' })
  });
  assert.ok([401, 503].includes(postRes.status));

  const adminRes = await fetch(`${BASE}/admin/users`, { redirect: 'manual' });
  assert.equal(adminRes.status, 302);

  const logoutRes = await fetch(`${BASE}/api/auth/logout`, {
    method: 'POST',
    headers: { Cookie: 'sb-test-auth-token=dummy' }
  });
  assert.equal(logoutRes.status, 200);
  const setCookie = logoutRes.headers.get('set-cookie') || '';
  assert.match(setCookie, /sb-test-auth-token=(deleted)?;.*1970/);

  console.log('SEMUA UJI LOKAL LOLOS (6/6)');
} finally {
  if (process.platform === 'win32' && child.pid) {
    try { execSync(`taskkill /pid ${child.pid} /T /F`, { stdio: 'ignore' }); } catch {}
  } else {
    child.kill('SIGTERM');
  }
}
