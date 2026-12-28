/* Renders the Live code deck songs (songs.js) with the deck's own engine, faster than real time.
   node tools/deck-songs/render.js DECK_DIR OUT_DIR [ids]     then     python3 tools/deck-songs/master.py OUT_DIR [ids]
   DECK_DIR holds the deck's engine.js and kit/ (from the owner's Live code deck; Strudel, AGPL-3.0, so it is not copied into this repo).
   Needs Playwright (NODE_PATH) and Chrome. Writes OUT_DIR/<id>.f32 (stereo, 44.1 kHz, 32-bit float). */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http');
const [DECK, OUT, ids] = process.argv.slice(2), only = (ids || '').split(',').filter(Boolean), { SONGS } = require('./songs.js');
// Two fixes for offline rendering, made to the copy served here: sends must use the render's own audio context, and the sidechain
// must be written straight onto the timeline (live it waits for a callback, which an offline render runs late).
let engine = fs.readFileSync(path.join(DECK, 'engine.js'), 'utf8'), ducks = 0;
if (engine.split('function OZ(t,e,n){let r=kZ(n);').length !== 2) throw new Error('engine.js has changed: check the send fix');
engine = engine.replace('function OZ(t,e,n){let r=kZ(n);', 'function OZ(t,e,n){let r=kZ(n,t.context);')
  .replace(/duck\(e,n=0,r=\.1,s=1\)\{let a=n,o=Math\.max\(r,\.002\),i=this\.output\.gain;\w+\(this\.audioContext,\(\)=>\{.*?\},0,e-\.01\)\}/g, () => (ducks++, 'duck(e,n=0,r=.1,s=1){let o=Math.max(r,.002),i=this.output.gain,m=Math.max(.01,1-Math.sqrt(s));i.setValueAtTime(1,e);i.linearRampToValueAtTime(m,e+.004+n);i.exponentialRampToValueAtTime(1,e+.004+n+o)}'));
if (ducks !== 2) throw new Error('engine.js has changed: check the sidechain fix');
const TYPE = { '.js': 'text/javascript', '.wav': 'audio/wav' };
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(fs.readFileSync(path.join(__dirname, 'render.html'))); }
  if (u === '/engine.js') { r.writeHead(200, { 'content-type': TYPE['.js'] }); return r.end(engine); }
  fs.readFile(path.join(DECK, path.normalize(u)), (e, d) => { 
    if (!e && path.extname(u) === '.wav' && d.readUInt16LE(20) === 17) d = require('child_process').execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(DECK, path.normalize(u)), '-c:a', 'pcm_s16le', '-f', 'wav', '-bitexact', '-'], { maxBuffer: 1 << 28 }); // the song stems are ADPCM, which Chrome cannot decode
    r.writeHead(e ? 404 : 200, { 'content-type': TYPE[path.extname(u)] || 'application/octet-stream' }); r.end(d); });
}).listen(8720, '127.0.0.1');
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  for (const S of SONGS) {
    if (only.length && !only.includes(S.id)) continue;
    const p = await (await b.newContext({ acceptDownloads: true })).newPage(); let got = null;
    p.on('pageerror', e => console.log('PAGEERROR', e.message)); p.on('download', d => { if (d.suggestedFilename() === 'mix.f32') got = d; });
    await p.goto('http://127.0.0.1:8720/'); await p.waitForFunction('window.READY', null, { timeout: 60000 });
    const m = await p.evaluate(([c, n]) => window.render(c, n), [S.code, (S.cycles || S.bars) + 1]);
    while (!got) await new Promise(r => setTimeout(r, 200));
    await got.saveAs(path.resolve(OUT, S.id + '.f32')); console.log(S.id, S.bars + ' bars', JSON.stringify(m), JSON.stringify([...new Set(await p.evaluate('window.logs'))]));
    await p.close();
  }
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
