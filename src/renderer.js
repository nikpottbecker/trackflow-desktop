'use strict';
const $ = (id) => document.getElementById(id);
const fmt = (n) => (n / 1048576).toFixed(1) + ' MB';
function log(text, cls = '') { const li = document.createElement('li'); li.textContent = new Date().toLocaleTimeString() + '  ' + text; if (cls) li.className = cls; $('log').prepend(li); }
function render(s) {
  $('qr').src = s.qr; $('fp').textContent = s.fingerprint; $('addr').textContent = (s.addresses[0] || '—') + ':' + s.port;
  $('root').textContent = s.settings.root; $('tdir').textContent = s.settings.tetherDir; $('ev').value = s.settings.tetherEvent;
}
window.tf.onEvent((e) => {
  if (e.type === 'snapshot') return render(e);
  if (e.type === 'completed') log(`Empfangen: ${e.path} (${fmt(e.size)})`, 'ok');
  else if (e.type === 'uploadStarted') log(`Upload startet: ${e.name}`);
  else if (e.type === 'tetherPhoto') log(`Tether: ${e.name} (${fmt(e.size)})`, 'ok');
  else if (e.type === 'failed' || e.type === 'rejected') log(e.message, 'err');
  else if (e.type === 'started') log(`Receiver läuft auf Port ${e.port}`);
});
$('chooseRoot').onclick = async () => { const s = await window.tf.choose('root'); if (s) render(s); };
$('chooseTether').onclick = async () => { const s = await window.tf.choose('tetherDir'); if (s) render(s); };
$('openRoot').onclick = () => window.tf.open('root');
$('openTether').onclick = () => window.tf.open('tether');
$('ev').onchange = async (e) => render(await window.tf.setEvent(e.target.value));
$('reset').onclick = async () => { if (confirm('Neu koppeln? Das iPhone muss danach neu gekoppelt werden.')) render(await window.tf.resetPairing()); };
window.tf.snapshot().then(render);
