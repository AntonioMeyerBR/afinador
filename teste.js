// Teste da detecção com cordas sintéticas (fundamental fraca + harmônicos + ruído). Rodar: node teste.js
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const nucleo = src.split('/* NUCLEO')[1].split('*/').slice(1).join('*/').split('/* FIM NUCLEO')[0];
const { midiDe, freqDe, midiReal, medir } = new Function(nucleo + ';return{midiDe,freqDe,midiReal,medir}')();
const amps = { normal: [1, .6, .4, .25, .15], celularSemGrave: [.03, 1, .7, .4, .3], pura: [1] };
let falhas = 0, pior = 0, n = 0;
for (const taxa of [44100, 48000])
  for (const [tipo, a] of Object.entries(amps))
    for (let m = midiDe('B0'); m <= midiDe('C8'); m++)
      for (const desvio of [-40, -12, 0, 7, 33]) {
        if (tipo === 'celularSemGrave' && m > 84) continue; // microfone só perde grave, não agudo
        const f = freqDe(m + desvio / 100, 440), buf = new Float32Array(12288);
        for (let i = 0; i < 12288; i++) {
          let s = 0;
          a.forEach((k, h) => s += f * (h + 1) > taxa * .45 ? 0 : k * Math.sin(2 * Math.PI * f * (h + 1) * i / taxa + h * 1.3));
          buf[i] = .1 * s * Math.exp(-i / taxa * 2) + (Math.random() - .5) * .006;
        }
        const d = medir(buf, taxa), erro = d ? Math.abs(midiReal(d, 440) - m - desvio / 100) * 100 : Infinity;
        n++; if (erro <= 100) pior = Math.max(pior, erro);
        if (erro > 0.5) { falhas++; if (falhas <= 15) console.log('FALHA', taxa, tipo, 'midi', m, desvio, f.toFixed(1), '->', d); }
      }
const ruido = Float32Array.from({ length: 12288 }, () => (Math.random() - .5) * .1);
if (medir(ruido, 48000) !== null) { falhas++; console.log('FALHA: ruído virou nota'); }
if (medir(new Float32Array(12288), 48000) !== null) { falhas++; console.log('FALHA: silêncio virou nota'); }
const t = performance.now(); for (let i = 0; i < 20; i++) medir(ruido, 48000);
console.log(`${n} casos, ${falhas} falhas, pior erro ${pior.toFixed(2)} cents, ${((performance.now() - t) / 20).toFixed(1)} ms por leitura`);
process.exit(falhas ? 1 : 0);
