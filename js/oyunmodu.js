// 🎮 Oyun modu: başka bir oyun oynarken site ikinci ekranda açık kalsın ama FPS düşürmesin.
// Açıkken: hareketli arka plan, hava/kar, bütün animasyonlar, bulanıklık ve parlamalar durur; düz arka planda sadece
// odadaki kişiler kalır. Ses göstergesi saniyede 60 yerine ~7 kez güncellenir. Başkalarının ekran/kamera görüntüsü bu
// bilgisayara hiç gönderilmez (görüntü çözmek ekran kartını yorar); ekran paylaşımının sesi gelmeye devam eder.
// Sesli sohbete, mikrofona ve kendi ekran paylaşımına dokunmaz. Ayarlar değişmez: kapatınca her şey eski hâline döner.
(() => {
  const KEY = 'oyunodasi-oyunmodu';          // sekmeye özel: F5'te açık kalır, siteyi yeni açınca kapalı başlar
  const kok = document.documentElement;
  let acik = false;

  // arka plan ve hava: başka bir yer (dinlenme, telefonda oyun) devam ettirmek isterse oyun modu bitene kadar beklesin
  const motorlar = [window.OyunBG, window.OyunHava].filter(Boolean).map(m => {
    const asil = m.pause; let istenen = false;
    m.pause = v => { istenen = !!v; asil(istenen || acik); };
    return () => asil(istenen || acik);
  });

  // ---------- düğme ----------
  const b = document.createElement('button'); b.type = 'button'; b.id = 'oyunModBtn'; b.className = 'btn small'; b.dataset.k = 'Oyun modu';
  b.innerHTML = '🎮 <span class="lbl"></span>';
  const say = document.getElementById('peopleTitle'); if (say) say.after(b);
  b.onclick = () => degistir(!acik);
  function dugme(){
    b.classList.toggle('on', acik); b.setAttribute('aria-pressed', acik);
    b.querySelector('.lbl').textContent = acik ? 'Oyun modu açık · Kapat' : 'Oyun modu';
    b.title = acik ? 'Oyun modunu kapat' : 'Oyun modu: hareketli her şeyi durdurur, oyununuzun FPS’ini düşürmez. Sesli sohbet devam eder.';
  }

  // ---------- görüntü gönderme/alma ----------
  // kayıt sürüyorsa görüntüyü kesme
  const kayitta = () => !!document.querySelector('#screens .kayit-btn.kayitta');
  function bildir(){
    if (typeof joined === 'undefined' || !joined) return;
    const dur = acik && !kayitta();
    peers.forEach(p => {
      if (!p.helloed || !p.conn || !p.conn.open || !!p._omGitti === dur) return;
      p._omGitti = dur; try { send(p.conn, { t: 'oyunmod', on: dur }); } catch(e){}
    });
  }
  setInterval(bildir, 3000);     // sonradan gelenler de öğrensin
  window.oyunModOnData = (id, d) => {
    if (d.t !== 'oyunmod') return false;
    const p = peers.get(id); if (!p) return true;
    p.oyunmod = !!d.on;
    if (outScreen.has(id)) tuneSender(outScreen.get(id));
    if (typeof kameraHiz === 'function') kameraHiz(id);
    return true;
  };

  function degistir(on, sessiz){
    if (on === acik) return;
    if (on && window.dinlenmeModu && dinlenmeModu.acik) dinlenmeModu.kapat();
    acik = on; kok.classList.toggle('oyunmodu', on);
    try { on ? sessionStorage.setItem(KEY, '1') : sessionStorage.removeItem(KEY); } catch(e){}
    motorlar.forEach(f => f());
    dugme(); bildir();
    if (typeof updateStage === 'function') updateStage();
    if (on) document.querySelectorAll('.person .viz').forEach(c => c.getContext('2d').clearRect(0, 0, c.width, c.height));
    if (!sessiz && typeof toast === 'function') toast(on ? '🎮 Oyun modu açık: hareketli her şey durdu, sesli sohbet devam ediyor.' : 'Oyun modu kapandı.');
  }
  window.OYUNMODU = { get acik(){ return acik; }, degistir };

  // ekranda uçuşan efektler oyun modunda hiç oluşturulmasın
  const atla = f => function(){ if (!acik) return f.apply(this, arguments); };
  if (typeof showReaction === 'function') showReaction = atla(showReaction);
  if (typeof showIkram === 'function') showIkram = atla(showIkram);
  if (typeof confetti === 'function') confetti = atla(confetti);
  if (typeof sakaShow === 'function') sakaShow = atla(sakaShow);

  // dinlenme modu açılırsa oyun modu kapansın (ikisi aynı anda olmaz)
  if (window.dinlenmeModu) new MutationObserver(() => { if (acik && kok.classList.contains('dinlen')) degistir(false, true); }).observe(kok, { attributes: true, attributeFilter: ['class'] });

  dugme();
  try { if (sessionStorage.getItem(KEY) === '1') degistir(true, true); } catch(e){}
})();
