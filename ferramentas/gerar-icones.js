// Gera os ícones do app (PNG) sem dependências: alvo em azul royal sobre verde oliva.
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = b => { let c = ~0; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (~c) >>> 0; };
function chunk(tipo, dados) { const l = Buffer.alloc(4); l.writeUInt32BE(dados.length); const td = Buffer.concat([Buffer.from(tipo), dados]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); }
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function icone(S, arq) {
  const OLIVA = hex('#3E4A1E'), OLIVA2 = hex('#56652A'), ROYAL = hex('#2F5BEA'), BRANCO = hex('#F4F6EC');
  const raw = Buffer.alloc((S * 4 + 1) * S);
  const aneis = [[.36, ROYAL], [.29, BRANCO], [.22, ROYAL], [.15, BRANCO], [.08, ROYAL]];
  const AA = 3;
  for (let y = 0; y < S; y++) {
    raw[y * (S * 4 + 1)] = 0;
    for (let x = 0; x < S; x++) {
      let acc = [0, 0, 0];
      for (let sy = 0; sy < AA; sy++) for (let sx = 0; sx < AA; sx++) {
        const u = (x + (sx + .5) / AA) / S, v = (y + (sy + .5) / AA) / S;
        const d = Math.hypot(u - .5, v - .5);
        let c = (u + v) / 2 < .5 ? OLIVA2 : OLIVA;                 // fundo oliva em diagonal
        for (const [r, cor] of aneis) if (d <= r) c = cor;
        // mira: cruz fina sobre o alvo
        if (d <= .40 && (Math.abs(u - .5) < .012 || Math.abs(v - .5) < .012) && d > .045) c = d <= .36 ? hex('#1C2210') : BRANCO;
        acc = acc.map((a, i) => a + c[i]);
      }
      const o = y * (S * 4 + 1) + 1 + x * 4;
      raw[o] = acc[0] / AA / AA; raw[o + 1] = acc[1] / AA / AA; raw[o + 2] = acc[2] / AA / AA; raw[o + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(S, 0); ihdr.writeUInt32BE(S, 4); ihdr[8] = 8; ihdr[9] = 6;
  fs.writeFileSync(arq, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}
const img = path.join(__dirname, '..', 'img');
for (const s of [180, 192, 512]) icone(s, path.join(img, 'icone-' + s + '.png'));
console.log('ícones gerados');
