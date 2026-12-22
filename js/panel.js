// Tester panel: apply with name, surname, email and a short note, then follow the application.
{
const $ = id => document.getElementById(id);
const KEY = 'au-tester', MAIL = 'ardaulaca.apps@gmail.com';
const tr = () => document.documentElement.lang === 'tr';
const L = (en, t) => tr() ? t : en;
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const online = Boolean(AU_CONFIG.supabaseUrl && AU_CONFIG.supabaseKey);

let me = null, note = '', busy = false;
try { me = JSON.parse(localStorage.getItem(KEY)); } catch {}
if (!me || !me.email || !me.first) me = null;
function keep(){ try { me ? localStorage.setItem(KEY, JSON.stringify(me)) : localStorage.removeItem(KEY); return true; } catch { return false; } }

async function rpc(name, body){
  const r = await fetch(`${AU_CONFIG.supabaseUrl.replace(/\/$/, '')}/rest/v1/rpc/${name}`, {
    method:'POST', headers:{ 'Content-Type':'application/json', apikey:AU_CONFIG.supabaseKey }, body:JSON.stringify(body), signal:AbortSignal.timeout(12000) });
  const text = await r.text(), data = text ? JSON.parse(text) : null;
  if (!r.ok) throw new Error(data?.message || r.status);
  return data;
}

const WHY = () => L('Why I want to test', 'Neden test etmek istiyorum'), EXP = () => L('Tested before', 'Daha önce test ettiklerim');
function mailText(){
  return { subject:L('IONFALL playtest application', 'IONFALL test başvurusu'),
    body:`${L('Name', 'Ad')}: ${me.first}\n${L('Surname', 'Soyad')}: ${me.last}\n${L('Email', 'E-posta')}: ${me.email}\n\n${WHY()}:\n${me.why || '-'}\n\n${EXP()}:\n${me.exp || '-'}` };
}

const STEPS = {
  prepared:[1, 'Your application is not sent yet', 'Başvurun henüz gönderilmedi', 'Send the prepared email to finish. We only see your application once it arrives.', 'Tamamlamak için hazır e-postayı gönder. Başvurunu ancak bize ulaşınca görürüz.'],
  sent:[2, 'You marked the email as sent', 'E-postayı gönderdiğini işaretledin', 'We will answer at the address below.', 'Aşağıdaki adrese yanıt vereceğiz.'],
  received:[2, 'We have your application', 'Başvurun bize ulaştı', 'Check back here for the decision.', 'Sonucu buradan takip edebilirsin.'],
  accepted:[3, 'You are in', 'Kabul edildin', 'Your invitation comes by email.', 'Davetin e-postayla gelecek.'],
  declined:[3, 'Not this time', 'Bu sefer olmadı', 'This test round is full or needs a different setup. Thank you for applying.', 'Bu test turu dolu ya da farklı bir donanım gerekiyor. Başvurduğun için teşekkürler.']
};

function draw(){
  $('apply').hidden = Boolean(me);
  $('mine').hidden = !me;
  $('a-how').textContent = online
    ? L('Your details are stored in the studio database and used only for the playtest.', 'Bilgilerin stüdyonun veritabanında saklanır ve yalnızca test için kullanılır.')
    : L('Your details are sent to the studio by email, from your own mail app, and used only for the playtest.', 'Bilgilerin kendi e-posta uygulamandan stüdyoya gönderilir ve yalnızca test için kullanılır.');
  if (!me) return;
  const s = STEPS[me.status] || STEPS.received, i = tr() ? 1 : 0;
  const names = [L('Applied', 'Başvuru'), L('Review', 'İnceleme'), L('Decision', 'Sonuç')];
  const btn = (text, cls, fn) => el('button', { type:'button', className:cls, textContent:text, disabled:busy, onclick:fn });
  const row = el('div', { className:'row' });
  if (me.status === 'prepared') {
    const m = mailText();
    row.append(el('a', { className:'btn', href:`mailto:${MAIL}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.body)}`, textContent:L('Open the email', 'E-postayı aç') }),
      btn(L('Copy application', 'Başvuruyu kopyala'), 'btn alt', copy),
      btn(L('I sent it', 'Gönderdim'), 'btn alt', () => { me.status = 'sent'; keep(); note = ''; draw(); }));
  }
  if (me.id) row.append(btn(L('Check status', 'Durumu yenile'), 'btn', refresh));
  row.append(btn(me.id ? L('Withdraw application', 'Başvuruyu geri çek') : L('Delete and start over', 'Sil ve baştan başla'), 'btn alt', withdraw));

  const detail = (k, v) => el('div', {}, el('dt', { textContent:k }), el('dd', { textContent:v }));
  $('mine').replaceChildren(
    el('ol', { className:'track' }, ...names.map((n, k) => el('li', { className:k + 1 < s[0] ? 'done' : k + 1 === s[0] ? 'now' : '', textContent:n }))),
    el('h2', { textContent:s[1 + i] }), el('p', { className:'lead', textContent:s[3 + i] }),
    el('dl', { className:'card' }, detail(L('Name', 'Ad'), me.first), detail(L('Surname', 'Soyad'), me.last), detail(L('Email', 'E-posta'), me.email),
      detail(L('Date', 'Tarih'), new Date(me.at).toLocaleDateString(tr() ? 'tr-TR' : 'en-GB', { day:'numeric', month:'long', year:'numeric' })),
      ...(me.why ? [detail(WHY(), me.why)] : []), ...(me.exp ? [detail(EXP(), me.exp)] : [])),
    row,
    ...(me.status === 'prepared' ? [el('p', { className:'small', style:'margin-top:16px', textContent:L(`No mail app? Copy the application and send it to ${MAIL}.`, `E-posta uygulaman yok mu? Başvuruyu kopyala ve ${MAIL} adresine gönder.`) })] : []),
    el('p', { className:'small', role:'status', style:'margin-top:16px', textContent:note }));
}

async function copy(){
  const m = mailText();
  try { await navigator.clipboard.writeText(`${MAIL}\n${m.subject}\n\n${m.body}`); note = L('Copied.', 'Kopyalandı.'); }
  catch { note = `${m.subject}. ${m.body.replace(/\n/g, ', ')}`; }
  draw();
}
const OFFLINE = () => L('Could not reach the server. Check your connection and try again.', 'Sunucuya ulaşılamadı. Bağlantını kontrol edip tekrar dene.');
async function refresh(){
  if (busy || !me?.id || !online) return;
  busy = true; note = L('Checking…', 'Kontrol ediliyor…'); draw();
  try {
    const s = await rpc('playtest_status', { p_id:me.id });
    if (s) { me.status = s; keep(); note = L('Up to date.', 'Güncel.'); }
    else note = L('This application is no longer on file.', 'Bu başvuru artık kayıtlı değil.');
  } catch { note = OFFLINE(); }
  busy = false; draw();
}
let sure = 0;
async function withdraw(){
  if (Date.now() - sure > 6000) { sure = Date.now(); note = L('Press the same button again to confirm.', 'Onaylamak için aynı düğmeye tekrar bas.'); draw(); return; }
  sure = 0;
  if (me.id && online) {
    busy = true; draw();
    try { await rpc('withdraw_playtest', { p_id:me.id }); } catch { busy = false; note = OFFLINE(); draw(); return; }
    busy = false;
  }
  me = null; note = ''; keep(); $('apply').reset(); draw(); $('a-first').focus();
}

const FIELDS = { 'a-first':['Enter your name.', 'Adını yaz.'], 'a-last':['Enter your surname.', 'Soyadını yaz.'],
  'a-why':['Write a sentence or two.', 'Bir iki cümle yaz.'],
  'a-mail':['Enter an email like name@example.com.', 'ad@ornek.com biçiminde bir e-posta yaz.'], 'a-ok':['Tick the box so we can contact you.', 'Sana ulaşabilmemiz için kutuyu işaretle.'] };
function count(){ for (const id of ['a-why', 'a-exp']) $(id + '-n').textContent = `${$(id).value.length} / 500`; }
$('apply').addEventListener('input', count);
$('apply').addEventListener('reset', () => setTimeout(count));
count();
const bad = { 'a-mail':v => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) };
function check(id){
  const n = $(id), v = n.value.trim(), wrong = id === 'a-ok' ? !n.checked : !v || Boolean(bad[id]?.(v)), e = $(id + '-err');
  e.textContent = wrong ? FIELDS[id][tr() ? 1 : 0] : ''; e.hidden = !wrong; n.setAttribute('aria-invalid', wrong);
  return !wrong;
}
$('apply').addEventListener('input', e => { if (e.target.getAttribute('aria-invalid') === 'true') check(e.target.id); });
$('apply').addEventListener('submit', async e => {
  e.preventDefault();
  const wrong = ['a-first', 'a-last', 'a-mail', 'a-why', 'a-ok'].filter(id => !check(id));
  if (wrong.length) { $(wrong[0]).focus(); return; }
  if (busy) return;
  const a = { first:$('a-first').value.trim(), last:$('a-last').value.trim(), email:$('a-mail').value.trim().toLowerCase(),
    why:$('a-why').value.trim(), exp:$('a-exp').value.trim(), at:Date.now(), status:'prepared' };
  $('a-err').hidden = true;
  if (online) {
    busy = true; $('a-send').disabled = true;
    try { a.id = await rpc('apply_playtest', { p_first:a.first, p_last:a.last, p_email:a.email, p_reason:a.why, p_experience:a.exp }); a.status = 'received'; }
    catch (err) {
      $('a-err').textContent = err.message === 'already_applied'
        ? L(`This email has already applied. Open the panel in the browser you used, or write to ${MAIL}.`, `Bu e-postayla zaten başvurulmuş. Paneli başvurduğun tarayıcıda aç ya da ${MAIL} adresine yaz.`) : OFFLINE();
      $('a-err').hidden = false;
    }
    busy = false; $('a-send').disabled = false;
    if (!a.id) return;
  }
  me = a; note = keep() ? '' : L('Your browser blocks storage, so this panel forgets you when you close the page.', 'Tarayıcın kaydetmeye izin vermiyor; sayfayı kapatınca panel seni unutur.');
  draw(); scrollTo(0, 0);
});
new MutationObserver(() => { document.querySelectorAll('#apply .err').forEach(n => n.hidden = true); note = ''; draw(); }).observe(document.documentElement, { attributes:true, attributeFilter:['lang'] });
draw();
if (me?.id) refresh();
}
