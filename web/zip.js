// Smallest useful ZIP writer: files are stored, not compressed. Every unzip tool and learning platform reads it.
const table = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export const crc32 = (b) => { let c = ~0; for (const x of b) c = table[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
export function zip(files) {
  const enc = new TextEncoder(), parts = [], index = [];
  let at = 0;
  for (const [name, content] of Object.entries(files)) {
    const n = enc.encode(name), data = typeof content === "string" ? enc.encode(content) : content, crc = crc32(data);
    const fields = (v) => { v.setUint16(0, 20, true); v.setUint16(2, 0x0800, true); v.setUint32(6, 0x00210000 | 0, true); v.setUint32(10, crc, true); v.setUint32(14, data.length, true); v.setUint32(18, data.length, true); v.setUint16(22, n.length, true); };
    const head = new Uint8Array(30 + n.length), h = new DataView(head.buffer);
    h.setUint32(0, 0x04034b50, true); fields(new DataView(head.buffer, 4)); head.set(n, 30);
    const dir = new Uint8Array(46 + n.length), d = new DataView(dir.buffer);
    d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); fields(new DataView(dir.buffer, 6)); d.setUint32(42, at, true); dir.set(n, 46);
    parts.push(head, data); index.push(dir); at += head.length + data.length;
  }
  const size = index.reduce((s, x) => s + x.length, 0), end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, index.length, true); end.setUint16(10, index.length, true); end.setUint32(12, size, true); end.setUint32(16, at, true);
  const out = new Uint8Array(at + size + 22);
  let o = 0;
  for (const p of [...parts, ...index, new Uint8Array(end.buffer)]) { out.set(p, o); o += p.length; }
  return out;
}
