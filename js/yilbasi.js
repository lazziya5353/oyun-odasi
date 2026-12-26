// Yılbaşı: girişte ve oda üst çubuğunda "🎄 Yılbaşına kalan süre" sayacı, ekranda hafif kar.
// Sadece 1 Aralık – 1 Ocak arası çalışır, sonra kendiliğinden kapanır (kod kalabilir).
// Sayaca tıklayınca kar kapanır/açılır (tercih saklanır). Hareket azaltma açıksa ya da Hava modu (kar, yağmur…)
// seçiliyse bu kar hiç başlamaz. Tıklamaları asla yakalamaz, sekme gizliyken durur.
(() => {
  const simdi = new Date(), ay = simdi.getMonth(), gun = simdi.getDate();
  const donem = ay === 11 || (ay === 0 && gun === 1);
  if (!donem) return;
  const hedef = new Date(ay === 11 ? simdi.getFullYear() + 1 : simdi.getFullYear(), 0, 1, 0, 0, 0);
  const KAR_KEY = 'oyunodasi-yilbasi-kar';
  const store = { get: k => { try { return localStorage.getItem(k); } catch(e){ return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch(e){} } };
  const mob = () => matchMedia('(max-width: 860px)').matches;
  const havaAcik = () => typeof OyunHava !== 'undefined' && !!OyunHava.current && OyunHava.current !== 'yok';
  const iki = n => String(n).padStart(2, '0');
  const azHareket = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e){ return false; } };
  const karAcik = () => store.get(KAR_KEY) !== '0' && !azHareket();

  // ---------- sayaç ----------
  const haplar = [];
  function hap(kisa){
    const b = document.createElement('button'); b.type = 'button'; b.className = 'yb-hap' + (kisa ? ' kisa' : '');
    b.title = 'Yılbaşına kalan süre · tıklayınca kar ' + (karAcik() ? 'kapanır' : 'açılır');
    b.onclick = () => { karAyarla(!karAcik()); };
    haplar.push(b); return b;
  }
  function yaz(){
    const ms = hedef - Date.now();
    haplar.forEach(b => {
      b.title = 'Yılbaşına kalan süre · tıklayınca kar ' + (karAcik() ? 'kapanır' : 'açılır');
      if (ms <= 0){ b.textContent = '🎉 Mutlu yıllar!'; b.classList.add('kutlama'); return; }
      const s = Math.floor(ms / 1000), g = Math.floor(s / 86400), sa = Math.floor(s % 86400 / 3600), dk = Math.floor(s % 3600 / 60), sn = s % 60;
      const kisa = b.classList.contains('kisa') && mob();
      b.textContent = kisa
        ? '🎄 ' + (g ? g + 'g ' : '') + iki(sa) + ':' + iki(dk) + (g ? '' : ':' + iki(sn))
        : '🎄 Yılbaşına ' + (g ? g + ' gün ' : '') + iki(sa) + ':' + iki(dk) + ':' + iki(sn);
    });
    if (ms <= 0 && !yaz.kutlandi){
      yaz.kutlandi = true;
      try { if (typeof confetti === 'function') confetti(document.body); } catch(e){}
      try { if (typeof toast === 'function') toast('🎉 Mutlu yıllar! Yeni yılınız kutlu olsun.'); } catch(e){}
    }
  }
  const sub = document.querySelector('#lobby .sub');
  if (sub) sub.after(hap(false));
  const pill = document.getElementById('peopleTitle');
  if (pill) pill.after(hap(true));
  yaz(); setInterval(yaz, 1000);

  // ---------- hafif kar ----------
  let cv = null, ctx = null, taneler = [], raf = 0, son = 0;
  function karAyarla(on){
    store.set(KAR_KEY, on ? '1' : '0');
    if (on) karBaslat(); else karDurdur();
    if (typeof toast === 'function') toast(on ? '❄️ Kar açıldı' : 'Kar kapandı');
    yaz();
  }
  function boyut(){
    if (!cv) return;
    const dpr = Math.min(1.5, devicePixelRatio || 1);
    cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const yeni = (ust) => ({ x: Math.random() * innerWidth, y: ust ? -10 : Math.random() * innerHeight, r: 1 + Math.random() * 2.4,
    hiz: 14 + Math.random() * 26, salin: Math.random() * Math.PI * 2, genlik: 6 + Math.random() * 14, a: .35 + Math.random() * .45 });
  function karBaslat(){
    if (cv || !karAcik() || (window.OYUNMODU && OYUNMODU.acik)) return;
    if (havaAcik()) return;   // kullanıcının kendi hava modu açıksa üst üste binmesin
    cv = document.createElement('canvas'); cv.className = 'yb-kar'; cv.setAttribute('aria-hidden', 'true');
    document.body.append(cv); ctx = cv.getContext('2d'); boyut();
    const n = mob() ? 18 : 34;
    taneler = Array.from({ length: n }, () => yeni(false));
    son = performance.now(); raf = requestAnimationFrame(kare);
  }
  function karDurdur(){ cancelAnimationFrame(raf); raf = 0; if (cv) cv.remove(); cv = null; ctx = null; taneler = []; }
  function kare(t){
    raf = requestAnimationFrame(kare);
    if (document.hidden) { son = t; return; }
    const dt = Math.min(.1, (t - son) / 1000); if (dt < 1 / 30) return;   // en çok 30 kare
    son = t;
    if (havaAcik() || (window.OYUNMODU && OYUNMODU.acik)){ karDurdur(); return; }
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.fillStyle = '#fff';
    for (const k of taneler){
      k.y += k.hiz * dt; k.salin += dt * .8;
      const x = k.x + Math.sin(k.salin) * k.genlik;
      if (k.y > innerHeight + 8) Object.assign(k, yeni(true));
      ctx.globalAlpha = k.a; ctx.beginPath(); ctx.arc(x, k.y, k.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  addEventListener('resize', boyut);
  // Hava modu sonradan kapatılırsa kar geri gelsin
  setInterval(() => { if (!cv && karAcik() && !(havaAcik())) karBaslat(); }, 5000);
  karBaslat();
  window.YILBASI = { karAyarla, karAcik, hedef };
})();
