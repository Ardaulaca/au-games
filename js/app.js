// AU Games site: page switching, language, tower picker, pilot profile, support form.
{
const $ = id => document.getElementById(id);
const store = {
  get(k){ try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
  del(k){ try { localStorage.removeItem(k); } catch {} }
};
let lang = store.get('au-lang') === 'tr' ? 'tr' : 'en';
const L = (en, tr) => lang === 'tr' ? tr : en;
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

/* Tower data, names as they appear in the game */
const TOWERS = {
  laser: { n:['Laser','Lazer'], d:['Locks onto one target and heats up. The longer it holds, the more it hurts.','Tek hedefe kilitlenir ve ısınır. Ne kadar uzun tutarsa o kadar çok yakar.'],
    a:['Laser Fortress','Lazer Kalesi','A triple-barrel fortress built to focus.','Odaklanmak için yapılmış üç namlulu kale.'],
    b:['Focus Beam','Odak Işını','Pierces everything to the end of its range and ignores half the armour.','Menzilinin sonuna kadar her şeyi deler, zırhın yarısını yok sayar.'],
    why:['Heat builds on a single target, so tanks and bosses melt.','Isı tek hedefte birikir; tanklar ve bosslar erir.'] },
  plasma: { n:['Plasma','Plazma'], d:['Lobs charged orbs that burst over an area and push the crowd back.','Şarjlı küreler fırlatır; alanda patlar ve kalabalığı geri iter.'],
    a:['Plasma Core','Plazma Çekirdeği','A storm tower with a full core sphere.','Çekirdek küreli fırtına kulesi.'],
    b:['Plasma Mortar','Plazma Havanı','Long arcing shots that leave a burning pool on the road.','Uzun menzilli kavisli atışlar, yolda yanan bir havuz bırakır.'],
    why:['Packs pile up at corners, and one orb reaches all of them.','Sürüler köşelerde yığılır, tek küre hepsine yetişir.'] },
  missile: { n:['Missile','Füze'], d:['Guided salvos with the longest reach of the five.','Beş kule içinde en uzağa yetişen güdümlü salvolar.'],
    a:['Missile Swarm','Füze Sürüsü','A many-headed silo for crowded roads.','Kalabalık yollar için çok başlıklı silo.'],
    b:['Heavy Torpedo Silo','Ağır Torpido Silosu','One torpedo every 12 seconds, anywhere on the map. It breaks armour for good.','12 saniyede bir, haritanın her yerine tek torpido. Zırhı kalıcı kırar.'],
    why:['It covers more road than any other tower from a single pad.','Tek platformdan diğer kulelerden daha uzun bir yolu kapsar.'] },
  cryo: { n:['Cryo','Kriyo'], d:['Sprays a cone of cold that slows the pack. From Mk II it freezes them solid.','Koni biçiminde soğuk püskürtür, sürüyü yavaşlatır. Mk II’den itibaren dondurur.'],
    a:['Cryo Storm','Kriyo Fırtınası','Freezes everything around it. Shattering ice hurts the neighbours.','Çevresindeki her şeyi dondurur. Kırılan buz yandakilere hasar verir.'],
    b:['Time Lock','Zaman Kilidi','Stops the strongest target in place for three seconds.','En güçlü hedefi üç saniye olduğu yere kilitler.'],
    why:['It buys time for everything else. Add a Tesla later: frozen targets take 1.5 times its damage.','Diğer her şeye zaman kazandırır. Sonra bir Tesla ekle: donmuş hedefler ondan 1,5 kat hasar alır.'] },
  tesla: { n:['Tesla','Tesla'], d:['Lightning that jumps between enemies and stuns them on the way.','Düşmandan düşmana sıçrayan ve yolda sersemleten yıldırım.'],
    a:['Storm Coil','Fırtına Bobini','Eight jumps in a single strike.','Tek vuruşta sekiz sekme.'],
    b:['Lightning Cage','Yıldırım Kafesi','Constant damage to everyone inside, with a regular stun pulse.','İçerideki herkese sürekli hasar, düzenli sersemletme darbesi.'],
    why:['Dense crowds are what it wants, and it interrupts them as it goes.','İstediği şey sık kalabalık; ilerlerken onları durdurur.'] }
};
const i = () => lang === 'tr' ? 1 : 0;
let fam = 'laser', sound;

function drawTowers(){
  $('tabs').replaceChildren(...Object.entries(TOWERS).map(([k, v]) => {
    const b = el('button', { type:'button', id:'tab-' + k, textContent:v.n[i()], tabIndex: k === fam ? 0 : -1, onclick(){ pickTower(k); } });
    b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', k === fam); b.setAttribute('aria-controls', 'fam');
    b.style.setProperty('--c', `var(--${k})`);
    return b;
  }));
  const v = TOWERS[fam], x = i();
  const tier = (id, name, text) => el('div', {}, el('img', { src:`img/t-${fam}_${id}.webp`, alt:'' }), el('b', { textContent:name }), el('p', { textContent:text }));
  const box = $('fam');
  box.style.setProperty('--c', `var(--${fam})`);
  box.setAttribute('aria-labelledby', 'tab-' + fam);
  box.replaceChildren(
    el('div', { className:'famtop' },
      el('div', {}, el('h3', { textContent:v.n[x] }), el('p', { textContent:v.d[x] })),
      el('button', { type:'button', className:'btn', id:'play', textContent:L('Hear it fire', 'Sesini dinle'), onclick:playSound })),
    el('div', { className:'tiers' },
      tier('1', 'Mk I', L('Where every tower starts.', 'Her kulenin başlangıcı.')),
      tier('2', 'Mk II', L('The upgrade before the fork.', 'Yol ayrımından önceki yükseltme.')),
      tier('3a', '3A: ' + v.a[x], v.a[2 + x]),
      tier('3b', '3B: ' + v.b[x], v.b[2 + x])));
}
function pickTower(k, focus){ fam = k; drawTowers(); if (focus) $('tab-' + k).focus(); }
function playSound(){
  if (sound) sound.pause();
  sound = new Audio(`snd/${fam}.mp3`);
  sound.play().catch(() => { const b = $('play'); if (b) b.textContent = L('Sound is blocked here', 'Ses burada engelli'); });
}
$('tabs').addEventListener('keydown', e => {
  const ks = Object.keys(TOWERS), n = { ArrowRight:1, ArrowLeft:-1 }[e.key];
  if (n) { e.preventDefault(); pickTower(ks[(ks.indexOf(fam) + n + ks.length) % ks.length], true); }
});

/* Pilot profile: kept only in this browser */
const DIFF = {
  normal:['Normal is the right place to learn the maps.', 'Haritaları öğrenmek için Normal doğru yer.'],
  hard:['On Hard, enemies have 30% more health and you earn 25% more shards.', 'Zor’da düşman canı %30 fazladır, %25 daha çok parça kazanırsın.'],
  nightmare:['On Nightmare, enemies have 70% more health and you earn 60% more shards.', 'Kâbus’ta düşman canı %70 fazladır, %60 daha çok parça kazanırsın.']
};
const picked = name => document.querySelector(`input[name=${name}]:checked`).value;
let pilot = store.get('au-pilot');
if (pilot && (!TOWERS[pilot.style] || !DIFF[pilot.diff])) pilot = null;
function drawPilot(){
  const p = pilot || { name:'', style:picked('style'), diff:picked('diff') }, v = TOWERS[p.style], x = i();
  const kids = [
    el('img', { src:`img/t-${p.style}_2.webp`, alt:'' }),
    el('h2', { textContent:L(`Start with ${v.n[0]}`, `${v.n[1]} ile başla`) }),
    el('p', { textContent:v.why[x] }), el('p', { className:'soft', textContent:DIFF[p.diff][x] }),
    el('div', { className:'row' }, el('a', { className:'btn alt', href:'#arsenal', textContent:L(`See the ${v.n[0]} tiers`, `${v.n[1]} kademelerini gör`), onclick(){ fam = p.style; drawTowers(); } }))
  ];
  if (pilot) kids[4].append(el('button', { type:'button', className:'btn alt', textContent:L('Delete profile', 'Profili sil'), onclick(){
    store.del('au-pilot'); pilot = null; $('pilot').reset(); drawPilot(); $('p-status').textContent = L('Profile deleted.', 'Profil silindi.'); } }));
  $('result').replaceChildren(...kids);
  $('hello').hidden = !pilot;
  if (pilot) $('hello-text').textContent = L(`Welcome back, ${p.name || 'pilot'}. Your first tower: ${v.n[0]}.`, `Tekrar hoş geldin, ${p.name || 'pilot'}. İlk kulen: ${v.n[1]}.`);
}
if (pilot) {
  $('p-name').value = pilot.name || '';
  $('s-' + pilot.style).checked = true; $('d-' + pilot.diff).checked = true;
}
$('pilot').addEventListener('change', () => { if (!pilot) drawPilot(); });
$('pilot').addEventListener('submit', e => {
  e.preventDefault();
  pilot = { name:$('p-name').value.trim(), style:picked('style'), diff:picked('diff') };
  const ok = store.set('au-pilot', pilot);
  drawPilot();
  $('p-status').textContent = ok ? L('Profile saved.', 'Profil kaydedildi.') : L('Your browser blocks storage, so this lasts until you close the page.', 'Tarayıcın kaydetmeye izin vermiyor; profil sayfayı kapatana kadar kalır.');
});

/* Support form: prepares an email, the visitor sends it */
const MAIL = 'ardaulaca.apps@gmail.com';
const TOPIC = {
  bug:['IONFALL bug report', 'IONFALL hata bildirimi', 'Which stage, what happened, and the version number from the main menu.', 'Hangi bölüm, ne oldu ve ana menüdeki sürüm numarası.'],
  idea:['IONFALL idea', 'IONFALL fikir', 'What would you change, and what problem would it solve?', 'Neyi değiştirirdin ve hangi sorunu çözerdi?'],
  press:['IONFALL press', 'IONFALL basın', 'Your channel or outlet, and when you plan to publish.', 'Kanalın ya da yayının ve ne zaman yayınlayacağın.']
};
function hint(){ $('c-hint').textContent = TOPIC[picked('topic')][2 + i()]; }
$('contact').addEventListener('change', hint);
$('contact').addEventListener('input', () => { $('c-out').hidden = true; $('c-err').hidden = true; });
$('contact').addEventListener('submit', e => {
  e.preventDefault();
  const msg = $('c-msg').value.trim(), name = $('c-name').value.trim();
  if (!msg) {
    $('c-err').textContent = L('Write a message first, then prepare the email.', 'Önce bir mesaj yaz, sonra e-postayı hazırla.');
    $('c-err').hidden = false; $('c-msg').focus(); return;
  }
  const subject = TOPIC[picked('topic')][i()], body = msg + (name ? '\n\n' + name : '');
  $('c-text').textContent = `${L('To', 'Kime')}: ${MAIL}\n${L('Subject', 'Konu')}: ${subject}\n\n${body}`;
  $('c-mail').href = `mailto:${MAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  $('c-out').hidden = false;
  $('c-out').scrollIntoView({ block:'nearest' });
});
$('c-copy').addEventListener('click', async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText($('c-text').textContent); b.textContent = L('Copied', 'Kopyalandı'); }
  catch { getSelection().selectAllChildren($('c-text')); b.textContent = L('Selected, press Ctrl+C', 'Seçildi, Ctrl+C’ye bas'); }
});

/* Language */
function setLang(l){
  lang = l; store.set('au-lang', l);
  document.documentElement.lang = l;
  $('lang').textContent = l === 'tr' ? 'EN' : 'TR';
  $('lang').setAttribute('aria-label', l === 'tr' ? 'English' : 'Türkçe');
  drawTowers(); drawPilot(); hint();
}
$('lang').addEventListener('click', () => { $('c-out').hidden = true; setLang(lang === 'tr' ? 'en' : 'tr'); });

/* Pages: #home, #game, #arsenal, #studio, #support, #panel, #profile. #boss-titan opens arsenal at that boss. */
const clip = $('clip');
let held = matchMedia('(prefers-reduced-motion:reduce)').matches;
function drawPause(){ $('pause').textContent = held ? L('Play video', 'Videoyu oynat') : L('Pause video', 'Videoyu durdur'); }
function play(on){ if (on && !held) clip.play().catch(() => { held = true; drawPause(); }); else clip.pause(); }
$('pause').addEventListener('click', () => { held = !held; drawPause(); play(true); });
$('lang').addEventListener('click', drawPause);
function route(){
  const h = location.hash.slice(1);
  if (h === 'main') return;
  const name = h.startsWith('boss-') ? 'arsenal' : h.split('-')[0];
  const page = ['game', 'arsenal', 'studio', 'support', 'panel', 'profile'].includes(name) ? name : 'home';
  document.querySelectorAll('.page').forEach(p => p.hidden = p.id !== 'p-' + page);
  document.querySelectorAll('#nav a').forEach(a => a.hash === '#' + page ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  play(page === 'home');
  const target = h.startsWith('boss-') && $(h);
  if (target) target.scrollIntoView(); else scrollTo(0, 0);
}
addEventListener('hashchange', route);
setLang(lang); drawPause(); route();
}
