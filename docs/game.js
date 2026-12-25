const style = document.createElement('style');
style.textContent = 'canvas#c{filter:brightness(1.45) saturate(1.06) contrast(1.03)}';
document.head.appendChild(style);
const FALLBACK = 'https://raw.githubusercontent.com/amirrmz20204-cell/jacket-or-run/1293ee42593144231e462333860f06b272bce603/docs/payload.b64';
async function getB64() {
  try {
    const r = await fetch('./payload.b64', { cache: 'no-store' });
    const t = (await r.text()).replace(/\s+/g, '');
    if (t.length > 1000) return t;
  } catch (e) {}
  const r2 = await fetch(FALLBACK, { cache: 'force-cache' });
  return (await r2.text()).replace(/\s+/g, '');
}
try {
  const b = await getB64();
  const bin = Uint8Array.from(atob(b), c => c.charCodeAt(0));
  const src = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  await import(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
} catch (e) {
  const p = document.getElementById('lpct');
  if (p) p.textContent = 'خطا در بارگذاری بازی';
  console.error(e);
}
