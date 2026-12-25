/* Chargé par le gestionnaire de consentement. Tous les noms envoyés proviennent
   de listes fermées. Aucun stockage local ni identifiant de visite. */
(() => {
  'use strict';
  const dossiers = {
    'communication-crise-chantier.html': 'controverse',
    'amendements-projet-de-loi.html': 'loi',
    'prise-de-fonction-dirigeant.html': 'prise-de-fonction',
    'partenariats-departements.html': 'territoires',
    'prevention-feux-de-foret.html': 'prevention',
    'lancement-filiale-france.html': 'lancement'
  };
  const photos = Object.values(dossiers);
  const missions = ['direction', 'crise', 'strategie', 'influence', 'presse', 'equipe'];
  const denied = () => navigator.globalPrivacyControl === true ||
    [navigator.doNotTrack, window.doNotTrack, navigator.msDoNotTrack].some(v => v === '1' || v === 'yes' || v === 1);
  let currentStop;

  window.abStartMetrics = function (endpoint, allowed = () => false) {
    if (!endpoint || !allowed() || denied() || !window.fetch) {
      if (currentStop) currentStop();
      return () => {};
    }
    if (currentStop) return currentStop;
    const filename = location.pathname.split('/').pop();
    const home = !filename || filename === 'index.html';
    const page = home ? 'home' : dossiers[filename];
    // Écarter les anciennes ancres qui redirigent immédiatement vers un dossier.
    if ((!home && !photos.includes(page)) || (home && photos.includes(location.hash.slice(1)))) return () => {};
    const device = matchMedia('(max-width:760px)').matches ? 'mobile' : 'desktop';
    const one = selector => document.querySelector(selector);
    const booking = one('#rendez-vous');
    const header = one('.mast');
    const sections = home ? ['accueil', 'missions', 'realisations', 'parcours', 'collaboration', 'contact',
      ...photos.map(id => 'photo-' + id)] : ['dossier'];
    const blocks = sections.map(id => [id, one(id === 'accueil' ? '.cover' : '#' + id)]).filter(([, el]) => el);
    const seen = new Set(), fraction = new Map(), cleanups = [];
    const controller = window.AbortController ? new AbortController() : null;
    let counts = Object.create(null), stopped = false, away = false, started = false;
    let section = '', photo = '', last = '', previous = 0, activeUntil = 0;
    let timer = 0, frame = 0, heartbeat = 0, bookOpen = false;
    function listen(el, type, fn, capture = false) {
      el.addEventListener(type, fn, {passive: true, capture});
      cleanups.push(() => el.removeEventListener(type, fn, capture));
    }
    function stop() {
      if (stopped) return;
      stopped = true;
      if (controller) controller.abort();
      cleanups.forEach(fn => fn());
      clearTimeout(timer);
      clearInterval(heartbeat);
      cancelAnimationFrame(frame);
      counts = Object.create(null);
      currentStop = null;
    }
    function add(key, value = 1) {
      if (stopped || value < 1) return;
      counts[key] = Math.min(key.startsWith('time-') ? 3600 : 30, (counts[key] || 0) + value);
    }
    function send() {
      clearTimeout(timer);
      timer = 0;
      if (stopped) return;
      if (denied() || !allowed()) { stop(); return; }
      const pairs = Object.entries(counts);
      counts = Object.create(null);
      for (let i = 0; i < pairs.length; i += 50) {
        const events = Object.fromEntries(pairs.slice(i, i + 50));
        // Une seule tentative. Ne pas utiliser sendBeacon qui peut joindre des cookies.
        try {
          fetch(endpoint, {
            method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
            mode: 'cors', keepalive: true, signal: controller ? controller.signal : undefined,
            headers: {'Content-Type': 'text/plain;charset=UTF-8'},
            body: JSON.stringify({device, page, events})
          }).catch(() => {});
        } catch (_) { /* La navigation ne dépend jamais des statistiques. */ }
      }
    }
    function schedule() {
      if (!timer && !stopped) timer = setTimeout(send, 900);
    }

    // Cumuler les fractions de seconde avant arrondi. Le temps d'une photo est
    // un sous-ensemble de celui de la galerie. Aucun minutage hors de la page.
    function elapsed(now) {
      const ms = Math.min(now, activeUntil) - previous;
      previous = now;
      if (ms <= 0 || !section) return;
      for (const id of photo ? [section, photo] : [section]) {
        const total = (fraction.get(id) || 0) + ms;
        add('time-' + id, Math.floor(total / 1000));
        fraction.set(id, total % 1000);
      }
    }
    function position() {
      frame = 0;
      if (!started || stopped || away || document.hidden) return;
      elapsed(performance.now());
      section = photo = '';
      if (one('dialog[open], .bar.menu-open')) return;
      const top = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
      const bottom = innerHeight, middle = (top + bottom) / 2;
      for (const [id, el] of blocks) {
        const box = el.getBoundingClientRect();
        if (box.bottom <= top || box.top >= bottom || !box.height) continue;
        if (!seen.has(id)) {
          seen.add(id);
          add('seen-' + id);
          schedule();
        }
        if (box.top > middle || box.bottom <= middle) continue;
        if (id.startsWith('photo-')) photo = id;
        else last = section = id;
      }
    }
    function redraw() {
      if (!stopped && !away && !document.hidden && !frame) frame = requestAnimationFrame(position);
    }
    function activity() {
      if (stopped || away || document.hidden || !started) return;
      const now = performance.now();
      if (now > activeUntil) elapsed(now);
      activeUntil = now + 30000;
    }
    function pause() {
      elapsed(performance.now());
      activeUntil = 0;
      cancelAnimationFrame(frame);
      frame = 0;
      clearInterval(heartbeat);
      heartbeat = 0;
    }
    function syncBooking() {
      if (away || stopped || !started || !booking) return;
      const open = booking.tagName === 'DIALOG' ? booking.open : location.hash === '#rendez-vous';
      if (open && !bookOpen) { add('book'); schedule(); }
      bookOpen = open;
      redraw();
    }
    function resume() {
      if (away || stopped || document.hidden) return;
      if (denied() || !allowed()) { stop(); return; }
      if (!started) {
        started = true;
        add('view');
        schedule();
        syncBooking();
      }
      activity();
      redraw();
      if (!heartbeat) heartbeat = setInterval(() => { elapsed(performance.now()); send(); }, 20000);
    }

    // Le clic sur un résumé mobile n'est compté qu'à son ouverture. Ni le
    // premier détail affiché par défaut ni un changement de largeur ne comptent.
    function click(event) {
      if (!started || away || stopped || document.hidden) return;
      const target = event.target;
      const el = target.closest && target.closest('a,button,summary');
      if (!el || el.closest('#mentions')) return;
      const hit = name => { add(name); schedule(); };
      if (el.matches('a[href^="mailto:"]')) hit('mail');
      else if (el.matches('a[href^="tel:"]')) hit('phone');
      else if (el.matches('a[href^="https://fr.linkedin.com/"],a[href^="https://www.linkedin.com/"]')) hit('linkedin');
      else if (el.matches('[data-copy],#copy-invite-address')) hit('copy');
      else if (el.id === 'book-short') hit('short');
      else if (el.id === 'book-hour') hit('long');
      else if (el.id === 'open-calendar') hit('external');
      else if (!home) {
        if (el.matches('.dossier-return')) hit('back');
        else if (el.matches('.pager a:first-child')) hit('prev');
        else if (el.matches('.pager a:last-child,.dossier-next')) hit('next');
      } else {
        const details = el.closest('.needs details');
        const mission = details ? details.dataset.key : el.dataset.pick || el.getAttribute('aria-controls')?.replace(/^mission-/, '');
        if (el.matches('.booking')) {
          if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || event.button) return;
          if (el.closest('.cover')) hit('hero-book');
          else if (el.closest('#contact')) hit('contact-book');
          else if (missions.includes(mission)) hit('book-' + mission);
        } else if (el.matches('.entry .dm-card')) {
          const id = el.closest('.entry').id.slice(6);
          if (!photos.includes(id)) return;
          const region = event.detail ? ['go','result','title'].map(part=>{
            const rect=el.closest('.entry').querySelector('.entry-'+part).getBoundingClientRect();
            return event.clientX>=rect.left && event.clientX<=rect.right && event.clientY>=rect.top && event.clientY<=rect.bottom ?
              (part==='go'?'read':part) : null;
          }).find(Boolean)||'photo' : target.closest('.entry-go') ? 'read' :
            target.closest('.entry-result') ? 'result' :
            target.closest('.entry-title,.entry-topic') ? 'title' : 'photo';
          hit('case-' + id + '-' + region);
        } else if (missions.includes(mission)) {
          if (el.matches('.example')) hit('example-' + mission);
          else if (el.matches('.pick,.dm-title[aria-expanded="false"]') || (el.matches('summary') && !details.open)) hit('mission-' + mission);
        } else if (el.matches('a.explore[href="#missions"]')) hit('hero-missions');
        else if (el.matches('#navigation a[href="#missions"]')) hit('nav-missions');
        else if (el.matches('#navigation a[href="#realisations"]')) hit('nav-work');
        else if (el.matches('#navigation a[href="#parcours"]')) hit('nav-path');
        else if (el.matches('.bar .reach')) hit('nav-contact');
        else if (el.matches('.burger[aria-expanded="false"]')) hit('nav-menu');
      }
    }

    currentStop = stop;
    listen(document, 'click', click, true);
    if (home) listen(document, 'keydown', event => {
      if (!started || away || document.hidden || !event.target.matches?.('.pick')) return;
      if (!['ArrowUp','ArrowDown','Home','End'].includes(event.key)) return;
      const pick = one('.pick[aria-pressed="true"]');
      if (pick && pick !== event.target && missions.includes(pick.dataset.pick)) {
        add('mission-' + pick.dataset.pick); schedule();
      }
    });
    for (const type of ['pointerdown', 'keydown', 'touchstart', 'wheel']) listen(window, type, activity, true);
    listen(window, 'scroll', () => { activity(); redraw(); });
    listen(window, 'resize', redraw);
    listen(window, 'focus', resume);
    listen(window, 'blur', pause);
    listen(window, 'hashchange', syncBooking);
    if (window.MutationObserver) {
      const dialogs = new MutationObserver(syncBooking);
      document.querySelectorAll('dialog').forEach(el => dialogs.observe(el, {attributes:true, attributeFilter:['open']}));
      const menu = one('.burger');
      if (menu) dialogs.observe(menu, {attributes:true, attributeFilter:['aria-expanded']});
      cleanups.push(() => dialogs.disconnect());
    }
    if (window.ResizeObserver) {
      const layout = new ResizeObserver(redraw);
      layout.observe(document.body);
      cleanups.push(() => layout.disconnect());
    }
    listen(document, 'visibilitychange', () => {
      if (document.hidden) { pause(); send(); }
      else resume();
    });
    listen(window, 'pagehide', () => {
      if (away) return;
      pause();
      away = true;
      if (last) add('exit-' + last);
      send();
    });
    listen(window, 'pageshow', event => {
      if (!event.persisted || !away) return;
      away = started = bookOpen = false;
      section = photo = last = '';
      seen.clear(); fraction.clear();
      resume();
    });
    resume();
    return stop;
  };
})();

/* Le portfolio fonctionne intégralement sans mesure. */
(() => {
  'use strict';
  const endpoint = 'https://www.arthurblouin.fr/collect.php';
  const card = document.getElementById('ab-permission');
  const edit = document.getElementById('ab-settings');
  if (!card || !edit) return;
  const note = card.querySelector('[data-ab-state]');
  const choices = card.querySelector('.ab-buttons');
  const atHome = !document.body.classList.contains('case-page');
  const name = '__Host-ab-mesure';
  let stop = null, editing = false, dismissed = false, fallback = '';
  const privacy = () => navigator.globalPrivacyControl === true ||
      [navigator.doNotTrack,window.doNotTrack,navigator.msDoNotTrack].some(v=>v==='1' || v===1 || v==='yes');
  const stored = () => {
    try {
      const match = document.cookie.split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='));
      const value = match && match.slice(name.length+1);
      return value==='yes'||value==='no' ? value : '';
    } catch {return '';}
  };
  const setChoice = value => {
    try { document.cookie = name+'='+value+'; Path=/; Max-Age=15552000; SameSite=Lax; Secure'; } catch {}
    fallback = stored()===value ? '' : value;
  };
  let channel;
  const allowed = () => !privacy() && (fallback||stored()) === 'yes';
  const run = () => {
    const blocked = privacy(), choice=fallback||stored();
    if (choice==='yes' && !blocked) {
      if (!stop && typeof window.abStartMetrics==='function') stop=window.abStartMetrics(endpoint,allowed);
    } else if (stop) {
      stop();stop=null;
    }
    const automatic = !blocked && !dismissed && !choice;
    card.hidden = !editing && !automatic;
    card.classList.toggle('ab-edit',editing);
    edit.setAttribute('aria-expanded',String(editing));
    note.textContent=blocked ? 'Votre navigateur demande de ne pas être suivi. Les statistiques sont désactivées.' :
      choice==='yes'?'Vous avez accepté la mesure. Vous pouvez retirer votre accord ici.':
      choice==='no'?'Vous avez refusé la mesure.':'';
    note.hidden=!note.textContent;
    choices.querySelector('[data-ab-value="yes"]').hidden=blocked;
    choices.querySelector('[data-ab-value="no"]').hidden=blocked&&choice!=='yes';
    if (!editing) {
      const anchor=document.getElementById('ab-inline');
      if(card.parentElement!==anchor)anchor.append(card);
    }
    edit.hidden=false;
  };
  function close(){
    const focused = card.contains(document.activeElement);
    const fromFooter=editing;
    editing=false;dismissed=true;
    card.querySelector('details').open=false;
    run();
    if(focused) {
      if (fromFooter) edit.focus({preventScroll:true});
      else {
        const target=document.querySelector(atHome?'#missions h2':'#dossier');
        if(target){target.setAttribute('tabindex','-1');target.focus({preventScroll:true});}
      }
    }
  }
  edit.addEventListener('click',()=>{
    if(editing){close();return;}
    editing=true;
    document.getElementById('ab-footer').append(card);run();
    card.focus({preventScroll:true});card.scrollIntoView({block:'center'});
  });
  card.querySelectorAll('[data-ab-value]').forEach(btn=>btn.addEventListener('click',()=>{
    const choice=btn.dataset.abValue;
    if(choice==='yes'||choice==='no'){
      if(choice==='yes'&&privacy()){run();return;}
      setChoice(choice);
      if (!fallback || choice==='no') {
        try {channel?.postMessage(choice)} catch {}
      }
    }
    close();
  }));
  card.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
  try {
    channel=new BroadcastChannel('ab-consent-updated');
    channel.onmessage=event=>{
      fallback=event.data==='no' && stored()!=='no' ? 'no' : '';
      run();
    };
  } catch {}
  window.addEventListener('pageshow',run,true);
  window.addEventListener('focus',run);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)run()},true);
  setInterval(()=>{if(stop&&!fallback&&stored()!=='yes')run()},30000);
  run();
})();
