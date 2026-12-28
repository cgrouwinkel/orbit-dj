// Opening the microphone and recording from it.
// iPhones put the app's sound engine to sleep while the "Allow microphone" pop-up is up, and only a new tap wakes it.
// So the recording here never waits on that engine: the browser's own recorder takes it, and time is kept by the page.
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const now = () => performance.now() / 1000;
export const session = (type) => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch { /* older iOS */ } };

let ac = null, opening = false, ask = 0, slowNow = false, held = null, mark = null; const live = new Set();
export const engine = (context) => { ac = context; };
export const busy = () => opening && !slowNow; // a pop-up that never comes must not leave a dead button: after a while Record can be tapped again
/** True from the tap until the microphone closes. Switching the phone to playback in that time would shut the microphone. */
export const using = () => opening || [...live].some((s) => s.getTracks().some((t) => t.readyState === 'live'));

/** Must be called straight from a tap. tell(text) shows what is going on. Gives null if a newer tap took over. */
export async function open(tell) {
  const mine = ++ask; slowNow = false; opening = true; session('play-and-record'); tell('Opening the microphone. If a pop-up asks, tap Allow.');
  const slow = setTimeout(() => { if (mine !== ask) return; slowNow = true; tell('Still waiting for the microphone. Look for a pop-up and tap Allow, or tap Record to ask again.'); }, 6000); let last;
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NotSupportedError');
    for (const audio of [{ echoCancellation: false, noiseSuppression: false, autoGainControl: false }, true]) { // some phones and headsets refuse the untouched sound, so ask again for whatever they have
      try { const s = await navigator.mediaDevices.getUserMedia({ audio }); if (mine !== ask) { s.getTracks().forEach((t) => t.stop()); return null; } live.add(s); return s; } catch (err) { if (mine !== ask) return null; last = err; if (/^(NotAllowed|Security|NotFound)Error$/.test(err?.name)) break; session('play-and-record'); await wait(250); }
    }
    session('playback'); throw last;
  } finally { clearTimeout(slow); if (mine === ask) opening = slowNow = false; }
}
export function close(stream) { stream?.getTracks().forEach((t) => t.stop()); live.delete(stream); session('playback'); if (ac) { mark = { at: now(), t: ac.currentTime }; if (ac.state !== 'running') ac.resume().catch(() => {}); } }
/** After the microphone closes, some iPhones say the engine is running while its clock stands still. */
export function stuck() { if (!mark || now() - mark.at < 0.4) return false; const still = ac.currentTime - mark.t < 0.05; mark = null; return still; }

/** Is the sound engine really running? Its clock has to move. */
export async function awake(ms = 900) {
  if (ac.state !== 'running') ac.resume().catch(() => {});
  const t = ac.currentTime, end = now() + ms / 1000;
  do { await wait(50); if (ac.state === 'running' && ac.currentTime > t + 0.02) return true; } while (now() < end);
  return false;
}
/** Returns a check that turns false once the engine's clock has stood still for a second and a half. */
export function watch() { let t = ac.currentTime, at = now(); return () => { if (ac.currentTime > t) { t = ac.currentTime; at = now(); } return now() - at < 1.5; }; }

/** For recording along to a click or a song, where the engine is needed. Gives null when one more tap is needed to wake it. */
export async function openAwake(kind, tell) {
  const again = held?.kind === kind, stream = again ? held.stream : await open(tell); if (again) held = null;
  if (!stream) return null; if (await awake()) return stream;
  if (again) { close(stream); throw new DOMException('', 'AsleepError'); }
  held = { kind, stream }; tell('The microphone is on. Tap Start.'); return null;
}
export const waiting = (kind) => held?.kind === kind;
export function drop(kind) { if (held && held.kind !== kind) { close(held.stream); held = null; } }

/** The browser's own recorder. */
export function tape(stream) {
  if (!window.MediaRecorder) return null;
  const apple = /AppleWebKit/.test(navigator.userAgent) && !/Chrome\//.test(navigator.userAgent), kinds = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4']; if (apple) kinds.reverse();
  try {
    const mimeType = kinds.find((k) => MediaRecorder.isTypeSupported?.(k)), rec = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 192000 }), parts = [], me = { t0: now() };
    const over = new Promise((r) => { rec.onstop = r; rec.onerror = r; }); rec.onstart = () => { me.t0 = now(); }; rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    me.stop = async () => { if (rec.state !== 'inactive') rec.stop(); await Promise.race([over, wait(3000)]); return parts.length ? new Blob(parts, { type: rec.mimeType || mimeType || '' }) : null; };
    rec.start(); return me;
  } catch { return null; }
}
export async function decode(blob) { // apart from the engine, so it works while that sleeps
  const data = await blob.arrayBuffer(), buf = await Promise.race([new OfflineAudioContext(1, 1, 48000).decodeAudioData(data), wait(15000).then(() => { throw new DOMException('', 'TimeoutError'); })]), raw = new Float32Array(buf.length);
  for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < raw.length; i++) raw[i] += d[i] / buf.numberOfChannels; }
  return { raw, sr: buf.sampleRate };
}

/** What to tell the person, with the browser's own word for it at the end. */
export function whyNot(err, inClaude) {
  const name = err?.name || 'Error', inApp = /Instagram|FBA[NV]|FB_IAB|TikTok|musical_ly|Snapchat/i.test(navigator.userAgent), apple = /iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const say = {
    NotAllowedError: inClaude ? 'No microphone here. If you just allowed it, tap Record again. The Claude phone app does not share the microphone, so there tap Use a recording.'
      : inApp ? 'This app does not share the microphone. Open this page in Safari or Chrome instead.'
        : apple ? 'The microphone is blocked for this page. In Safari, open the page menu in the address bar, tap Website Settings, set Microphone to Allow, then reload.' : 'The microphone is blocked for this page. Allow it in the browser\'s site settings, then reload.',
    NotFoundError: 'No microphone was found. Tap Use a recording instead.',
    NotSupportedError: 'This browser does not share the microphone. Open this page in Safari or Chrome, or tap Use a recording.',
    NotReadableError: 'Another app is using the microphone. Close it (a call, a voice memo, a video), then tap Record again.',
    AsleepError: 'Your phone is holding the sound back. Close other apps that play sound, reload this page, then try again. Or tap Use a recording.',
  };
  say.SecurityError = say.NotAllowedError; say.AbortError = say.InvalidStateError = say.NotReadableError;
  return `${say[name] || 'The recording did not start. Tap Record to try again, or tap Use a recording.'} (${name})`;
}
