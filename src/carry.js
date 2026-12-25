// A whole island packed into the end of a link, so it can move to another phone or address without any server.
const to64 = b => { let t = ''; for (const n of b) t += String.fromCharCode(n); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const from64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const LIMIT = 2e6; // far more than any island needs
async function through(bytes, stream) { const out = [], r = new Blob([bytes]).stream().pipeThrough(stream).getReader(); let n = 0; for (;;) { const { done, value } = await r.read(); if (done) break; if ((n += value.length) > LIMIT) { r.cancel(); throw new Error('too big'); } out.push(value); } return new Uint8Array(await new Blob(out).arrayBuffer()); }
export async function pack(save) { const b = new TextEncoder().encode(JSON.stringify(save)); return globalThis.CompressionStream ? 'z' + to64(await through(b, new CompressionStream('deflate'))) : 'p' + to64(b); }
export async function unpack(text) { try { const b = from64(text.slice(1)); return JSON.parse(new TextDecoder().decode(text[0] === 'z' ? await through(b, new DecompressionStream('deflate')) : b)); } catch { return null; } }
