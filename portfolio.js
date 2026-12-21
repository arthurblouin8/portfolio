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
    try{history.replaceState(history.state,'',hash);}catch{ /* Site ouvert dans un aperçu restreint. */ }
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
  const locateNeed=hash=>needs.findIndex(d=>'#'+d.id===hash);
  if(locateNeed(location.hash)>=0){
    chosen=true;showPick(locateNeed(location.hash));
    requestAnimationFrame(()=>go(narrow.matches?needs[selected]:one('#missions')));
  }else if(!narrow.matches)showPick(0);
  listen(narrow,'change',()=>{
    if(!narrow.matches||chosen)showPick(selected);else needs.forEach(d=>d.open=false);
  });
  needs.forEach((item,i)=>{
    listen(item,'toggle',()=>{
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

  // Depuis l’index ou une mission, le même dossier conserve son adresse.
  const work=one('#realisations'), stories=all('.story'), number=one('.numeral');
  const chapters=one('.toc'), toggle=one('.index-toggle'), pager=one('.pager'), endcase=one('.endcase');
  const locate=hash=>stories.findIndex(s=>'#'+s.id===hash);
  const entries=all('.entries .entry');
  const caseTools=one('.case-tools'), share=one('#share-case'), copied=one('#share-status'), address=one('#case-url');
  const webPage=['https:','http:'].includes(location.protocol);
  let at=-1;
  listen(share,'click',async()=>{
    if(at<0||!webPage)return;
    const index=at;
    const url=new URL(location.pathname,location.origin);
    url.hash=stories[index].id;
    address.hidden=true;
    try{
      await navigator.clipboard.writeText(url.href);
      if(at===index)copied.textContent='Lien copié.';
    }catch{
      if(at!==index)return;
      copied.textContent='Copiez cette adresse pour partager le dossier.';
      address.value=url.href;address.hidden=false;address.focus();address.select();
    }
  });
  function showCase(n,{move=false,route='',announce=false}={}){
    at=n;
    const listed=n<0;
    stories.forEach((story,i)=>{story.hidden=i!==n;});
    chapters.hidden=!listed;
    caseTools.hidden=listed || !webPage;
    copied.textContent='';address.hidden=true;
    work.classList.toggle('reading-case',!listed);
    one('.disclaimer').hidden=!listed;
    toggle.hidden=listed;pager.hidden=listed;endcase.hidden=listed;
    const hash=listed?'#realisations':'#'+stories[n].id;
    if(!listed)number.firstChild.textContent=String(n+1).padStart(2,'0')+' ';
    if(route && location.hash!==hash){
      try{history[route+'State'](null,'',hash);}catch{location.hash=hash;}
    }
    if(announce) one('#annonce').textContent=listed?'Tous les dossiers':('Dossier '+(n+1)+' sur '+stories.length+'. '+one('h3',stories[n]).textContent);
    if(move){work.tabIndex=-1;focus(work);go(work);}
  }
  const initial=locate(location.hash);
  showCase(initial);
  if(initial>=0)requestAnimationFrame(()=>go(work));
  function openIndex(){
    const row=entries[at];
    showCase(-1,{route:'replace',announce:true});
    if(!row){focus(work);go(work);return;}
    focus(row);
    row.scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'});
  }
  listen(toggle,'click',openIndex);
  listen(one('a[href="#realisations"]',bar),'click',e=>{
    if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey||e.button!==0)return;
    e.preventDefault();showCase(-1,{move:true,route:'push',announce:true});
  });
  all('.needs a.example,.toc a.entry').forEach(a=>listen(a,'click',e=>{
    if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey||e.button!==0)return;
    const n=locate(a.hash);
    if(n===-1)return;
    e.preventDefault();
    showCase(n,{move:true,route:'push',announce:true});
  }));
  function cycle(step,move) {
    if(at<0)return;
    showCase((at+step+stories.length)%stories.length,{route:'replace',move,announce:true});
  }
  all('[data-move]').forEach(btn=>listen(btn,'click',()=>cycle(Number(btn.dataset.move),!!btn.closest('.endcase'))));
  listen(work,'keydown',e=>{
    if(at<0 || e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input,textarea,select'))return;
    if(e.key==='Escape'){if(helper.hidden)openIndex();return;}
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();cycle(e.key==='ArrowRight'?1:-1,!e.target.closest('.pager'));
  });
  const cases=one('.cases');
  let touch=null;
  cases.addEventListener('touchstart',e=>{
    touch=null;
    if(at<0 || e.touches.length!==1 || e.target.closest('a,button,input,textarea,select'))return;
    const p=e.touches[0];
    if(p.clientX<24 || p.clientX>window.innerWidth-24)return;
    touch={clientX:p.clientX,clientY:p.clientY,identifier:p.identifier};
  },{passive:true});
  listen(cases,'touchcancel',()=>{touch=null;});
  listen(cases,'touchend',e=>{
    if(!touch || e.touches.length || e.changedTouches.length!==1 || touch.identifier!==e.changedTouches[0].identifier){touch=null;return;}
    const dx=e.changedTouches[0].clientX-touch.clientX, dy=e.changedTouches[0].clientY-touch.clientY;
    touch=null;
    if((!window.visualViewport || window.visualViewport.scale<=1) && Math.abs(dx)>72 && Math.abs(dx)>Math.abs(dy)*2 && !getSelection()?.toString()) cycle(dx<0?1:-1,true);
  });

  const helper=one('#mail-help'),state=one('#email-state');
  const closeHelp=()=>{
    helper.hidden=true;
    if(source)source.removeAttribute('aria-expanded');
  };
  let source;
  listen(one('.close',helper),'click',()=>{closeHelp();if(source)focus(source);});
  listen(document,'keydown',e=>{
    if(e.key!=='Escape')return;
    if(bar.classList.contains('menu-open')){showMenu(false);focus(menu);}
    if(!helper.hidden){closeHelp();if(source)focus(source);}
  });
  all('.invitation').forEach(a=>listen(a,'click',event=>{
    if(!a.href.startsWith('mailto:'))return;
    closeHelp();source=a;
    a.setAttribute('aria-controls','mail-help');a.setAttribute('aria-expanded','true');
    state.textContent='Si votre messagerie ne s’ouvre pas';
    helper.hidden=false;
    if(event.detail===0)focus(helper);

  }));
  listen(document,'click',e=>{
    if(!helper.hidden&&!helper.contains(e.target)&&!e.target.closest('.invitation'))closeHelp();
  });
  listen(document,'focusin',e=>{
    if(!helper.hidden && !helper.contains(e.target) && source!==e.target)closeHelp();
  });
  all('[data-copy]').forEach(btn=>listen(btn,'click',async()=>{
    const result=btn.dataset.copy==='aide'?state:one('#copy-status');
    try{await navigator.clipboard.writeText('arthur_blouin@yahoo.fr');result.textContent='Adresse copiée.';}
    catch{result.textContent='Sélectionnez l’adresse pour la copier.';}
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
  listen(window,'hashchange',()=>{
    const n=locate(location.hash),m=locateNeed(location.hash);
    if(n>=0||location.hash==='#realisations')showCase(n,{move:true,announce:true});
    else if(m>=0){
      if(at>=0)showCase(-1);
      chosen=true;showPick(m);go(narrow.matches?needs[m]:one('#missions'));
    }
    else if(at>=0 && ['#missions','#accueil',''].includes(location.hash))showCase(-1);
  });
  all('dialog').forEach(d=>listen(d,'click',e=>{if(e.target===d)d.close();}));

  const dialog=one('#demande'), form=one('#brief'), fields=form.elements;
  const review=one('#review'), message=one('#message'), openMail=one('#open-mail');
  const confirmation=one('#confirmation'), subject=fields.namedItem('sujet');
  const name=fields.namedItem('nom');
  const request=fields.namedItem('demande'), when=fields.namedItem('quand');
  const prompts={
    direction:'Quelle décision ou quelle prise de parole préparez-vous ?',
    strategie:'Quelle annonce ou quelle campagne préparez-vous ?',
    influence:'Auprès de quels élus ou de quelles institutions souhaitez-vous intervenir ?',
    presse:'Sur quel sujet souhaitez-vous prendre la parole ?',
    crise:'Sur quoi portent les critiques ? Une réponse est-elle attendue ?',
    equipe:'Quel projet ou quelle campagne faut-il coordonner ?',
    formation:'À quelle situation souhaitez-vous préparer vos équipes ?'
  };
  let title='',generated='',previous='',replaceOK=false;
  const replaceNote=one('#remplacer'), compose=one('button[type=submit]',form);
  const resetWarning=()=>{replaceOK=false;replaceNote.hidden=true;compose.textContent='Relire mon message';};
  listen(form,'input',resetWarning);
  function setPrompt(){
    request.placeholder=prompts[subject.value]||'Décrivez votre projet en quelques lignes.';
  }
  listen(subject,'change',setPrompt);
  function edit(){
    resetWarning();review.hidden=true;form.hidden=false;dialog.scrollTop=0;
    one('#dialog-title').textContent='Votre demande';
    one('#dialog-intro').textContent='Décrivez la situation en quelques mots, sans information confidentielle.';
  }
  const usableDialog=typeof dialog.showModal==='function';
  if(!usableDialog){
    all('[data-request]').forEach(button=>button.hidden=true);
    dialog.hidden=true;
  }
  all('[data-request]').forEach(button=>listen(button,'click',()=>{
    const key=button.dataset.request;
    if(key==='formation'&&!request.value.trim())subject.value=key;
    else if(at>=0 && !request.value.trim()){
      subject.value=stories[at].dataset.subject;
    }
    else if(chosen&&!request.value.trim())subject.value=needs[selected].dataset.key;
    else if(!request.value.trim())subject.value='';
    setPrompt();edit();dialog.showModal();focus(narrow.matches?one('#dialog-title'):request);
  }));
  listen(one('.close',dialog),'click',()=>dialog.close());
  listen(one('#back'),'click',()=>{edit();focus(request);});

  // Liens directs sans JavaScript, réservation intégrée après choix explicite.
  const bookingSection=one('#rendez-vous'),booking=document.createElement('dialog');
  if(usableDialog){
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
        openBooking();
      });
    });
    all('.book-format[data-src]').forEach(link=>listen(link,'click',e=>{
      if(modified(e)||!calendar.hidden)return;
      e.preventDefault();
      selectedFormat=link;
      const provider='Google Agenda';
      title.textContent=one('strong',link).textContent;
      extra.textContent='20 minutes · Google Meet · Gratuit';
      extra.hidden=false;
      openOutside.href=link.href;
      openOutside.textContent='Ouvrir dans '+provider+' ↗';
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
      one('#contact [data-request]').click();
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

  function error(field,text){
    field.setAttribute('aria-invalid',String(!!text));
    field.nextElementSibling.textContent=text;
  }
  listen(request,'input',()=>error(request,''));
  const recipient='arthur_blouin@yahoo.fr';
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
      const hour=trigger.id==='book-hour';
      instant.classList.toggle('hour-draft',hour);
      one('#invite-title').textContent=hour?'Rendez-vous de travail':'Votre message';
      one('.hint',instant).textContent=hour?
        'Complétez le message et envoyez-le depuis votre messagerie. Le rendez-vous sera fixé après ma confirmation par e-mail.':
        'Vous pouvez modifier le texte avant de le copier dans votre messagerie.';
      instant.showModal();instant.scrollTop=0;focus(one('#invite-title'));
    };
    listen(previewButton,'click',()=>showDraft(source));
    const hourLink=one('#book-hour');
    hourLink.setAttribute('aria-haspopup','dialog');
    hourLink.setAttribute('aria-controls',instant.id);
    listen(hourLink,'click',e=>{
      if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey||e.button!==0)return;
      e.preventDefault();
      showDraft(hourLink);
    });
    listen(one('.close',instant),'click',()=>instant.close());
    listen(instant,'close',()=>{
      instant.hidden=true;
      instant.classList.remove('hour-draft');
      original='';feedback.textContent='';
      if(trigger && !trigger.closest('[hidden]'))focus(trigger);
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
    try {
      await navigator.clipboard.writeText(message.value);
      confirmation.textContent='Message copié. Collez-le dans votre e-mail à '+recipient+'.';
    } catch {
      message.focus();message.select();
      let done=false;
      try{done=document.execCommand('copy');}catch{}
      confirmation.textContent=done?'Message copié. Collez-le dans votre e-mail à '+recipient+'.':'Texte sélectionné. Copiez-le avec le menu de votre appareil, puis écrivez à '+recipient+'.';
    }
  });
  document.documentElement.classList.remove('sans-js');

  // L'index suit la lecture. Il n'intercepte ni le défilement ni les gestes tactiles.
  const mast=one('.mast'), progress=one('.reading'), hero=one('.cover');
  const portrait=one('.photo-frame img'), wheel=one('.orbit'), bioImage=one('.about figure img');
  const list=entries, deck=one('.pile'), count=one('.page-count'), track=one('.sheet-track');
  const previews=list.map(row=>{
    const preview=one('.thumb',row).cloneNode(false);
    preview.removeAttribute('class');
    preview.loading='lazy';
    deck.append(preview);
    return preview;
  });
  const quick=one('.quick-pdf');
  // Le HTML autonome fournit des liens PDF natifs, même hors connexion.
  if(typeof URL.createObjectURL==='function'){
    for(const a of all('a.sheet[download]')){
      if(!a.href.startsWith('data:application/pdf;base64,'))continue;
      try{
        const binary=atob(a.href.split(',')[1]);
        const bytes=Uint8Array.from(binary,ch=>ch.charCodeAt(0));
        a.href=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
      }catch{ /* Le lien de données reste utilisable. */ }
    }
  }
  const bound=x=>Math.max(0,Math.min(x,1));
  let shown=-1, hover=-1, key=-1, lastY=-1, frame=0, ready=false;
  const setPage=i=>{
    if(i===shown || i<0 || i>=list.length)return;
    const sheet=one('.sheet',stories[i]);
    quick.href=sheet.href;
    quick.download=sheet.download;
    quick.setAttribute('aria-label',sheet.getAttribute('aria-label'));
    const old=shown;
    shown=i;
    previews.forEach((img,n)=>{
      img.classList.toggle('previous',n===old);
      img.classList.toggle('front',n===i);
      list[n].classList.toggle('is-current',n===i);
    });
    count.textContent=String(i+1).padStart(2,'0')+' / '+String(list.length).padStart(2,'0');
    track.style.setProperty('--part',(i+1)/list.length);
  };
  setPage(0);
  list.forEach((row,i)=>{
    listen(row,'pointermove',ev=>{
      if(ev.pointerType!=='mouse' || hover===i || narrow.matches)return;
      hover=i;key=-1;setPage(i);
    });

    listen(row,'focus',()=>{key=i;setPage(i);});
    listen(row,'blur',()=>{key=-1;requestDraw();});
  });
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
    watch('.choices .pick',38);watch('.scene');watch('.needs details',34);
    watch('.workbar');watch('.showcase');watch('.entry');watch('.disclaimer');
    watch('.bio :is(.label,h2),.bio > p:not(.label),.bio > details,.bio > a',36);
    watch('.about figure');
    watch('.formats .label,.formats h2',65);watch('.formats-grid > div',85);watch('.faq details',44);
    watch('.contact-grid > div:first-child > :not(noscript)',58);watch('.direct',0,98);
    // Les liens directs dévoilent le début de la rubrique avant l'arrivée.
    all('.mast a[href^="#"],.explore,.cover-cta a[href^="#"],.needs a.example').forEach(anchor=>{
      listen(anchor,'click',()=>{
        const section=anchor.classList.contains('example')? work : document.getElementById(anchor.hash.slice(1));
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
    const area=chapters.hidden?null:chapters.getBoundingClientRect();
    if(Math.abs(y-lastY)>1){hover=-1;if(key>=0&&!list[key].matches(':focus-visible'))key=-1;}
    lastY=y;
    let n=key>=0?key:hover;
    if(area && area.bottom>=0 && area.top<vh && n<0){
      const target=mobile ? vh*.5 : Math.min(vh*.46,Math.max(vh*.42,area.top+90));
      const first=(!mobile && work.getBoundingClientRect().top>1);
      let distance=Infinity;
      for(let i=0;i<list.length;i++){
        const r=list[i].getBoundingClientRect();
        const d=Math.abs((r.top+r.bottom)*.5-target);
        if(d<distance){distance=d;n=i;}
      }
      if(first)n=0;
    }
    setNav(activeSection(vh));
    mast.classList.toggle('condensed',y>60);
    if(n>=0)setPage(n);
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
