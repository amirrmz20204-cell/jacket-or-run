window.__stage = 'boot';
const style = document.createElement('style');
style.textContent = 'canvas#c{filter:brightness(1.45) saturate(1.06) contrast(1.03)}';
document.head.appendChild(style);
const FALLBACK = 'https://raw.githubusercontent.com/amirrmz20204-cell/jacket-or-run/1293ee42593144231e462333860f06b272bce603/docs/payload.b64';
window.__stage = 'module-start';
function withTimeout(p, ms, tag) {
  return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout:' + tag)), ms)).catch(e => { throw e; })]);
}
try {
  window.__stage = 'local-fetch';
  let b = '';
  try {
    const r = await withTimeout(fetch('./payload.b64', { cache: 'no-store' }), 5000, 'local');
    b = (await r.text()).replace(/\s+/g, '');
  } catch (e) { b = ''; }
  window.__stage = 'local-len-' + b.length;
  if (b.length < 1000) {
    window.__stage = 'fallback-fetch';
    const r2 = await withTimeout(fetch(FALLBACK, { cache: 'force-cache' }), 8000, 'fallback');
    b = (await r2.text()).replace(/\s+/g, '');
    window.__stage = 'fallback-len-' + b.length;
  }
  window.__stage = 'decode';
  const bin = Uint8Array.from(atob(b), c => c.charCodeAt(0));
  const src = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  window.__stage = 'import';
  await import(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
  window.__stage = 'done';
} catch (e) {
  window.__stage = 'error:' + (e && e.message);
  const p = document.getElementById('lpct');
  if (p) p.textContent = 'خطا در بارگذاری بازی';
  console.error(e);
}
