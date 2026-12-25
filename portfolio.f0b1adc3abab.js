(() => {
  'use strict';
  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const listen = (node, type, fn) => node.addEventListener(type, fn);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width:760px)');
  const bar = one('.bar'), menu = one('.burger');
  const focus = el => el.focus({preventScroll:true});
  const go = el => el.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
  function showMenu(open) {
    bar.classList.toggle('menu-open',open);
    menu.setAttribute('aria-expanded',String(open));
    menu.setAttribute('aria-label',open?'Fermer le menu':'Ouvrir le menu');
  }
  listen(menu,'click',() => {
    const open = !bar.classList.contains('menu-open');
    showMenu(open);
    if(open) focus(one('nav a',bar));
  });
  listen(document,'click',e => { if (!menu.contains(e.target)) showMenu(false); });
  listen(document,'focusin',e => { if (!bar.contains(e.target)) showMenu(false); });
  listen(narrow,'change',() => showMenu(false));
  // Liens directs sans JavaScript, réservation intégrée après choix explicite.
  let lastBookingTrigger=null;
  const bookingSection=one('#rendez-vous'),booking=document.createElement('dialog');
  if(typeof booking.showModal==='function'){
    booking.id=bookingSection.id;
    booking.setAttribute('aria-labelledby','book-title');
    booking.append(bookingSection.firstElementChild);
    bookingSection.replaceWith(booking);
    const choice=one('#book-choice'),calendar=one('#book-calendar');
    const frameBox=one('.book-frame'),title=one('#book-title'),extra=one('.book-details');
    const openOutside=one('#open-calendar');
    let selectedFormat=null;
    const modified=e=>e.ctrlKey||e.shiftKey||e.metaKey||e.altKey||e.button!==0;
    const openBooking=()=>{
      if(booking.open)return;
      booking.showModal();
      booking.scrollTop=0;
      focus(title);
    };
    const resetBooking=()=>{
      frameBox.replaceChildren();
      calendar.hidden=true;
      choice.hidden=false;
      booking.classList.remove('show-calendar');
      title.textContent='Prendre rendez-vous';
      extra.textContent='';
      extra.hidden=true;
      booking.scrollTop=0;
    };
    all('.booking').forEach(link=>{
      link.setAttribute('aria-haspopup','dialog');
      link.setAttribute('aria-controls',booking.id);
      listen(link,'click',e=>{
        if(modified(e))return;
        e.preventDefault();
        lastBookingTrigger=link;
        openBooking();
      });
    });
    all('.book-format[data-src]').forEach(link=>listen(link,'click',e=>{
      if(modified(e)||!calendar.hidden)return;
      e.preventDefault();
      selectedFormat=link;
      const provider='Cal.com';
      title.textContent=one('strong',link).textContent;
      extra.textContent=link.dataset.details;
      extra.hidden=false;
      openOutside.href=link.href;
      openOutside.textContent='Ouvrir sur '+provider+' ↗';
      const frame=document.createElement('iframe');
      frame.title=title.textContent+' avec Arthur Blouin sur '+provider;
      frame.referrerPolicy='no-referrer';
      frame.src=link.dataset.src;
      choice.hidden=true;
      calendar.hidden=false;
      booking.classList.add('show-calendar');
      booking.scrollTop=0;
      frameBox.append(frame);
      focus(frame);
    }));
    listen(one('#unload-calendar'),'click',()=>{
      resetBooking();
      focus(selectedFormat);
    });
    listen(booking,'click',e=>{if(e.target===booking)booking.close();});
    listen(one('.close',booking),'click',e=>{e.preventDefault();booking.close();});
    listen(one('#book-email'),'click',()=>{
      booking.close();
    });
    listen(booking,'close',()=>{
      resetBooking();
      if(location.hash==='#rendez-vous'){
        try{history.replaceState(history.state,'',location.pathname+location.search);}catch{}
      }
    });
    const syncBooking=()=>{
      if(location.hash==='#rendez-vous')openBooking();
      else if(booking.open)booking.close();
    };
    listen(window,'hashchange',syncBooking);
    syncBooking();
  }

  const dossier=document.body.classList.contains('case-page');
  if(dossier){
    const share=one('#share-case'), copied=one('#share-status'), address=one('#case-url');
    const url=one('link[rel="canonical"]').href;
    listen(share,'click',async()=>{
      address.hidden=true;
      try{await navigator.clipboard.writeText(url);copied.textContent='Lien copié.';}
      catch{address.value=url;address.hidden=false;focus(address);address.select();copied.textContent='Copiez cette adresse pour partager le dossier.';}
    });
    const mast=one('.mast');
    const reading=one('.reading');
    function update(){
      mast.classList.toggle('condensed',scrollY>60);
      if(reading&&!reduced.matches)reading.style.transform='scaleX('+ Math.min(1,Math.max(0,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight))) +')';
    }
    window.addEventListener('scroll',update,{passive:true});
    listen(window,'resize',update);
    listen(window,'pageshow',update);
    listen(document,'keydown',event=>{
      if(one('dialog[open]') || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.target.closest('input,textarea,select'))return;
      if(event.key==='Escape' && bar.classList.contains('menu-open')){showMenu(false);focus(menu);return;}
      if(event.key==='ArrowRight'||event.key==='ArrowLeft'){
        event.preventDefault();one(event.key==='ArrowRight'?'.pager a:last-child':'.pager a:first-child').click();
      }
    });
    const story=one('article.story');
    let touch=null;
    story.addEventListener('touchstart',e=>{
      touch=null;
      if(e.touches.length!==1||e.target.closest('a,button,input,textarea,select'))return;
      const p=e.touches[0];
      if(p.clientX>24&&p.clientX<innerWidth-24)touch={x:p.clientX,y:p.clientY,id:p.identifier};
    },{passive:true});
    listen(story,'touchcancel',()=>{touch=null;});
    listen(story,'touchend',e=>{
      const a=touch,p=e.changedTouches[0];touch=null;
      if(!a||e.touches.length||!p||p.identifier!==a.id||window.visualViewport?.scale>1||getSelection()?.toString())return;
      const dx=p.clientX-a.x;
      if(Math.abs(dx)>72&&Math.abs(dx)>2*Math.abs(p.clientY-a.y))one(dx<0?'.pager a:last-child':'.pager a:first-child').click();
    });
    document.documentElement.classList.remove('sans-js');
    update();
  }


  const helper=one('#mail-help'),state=one('#email-state');
  const restoreMailFocus=a=>{if(a)focus(a.getClientRects().length?a:(lastBookingTrigger?.getClientRects().length?lastBookingTrigger:one('#contact .booking')||one('.booking')));};
  const closeHelp=()=>{
    helper.hidden=true;
    if(source)source.removeAttribute('aria-expanded');
  };
  let source;
  listen(one('.close',helper),'click',()=>{closeHelp();restoreMailFocus(source);});
  listen(document,'keydown',e=>{
    if(e.key!=='Escape')return;
    if(bar.classList.contains('menu-open')){showMenu(false);focus(menu);}
    if(!helper.hidden){closeHelp();restoreMailFocus(source);}
  });
  all('.invitation').forEach(a=>listen(a,'click',event=>{
    if(!a.href.startsWith('mailto:'))return;
    closeHelp();source=a;
    a.setAttribute('aria-controls','mail-help');a.setAttribute('aria-expanded','true');
    state.textContent='Si votre messagerie ne s’ouvre pas';
    helper.hidden=false;
    if(event.detail===0 || a.id==="book-email")focus(helper);

  }));
  listen(document,'click',e=>{
    if(!helper.hidden&&!helper.contains(e.target)&&!e.target.closest('.invitation'))closeHelp();
  });
  listen(document,'focusin',e=>{
    if(!helper.hidden && !helper.contains(e.target) && source!==e.target)closeHelp();
  });
  all('[data-copy]').forEach(btn=>listen(btn,'click',async()=>{
    const result=btn.dataset.copy==='aide'?state:one('#copy-status');
    try{await navigator.clipboard.writeText('contact@arthurblouin.fr');result.textContent='Adresse copiée.';}
    catch{result.textContent='Sélectionnez l’adresse pour la copier.';}
    if(result.id==='copy-status'){
      clearTimeout(result.dismiss);
      result.dismiss=setTimeout(()=>{result.textContent=''},2600);
    }
  }));


  // Texte disponible sans script, fenêtre modale si le navigateur la prend en charge.
  const legalSection=one('#mentions'), legal=document.createElement('dialog');
  legal.id='mentions';
  legal.setAttribute('aria-labelledby','legal-title');
  if(typeof legal.showModal==='function'){
    legal.append(legalSection.firstElementChild);
    legalSection.replaceWith(legal);
    const openLegal=()=>{ if(!legal.open){ legal.showModal();legal.scrollTop=0; } };
    all('a[href="#mentions"]').forEach(link=>listen(link,'click',e=>{e.preventDefault();openLegal();}));
    listen(one('.close',legal),'click',e=>{e.preventDefault();legal.close();});
    listen(legal,'close',()=>{
      if(location.hash==='#mentions'){
        try{history.replaceState(history.state,'',location.pathname+location.search);}catch{}
      }
    });
    const syncLegal=()=>{
      if(location.hash==='#mentions')openLegal();
      else if(legal.open)legal.close();
    };
    listen(window,'hashchange',syncLegal);syncLegal();
  }
  all('dialog').forEach(d=>listen(d,'click',e=>{if(e.target===d)d.close();}));

  const dialog=one('#demande'), form=one('#brief'), fields=form.elements;
  const review=one('#review'), message=one('#message'), openMail=one('#open-mail');
  const confirmation=one('#confirmation'), subject=fields.namedItem('sujet');
  const name=fields.namedItem('nom');
  const request=fields.namedItem('demande'), when=fields.namedItem('quand');
  const prompts={"dm-conseil":"Quelle décision devez-vous prendre et sur quoi hésitez-vous encore ?","dm-influence":"Sur quel sujet souhaitez-vous être entendu, et par qui ?","dm-affaires-publiques":"Quelle décision publique souhaitez-vous faire évoluer et à quelle échéance ?","dm-institutions":"Quel projet souhaitez-vous présenter et à quels interlocuteurs publics ?","dm-corporate":"Qu’est-ce qui a changé dans votre entreprise et à qui devez-vous l’expliquer ?","dm-campagnes":"Que souhaitez-vous faire connaître ou faire évoluer, et auprès de quel public ?","dm-presse":"Quelle annonce préparez-vous ou quelle demande avez-vous reçue d’un journaliste ?","dm-crise":"Quelle situation devez-vous gérer ou quel risque souhaitez-vous anticiper ?","dm-commercial":"À quels clients souhaitez-vous proposer votre offre et où en sont vos démarches ?","institutionnel": "Quel partenariat souhaitez-vous nouer et avec qui ?", "medias": "Quelle annonce souhaitez-vous préparer pour la presse ?", "ponctuelle": "Quel travail souhaitez-vous me confier ?", "direction": "Quelle décision devez-vous prendre et sur quoi hésitez-vous encore ?", "crise": "Quel incident ou quelle mise en cause appelle une réponse ?", "strategie": "Qu’est-ce qui va changer et pour qui ?", "influence": "Quelle décision publique aurait un effet sur votre activité ?", "presse": "Sur quel sujet souhaitez-vous que votre voix compte ?", "equipe": "Quel projet voulez-vous faire connaître et auprès de qui ?", "urgence": "Que s’est-il passé et pour quelle heure avez-vous besoin d’une réponse ?", "directeur": "Sur quels dossiers souhaitez-vous mon appui ?", "mission": "Quel travail souhaitez-vous me confier ?"};
  let title='',generated='',previous='',replaceOK=false;
  const replaceNote=one('#remplacer'), compose=one('button[type=submit]',form);
  const resetWarning=()=>{replaceOK=false;replaceNote.hidden=true;compose.textContent='Relire mon message';};
  listen(form,'input',resetWarning);
  function setPrompt(){
    request.placeholder=prompts[subject.value]||'Ce que vous préparez, ce qui vous fait hésiter…';
  }
  // Un brouillon par sujet, uniquement en mémoire dans cet onglet.
  const briefDrafts=new Map();
  let activeTopic=null;
  function saveBrief(){
    if(activeTopic===null)return;
    const draft={request:request.value,when:when.value,name:name.value,
      body:message.value,title,generated,previous};
    if(draft.request||draft.when||draft.name||draft.body)briefDrafts.set(activeTopic,draft);
    else briefDrafts.delete(activeTopic);
  }
  function loadBrief(key){
    saveBrief();
    activeTopic=key;
    const draft=briefDrafts.get(key);
    subject.value=key;
    request.value=draft?.request??'';
    when.value=draft?.when??'';
    name.value=draft?.name??'';
    message.value=draft?.body??'';
    generated=draft?.generated??'';
    previous=draft?.previous??'';
    title=draft?.title??'';
    openMail.removeAttribute('href');
    confirmation.textContent='';
    error(request,'');
    resetWarning();
    setPrompt();
  }
  listen(subject,'change',()=>loadBrief(subject.value));
  function edit(){
    resetWarning();review.hidden=true;form.hidden=false;dialog.scrollTop=0;
    one('#dialog-title').textContent='Préparer mon message';
    one('#dialog-intro').textContent='Quelques lignes suffisent. Vous pouvez laisser de côté les noms et les informations confidentielles.';
  }
  const usableDialog=typeof dialog.showModal==='function';
  if(!usableDialog){
    all('[data-request]').forEach(button=>button.hidden=true);
    dialog.hidden=true;
  }
  all('[data-request]').forEach(button=>listen(button,'click',()=>{
    let key=button.dataset.request||'';
    if(key.startsWith('dm-')){
      const label=button.dataset.subject;
      const match=Array.from(subject.options).find(opt=>opt.textContent===label);
      if(match)key=match.value;
      else subject.add(new Option(label,key),1);
    }
    loadBrief(key);
    edit();dialog.showModal();focus(narrow.matches?one('#dialog-title'):request);
  }));
  listen(dialog,'close',()=>{
    if(dialog.open)return;
    saveBrief();
    activeTopic=null;
  });

  listen(one('.close',dialog),'click',()=>dialog.close());
  listen(one('#back'),'click',()=>{edit();focus(request);});

  function error(field,text){
    field.setAttribute('aria-invalid',String(!!text));
    field.nextElementSibling.textContent=text;
  }
  listen(request,'input',()=>error(request,''));
  const recipient='contact@arthurblouin.fr';
  // Un brouillon par invitation. Rien n'est écrit dans les cookies ou le stockage local.
  const instant=one('#invite-draft'), previewButton=one('#see-invite');
  if(typeof instant.showModal==='function'){
    instant.hidden=true;
    previewButton.hidden=false;
    const drafts=new Map();
    const topic=one('#invite-topic'), body=one('#invite-body'), feedback=one('#invite-status');
    const copyText=one('#copy-invite'), open=one('#open-invite'), to=one('#invite-to');
    let original='', trigger=null;
    const sync=()=>{
      if(!original)return;
      drafts.set(original,{topic:topic.value, body:body.value});
      const base='mailto:'+recipient+'?subject='+encodeURIComponent(topic.value.trim());
      const uri=base+'&body='+encodeURIComponent(body.value.replace(/\r?\n/g,'\r\n'));
      const empty=!body.value.trim(), large=uri.length>1950;
      copyText.disabled=empty;
      open.hidden=empty||large;
      if(open.hidden)open.removeAttribute('href');
      else open.href=uri;
      feedback.textContent=empty?'Ajoutez votre message avant de le copier.':large?
        'Pour ce message long, copiez le texte dans votre messagerie.':'';
    };
    listen(topic,'input',sync);listen(body,'input',sync);
    const showDraft=link=>{
      if(!link || instant.open || !link.href.startsWith('mailto:'))return;
      trigger=link;original=trigger.href;
      const params=new URL(original).searchParams;
      const draft=drafts.get(original);
      topic.value=draft?.topic??params.get('subject')??'';
      body.value=draft?.body??params.get('body')??'';
      sync();closeHelp();
      instant.hidden=false;
      instant.showModal();instant.scrollTop=0;focus(one('#invite-title'));
    };
    listen(previewButton,'click',()=>showDraft(source));
    listen(one('.close',instant),'click',()=>instant.close());
    listen(instant,'close',()=>{
      instant.hidden=true;
      original='';feedback.textContent='';
      restoreMailFocus(trigger);
      trigger=null;
    });
    async function copyDraft(isAddress){
      const key=original, content=isAddress?recipient:body.value;
      if(!content.trim())return;
      let done=false;
      try{await navigator.clipboard.writeText(content);done=true;}
      catch{
        if(!instant.open || key!==original)return;
        if(!isAddress){body.focus();body.select();}
        else{
          try{
            const r=document.createRange(), s=window.getSelection();
            r.selectNodeContents(to);s.removeAllRanges();s.addRange(r);
          }catch{}
        }
        try{done=document.execCommand('copy');}catch{}
      }
      if(!instant.open || key!==original)return;
      feedback.textContent=done?(isAddress?'Adresse copiée.':'Message copié. Collez-le dans votre messagerie.'):
        (isAddress?'Copiez l’adresse affichée en haut du message.':'Copiez le texte sélectionné avec le menu de votre appareil.');
    }
    listen(copyText,'click',()=>copyDraft(false));
    listen(one('#copy-invite-address'),'click',()=>copyDraft(true));
  }
  function updateLink(){
    const base='mailto:'+recipient+'?subject='+encodeURIComponent(title);
    const full=base+'&body='+encodeURIComponent(message.value.replace(/\r?\n/g,'\r\n'));
    const long=full.length>1950,empty=!message.value.trim();
    if(empty)openMail.removeAttribute('href');
    else openMail.href=long?base:full;
    openMail.setAttribute('aria-disabled',String(empty));
    one('#copy').disabled=empty;
    openMail.textContent=long?'Ouvrir un e-mail sans le texte':'Ouvrir ma messagerie';
    confirmation.textContent=empty?'Rédigez votre message pour continuer.':long?
      'Ce message est long. Copiez-le, puis collez-le dans votre e-mail à '+recipient+'.':
      'Envoyez ce message depuis votre messagerie ou copiez-le pour écrire à '+recipient+'.';
  }
  function readDraft(){
    updateLink();
    form.hidden=true;review.hidden=false;
    one('#dialog-title').textContent='Votre message';
    one('#dialog-intro').textContent='À '+recipient;
    dialog.scrollTop=0;focus(one('#dialog-title'));
  }
  listen(one('#garder'),'click',readDraft);
  listen(form,'submit',e=>{
    e.preventDefault();
    if(!request.value.trim()){
      error(request,'Précisez votre demande en quelques mots.');
      request.focus();return;
    }
    error(request,'');
    const current=JSON.stringify([subject.value,name.value,request.value,when.value]);
    if(previous===current && message.value.trim()) { readDraft();return; }
    if(previous && message.value!==generated && message.value.trim() && !replaceOK){
      replaceOK=true;
      replaceNote.hidden=false;
      compose.textContent='Remplacer le brouillon';
      one('#garder').focus();
      return;
    }
    previous=current;
    const issue=subject.value?subject.selectedOptions[0].textContent:'';
    title='Demande de contact'+(issue?' · '+issue:'');
    const parts=['Bonjour Arthur,'];
    parts.push(request.value.trim());
    if(when.value.trim())parts.push('Échéance — '+when.value.trim());
    parts.push('Bien à vous,'+(name.value.trim()?'\n'+name.value.trim():''));
    message.value=parts.join('\n\n');
    generated=message.value;readDraft();
  });
  listen(message,'input',updateLink);
  listen(one('#copy'),'click',async()=>{
    const copyTopic=activeTopic;
    try {
      await navigator.clipboard.writeText(message.value);
      if(!dialog.open||review.hidden||activeTopic!==copyTopic)return;
      confirmation.textContent='Message copié. Collez-le dans votre e-mail à '+recipient+'.';
    } catch {
      if(!dialog.open||review.hidden||activeTopic!==copyTopic)return;
      message.focus();message.select();
      let done=false;
      try{done=document.execCommand('copy');}catch{}
      confirmation.textContent=done?'Message copié. Collez-le dans votre e-mail à '+recipient+'.':'Texte sélectionné. Copiez-le avec le menu de votre appareil, puis écrivez à '+recipient+'.';
    }
  });
  document.documentElement.classList.remove('sans-js');

  if(dossier)return;
  const links = all('.bar nav a, .reach');
  const sections = links.map(a=>one(a.hash));
  let activeNav=-1;
  function activeSection(height){
    const bounds=sections.map(el=>el.getBoundingClientRect());
    const pos=height*.35, last=bounds.length-1;
    if(last>=0 && bounds[last].bottom<=height+1)return last;
    return bounds.findIndex(r=>r.top<=pos && r.bottom>pos);
  }
  function setNav(i){
    if(i===activeNav)return;
    if(activeNav>=0)links[activeNav].removeAttribute('aria-current');
    if(i>=0)links[i].setAttribute('aria-current','location');
    activeNav=i;
  }
  const needs=all('.needs details'), picks=all('.pick'), scenes=all('.scene img');
  let selected=0;
  let chosen=false;
  function missionLink(i){
    const hash=i<0?'#missions':'#'+needs[i].id;
    if(location.hash===hash)return;
    try{history.replaceState(history.state,'',hash);}catch{  }
  }
  const showPick=i=>{
    selected=i;
    needs.forEach((item,k)=>{if(item.open !== (k===i)) item.open=k===i;});
    picks.forEach((item,k)=>item.setAttribute('aria-pressed',String(k===i)));
    scenes.forEach(img=>img.classList.toggle('on',img.dataset.scene===needs[i].dataset.picture));
  };
  picks.forEach((btn,i)=>{
    listen(btn,'click',()=>{
      chosen=true;
      showPick(i);missionLink(i);
      if(one('.feature').getBoundingClientRect().top<bar.offsetHeight-10)go(one('#missions'));
    });
    listen(btn,'keydown',e=>{
      const delta={ArrowDown:1,ArrowUp:-1,Home:-i,End:picks.length-1-i}[e.key];
      if(delta===undefined)return;
      e.preventDefault();
      const next=(i+delta+picks.length)%picks.length;
      chosen=true;showPick(next);missionLink(next);focus(picks[next]);
      const rect=picks[next].getBoundingClientRect();
      if(rect.top<bar.offsetHeight+8 || rect.bottom>innerHeight-8)
        picks[next].scrollIntoView({block:'nearest',behavior:'instant'});
    });
  });
  const mobileRows=all('.needs .dm-mobile');
  const mobileButtons=all('.needs .dm-title');
  const syncMobile=()=>mobileButtons.forEach((b,k)=>b.setAttribute('aria-expanded',String(needs[k].open)));
  mobileButtons.forEach((b,i)=>listen(b,'click',()=>{
    if(needs[i].open){
      needs[i].open=false;chosen=false;missionLink(-1);syncMobile();return;
    }
    chosen=true;showPick(i);missionLink(i);syncMobile();
    const r=mobileRows[i].getBoundingClientRect();
    if(r.top<bar.offsetHeight+6||needs[i].getBoundingClientRect().bottom>innerHeight-12)go(mobileRows[i]);
  }));
  const locateNeed=hash=>needs.findIndex(d=>'#'+d.id===hash);
  if(locateNeed(location.hash)>=0){
    chosen=true;showPick(locateNeed(location.hash));
    requestAnimationFrame(()=>go(narrow.matches?mobileRows[selected]:one('#missions')));
  }else if(!narrow.matches)showPick(0);
  listen(narrow,'change',()=>{
    if(!narrow.matches||chosen)showPick(selected);else needs.forEach(d=>d.open=false);
  });
  needs.forEach((item,i)=>{
    listen(item,'toggle',()=>{syncMobile();
      if(!item.open)return;
      showPick(i);
    });
    listen(one('summary',item),'click',()=>requestAnimationFrame(()=>{
      if(!narrow.matches)return;
      if(!item.open){
        if(!needs.some(d=>d.open)){chosen=false;missionLink(-1);}
        return;
      }
      chosen=true;showPick(i);missionLink(i);
      const rect=item.getBoundingClientRect();
      if(rect.top<bar.offsetHeight+6 || rect.bottom>innerHeight-12)go(item);
    }));
  });

  // Les anciennes adresses partagées ouvrent le dossier correspondant.
  const entries=all('.entries .entry');
  function openOldLink(){
    const alias=location.hash.slice(1);
    const card=entries.find((a,i)=>a.id==='photo-'+alias || alias==='cas-'+(i+1));
    const anchor=card?.querySelector('a.dm-card');
    if(anchor)location.replace(anchor.href);
    return Boolean(anchor);
  }
  if(openOldLink())return;
  listen(window,'hashchange',e=>{
    if(e.oldURL.split('#')[1]?.startsWith('domaine')||openOldLink())return;
    const m=locateNeed(location.hash);
    if(m>=0){chosen=true;showPick(m);go(narrow.matches?mobileRows[m]:one('#missions'));}
  });
  // L'index suit la lecture. Il n'intercepte ni le défilement ni les gestes tactiles.
  const mast=one('.mast'), progress=one('.reading'), hero=one('.cover');
  const portrait=one('.photo-frame img'), wheel=one('.orbit'), bioImage=one('.about figure img');
  const bound=x=>Math.max(0,Math.min(x,1));
  let frame=0, ready=false;

  // Présenter chaque photo quand elle entre à l’écran, sans bloquer le défilement.
  if ('IntersectionObserver' in window) {
    const photoObserver=new IntersectionObserver(changes=>{
      for (const {target,isIntersecting} of changes) {
        target.classList.toggle('in-view',isIntersecting);
      }
    },{rootMargin:'0px 0px -3% 0px',threshold:0});
    entries.forEach(row=>photoObserver.observe(row));
  }
  const prepareReveals=()=>{
    if(!('IntersectionObserver' in window)||reduced.matches || ready)return;
    ready=true;
    const waiting=new Set();
    function unmask(node){
      node.classList.remove('pre');
      waiting.delete(node);observer.unobserve(node);
    }
    const observer=new IntersectionObserver(events=>{
      for(const entry of events)if(entry.isIntersecting)unmask(entry.target);
    },{threshold:0,rootMargin:'0px 0px -3% 0px'});
    function watch(selector,step=0,offset=0){
      all(selector).forEach((el,i)=>{
        if(el.hasAttribute('hidden'))return;
        el.style.setProperty('--delay',(Math.min((i%8)*step+offset,224))+'ms');
        el.classList.add('reveal','pre');waiting.add(el);observer.observe(el);
      });
    }
    watch('.refs h2');watch('.refs li',31);
    watch('.mission-lead > :is(.label,h2,.audience)',58);
    watch('.choices .dm-pair',38);watch('.scene');watch('.needs details',34);
    watch('.workbar');watch('.disclaimer');
    watch('.bio :is(.label,h2),.bio > p:not(.label),.bio > details,.bio > a',36);
    watch('.about figure');
    watch('.formats .label,.formats h2',65);watch('.formats-grid > div',85);watch('.faq details',44);
    watch('#titre-contact',0);watch('#contact .reach-item',55);
    // Les liens directs dévoilent le début de la rubrique avant l'arrivée.
    all('.mast a[href^="#"],.explore,.cover-cta a[href^="#"]').forEach(anchor=>{
      listen(anchor,'click',()=>{
        const section=document.getElementById(anchor.hash.slice(1));
        if(!section || section===document.body)return;
        const limit=section.getBoundingClientRect().top + window.innerHeight * .74;
        all('.pre',section)
          .filter(item=>item.getClientRects().length && item.getBoundingClientRect().top<limit)
          .forEach(unmask);
      });
    });
    listen(document,'focusin',event=>{
      const target=event.target.closest('.pre');
      if(target)unmask(target);
    });
    listen(reduced,'change',()=>{if(reduced.matches){waiting.forEach(unmask);observer.disconnect();}});
    listen(window,'beforeprint',()=>waiting.forEach(unmask));
  };
  function draw(){
    frame=0;
    const y=window.scrollY, vh=window.innerHeight, mobile=narrow.matches;
    const length=document.documentElement.scrollHeight-vh;
    const top=hero.getBoundingClientRect(), about=bioImage.parentElement.getBoundingClientRect();
    setNav(activeSection(vh));
    mast.classList.toggle('condensed',y>60);
    if(reduced.matches)return;
    progress.style.transform='scaleX('+bound(y/Math.max(1,length)).toFixed(5)+')';
    const scroll=bound(y/Math.max(1,top.height));
    if(top.bottom>=-vh*.75 || !portrait.style.transform){
      portrait.style.transform='translate3d(0,'+(scroll*(mobile?9:13)).toFixed(2)+'%,0) scale('+(1+.075*scroll).toFixed(4)+')';
      wheel.style.transform='rotate('+(scroll*138).toFixed(2)+'deg)';
    }
    if(about.top<vh*1.1 && about.bottom>-80){
      const t=bound((vh-about.top)/(vh+about.height));
      bioImage.style.transform='translate3d(0,'+((t-.5)*8).toFixed(2)+'%,0) scale('+(1.15-t*.055).toFixed(3)+')';
    }
  }
  function requestDraw(){if(!frame)frame=requestAnimationFrame(draw);}
  window.addEventListener('scroll',requestDraw,{passive:true});
  listen(window,'resize',requestDraw);listen(window,'pageshow',requestDraw);
  listen(reduced,'change',()=>{
    for(const node of [portrait,wheel,bioImage,progress])node.style.removeProperty('transform');
    prepareReveals();requestDraw();
  });
  if('ResizeObserver' in window)new ResizeObserver(requestDraw).observe(document.body);
  prepareReveals();requestDraw();


})();


(() => {
 const panel=document.querySelector('#dm-volet');
 if(!panel || !panel.showModal)return;
 const q=s=>panel.querySelector(s),directory=q('#dm-index'),back=q('#dm-retour'),counter=q('#dm-position'),heading=q('#dm-rub');
 const areas=Array.from(panel.querySelectorAll('[data-area]')),scroller=q('.dm-scroll');
 const actions=q('.dm-contact'),write=q('[data-request]');
 const all=Array.from(panel.querySelectorAll('[data-open]'));
 const nav=document.querySelector('.dm-all')||document.querySelector('.case-copy .dm-tag');
 const start=document.getElementById('missions')||document.getElementById('dossier');
 let returning=false,restoreTarget=null,opener=null,active=null,inHistory=false,originalHash='',last=null;
 const orders=new Map(areas.map(a=>[a,Array.from(a.querySelectorAll('details'))]));
 function displayServices(area,focus){
   const natural=orders.get(area),box=area.querySelector('.dm-services');
   const chosen=natural[Number(focus)]||natural.find(e=>e.hasAttribute('data-initial'));
   const ordered=focus!==undefined&&chosen?[chosen,...natural.filter(e=>e!==chosen)]:natural;
   if(ordered.some((d,i)=>d!==box.children[i]))box.replaceChildren(...ordered);
   for(const d of natural)if(d!==chosen&&d.open)d.open=false;
   if(chosen&&!chosen.open)chosen.open=true;
 }
 areas.forEach(a=>a.querySelector('details[open]')?.setAttribute('data-initial',''));
 function render(key,focus){
   const area=areas.find(x=>x.dataset.area===key);
   if(!area&&key!=='index')return;
   const page=area||directory;
   const h=page.querySelector('h2');
   [...areas,directory].forEach(item=>item.hidden=item!==page);
   actions.hidden=back.hidden=counter.hidden=!area;counter.hidden=true;
   heading.hidden=!!area;
   panel.setAttribute('aria-labelledby',h.id);
   if(area){
     displayServices(area,focus);
     const n=areas.indexOf(area);
     counter.textContent=String(n+1).padStart(2,'0')+' / '+String(areas.length).padStart(2,'0');
     write.dataset.request='dm-'+key;
     write.dataset.subject=all[n].dataset.subject;
     last=all[n];
   }
   if(!panel.open)panel.showModal();
   scroller.scrollTop=0;
   if(!area && active && last)last.focus();
   else h.focus({preventScroll:true});
   active=area;
 }
 function show(key,trigger){
   if(!panel.open){
     originalHash=location.hash;opener=trigger;active=null;last=null;
     restoreTarget={x:scrollX,y:scrollY};
     inHistory=false;
     try{
       history.pushState({dm:true},'',key==='index'?'#domaines':'#domaine-'+key);
       inHistory=true;
     }catch{}
   }
   render(key,trigger?.dataset.first);
 }
 function choose(key){
   try{history.replaceState(history.state,'',key==='index'?'#domaines':'#domaine-'+key)}catch{}
   render(key);
 }
 document.querySelectorAll('[data-dm]').forEach(b=>b.addEventListener('click',()=>show(b.dataset.dm,b)));
 all.forEach(b=>b.addEventListener('click',()=>choose(b.dataset.open)));
 back.addEventListener('click',()=>choose('index'));
 q('.close').addEventListener('click',()=>panel.close());
 function restoreReader(){
   if(panel.open)return;
   if(opener?.isConnected && opener.getClientRects().length)opener.focus({preventScroll:true});
   if(restoreTarget && Math.abs(scrollY-restoreTarget.y)>1)scrollTo({top:restoreTarget.y,left:restoreTarget.x,behavior:'instant'});
 }
 panel.addEventListener('close',()=>{
   if(panel.open)return;
   if(inHistory && history.state?.dm){
     inHistory=false;
     returning=true;
     history.back();
   }else if(!inHistory && (location.hash==='#domaines'||location.hash.startsWith('#domaine-'))){
     try{history.replaceState(null,'',originalHash||('#'+start.id))}catch{}
   }
   restoreReader();
 });
 panel.querySelectorAll('details').forEach(d=>d.addEventListener('toggle',()=>{
   if(!d.open||!panel.open||!d.getClientRects().length)return;
   const box=d.getBoundingClientRect(),vis=scroller.getBoundingClientRect();
   if(box.top<vis.top+2 && scroller.scrollTop>0)scroller.scrollTop+=box.top-vis.top-12;
   else if(box.bottom>vis.bottom)scroller.scrollTop+=Math.min(box.top-vis.top-12,box.bottom-vis.bottom+12);
 }));
 const fromUrl=()=>{
   const hash=location.hash,key=hash==='#domaines'?'index':hash.startsWith('#domaine-')?hash.slice(9):'';
   if(key==='index'||areas.some(s=>s.dataset.area===key)){
     if(!panel.open){
       inHistory=!!history.state?.dm;
       originalHash='#'+start.id;opener=nav;active=null;last=null;restoreTarget=null;
       start.scrollIntoView({block:'start',behavior:'instant'});
     }
     render(key);
   }else if(panel.open){
     inHistory=false;
     returning=true;
     panel.close();
   }
   if(!panel.open&&returning){
     returning=false;
     if(opener&&location.hash===originalHash)requestAnimationFrame(restoreReader);
   }
 };
 window.addEventListener('popstate',fromUrl);
 window.addEventListener('hashchange',()=>{if(!panel.open && location.hash.startsWith('#domaine'))fromUrl()});
 fromUrl();
})();
