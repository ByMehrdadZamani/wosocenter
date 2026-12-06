/* WoSoCenter fixture editor: pointer sorting, FLIP motion and compact team cards.
   Uses the editor's existing state, history, persistence and canvas render APIs.
   Mobile update: hold the grip for 320ms; swipes before activation scroll normally. */
(() => {
  'use strict';
  const list = document.getElementById('gamesList');
  if (!list || typeof refreshGames !== 'function' || typeof commitHistory !== 'function') return;
  const nativeRefresh = refreshGames;
  const legacy = typeof gameMarkup === 'function' && !/fixture-compact-match|fixture-match-head/.test(String(gameMarkup));
  const status = document.getElementById('fixtureMatchStatus');
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cards = () => [...list.children].filter(el => el.classList.contains('game-editor'));
  const identity = new WeakMap();
  const expanded = new WeakMap();
  const motions = new Map();
  const HOLD_MS=320, HOLD_SLOP=8;
  let drag = null, landing = null, touchHold = null;
  const svg = (body, extra = '') => `<svg ${extra} viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const gripIcon = svg('<circle cx="9" cy="5" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="19" r="1"/>');
  const clockIcon = svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>');
  const chevronIcon = svg('<path d="m6 9 6 6 6-6"/>','class="fixture-chevron"');
  function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function button(cls, label) { const b=el('button',cls); b.type='button'; b.setAttribute('aria-label',label); return b; }
  const fa = n => Number(n).toLocaleString('fa-IR');
  function announce(s) { if (status) status.textContent = s; }
  function indexOf(card) { return Number(card.dataset.index); }
  function isExpanded(card) { return card.classList.contains('fixture-expanded') || card.querySelector('.fixture-match-toggle')?.getAttribute('aria-expanded') === 'true'; }
  function setExpanded(card, open) {
    const panel = card.querySelector('.fixture-match-panel'), toggle = card.querySelector('.fixture-match-toggle');
    if (!panel || !toggle) return;
    panel.hidden = !open; card.classList.toggle('fixture-expanded',open); toggle.setAttribute('aria-expanded',String(open));
    if (identity.has(card)) expanded.set(identity.get(card),open);
  }
  function teamView(id, fallback) {
    const t = typeof findTeam === 'function' ? findTeam(id) : null;
    const team = el('span','fixture-mini-team');
    const logo = el('span','fixture-mini-logo' + (t?.type === 'country' ? ' is-country' : ''));
    if (t?.image) {
      const img = document.createElement('img'); img.src=t.image; img.alt=''; img.draggable=false;
      img.addEventListener('error',()=>{logo.textContent='⚽';},{once:true}); logo.append(img);
    } else logo.textContent='⚽';
    const name=el('span','fixture-mini-name',t?.name || fallback); name.dir='auto'; name.title=t?.name || fallback;
    team.append(logo,name); return team;
  }
  function upgradeLegacy(card,m,i) {
    if (card.querySelector('.fixture-match-head')) return;
    const oldHead = card.querySelector('.game-head');
    const remove = oldHead?.querySelector('[data-remove]');
    const panel = el('div','fixture-match-panel'); panel.id=`woso-fixture-panel-${i}`;
    for (const child of [...card.children]) if (child !== oldHead) panel.append(child);
    oldHead?.remove();
    const footer=el('div','fixture-match-footer');
    for (const [step,label] of [[-1,'انتقال به بالا'],[1,'انتقال به پایین']]) {
      const b=button('btn secondary fixture-step woso-fixture-step',label); b.dataset.wosoStep=String(step);
      b.innerHTML=svg(step<0?'<path d="m6 15 6-6 6 6"/>':'<path d="m6 9 6 6 6-6"/>'); b.append(document.createTextNode(step<0?'بالا':'پایین'));
      b.disabled=(step<0?i===0:i===state.matches.length-1); footer.append(b);
    }
    if (remove) { remove.classList.add('fixture-remove'); footer.append(remove); } panel.append(footer);
    const head=el('div','fixture-match-head');
    const grip=button('fixture-grip',`جابجایی مسابقه ${fa(i+1)}؛ برای انتقال با صفحه‌کلید از کلیدهای بالا و پایین استفاده کنید`); grip.innerHTML=gripIcon; grip.title='برای جابجایی نگه دارید و بکشید';
    const toggle=button('fixture-match-toggle',`ویرایش مسابقه ${fa(i+1)}`); toggle.setAttribute('aria-controls',panel.id); toggle.dataset.wosoToggle='1';
    const meta=el('span','fixture-match-meta'); const time=el('span','fixture-match-time'); time.innerHTML=clockIcon;
    const t=el('bdi','',m.time || '—'); time.append(t); meta.append(el('span','fixture-match-number',`مسابقه ${fa(i+1)}`),time);
    const matchup=el('span','fixture-match-teams'); matchup.append(teamView(m.leftTeam,'تیم اول'),el('span','fixture-versus','VS'),teamView(m.rightTeam,'تیم دوم'));
    toggle.append(meta,matchup); toggle.insertAdjacentHTML('beforeend',chevronIcon); head.append(grip,toggle); card.append(head,panel);
    card.classList.add('fixture-compact-match'); setExpanded(card,false);
  }
  function rememberOpen() { for (const card of cards()) { const m=identity.get(card); if(m) expanded.set(m,isExpanded(card)); } }
  function decorate() {
    for (const [i,card] of cards().entries()) {
      const m=state.matches[indexOf(card)]; if (!m) continue;
      const wasOpen=expanded.get(m); identity.set(card,m);
      if (!card.querySelector('.fixture-match-head')) upgradeLegacy(card,m,i);
      if (typeof wasOpen === 'boolean') setExpanded(card,wasOpen);
      const grip=card.querySelector('.fixture-grip'); if(grip) { grip.draggable=false; grip.style.touchAction='pan-y pinch-zoom'; grip.title='برای جابجایی کمی نگه دارید و بکشید'; }
    }
  }
  refreshGames = function(...args) {
    cancelHold(); if(drag) finish(false);
    rememberOpen(); const result=nativeRefresh.apply(this,args); decorate(); return result;
  };
  if(cards().length) decorate();
  function moveMatch(from,to) {
    if (!Number.isInteger(from)||!Number.isInteger(to)||from===to||from<0||to<0||from>=state.matches.length||to>=state.matches.length) return false;
    rememberOpen(); const [match]=state.matches.splice(from,1); state.matches.splice(to,0,match);
    refreshGames(); commitHistory(`جابجایی مسابقه ${fa(from+1)} به ${fa(to+1)}`); announce(`مسابقه به جایگاه ${fa(to+1)} منتقل شد`); return true;
  }
  function cleanLanding(){ if(!landing)return; const l=landing; landing=null; l.animation?.cancel(); l.ghost.remove(); l.target?.classList.remove('woso-fixture-landing'); }
  function stopMotion(){ for(const a of motions.values())a.cancel(); motions.clear(); }
  function flipMove(card,before) {
    const first=new Map(cards().filter(c=>c!==card).map(c=>[c,c.getBoundingClientRect().top]));
    stopMotion(); list.insertBefore(card,before);
    if (reduced()) return;
    for (const [c,y] of first) { const dy=y-c.getBoundingClientRect().top; if(Math.abs(dy)<1||!c.animate)continue;
      const a=c.animate([{transform:`translateY(${dy}px)`},{transform:'translateY(0)'}],{duration:190,easing:'cubic-bezier(.2,.8,.2,1)'});
      motions.set(c,a); a.onfinish=()=>{if(motions.get(c)===a)motions.delete(c);}; }
  }
  function layoutTop(card){ return list.getBoundingClientRect().top+list.clientTop+card.offsetTop; }
  function positionGhost(d){d.ghost.style.transform=`translate3d(${d.x-d.dx}px,${d.y-d.dy}px,0)`;}
  function place(d) {
    const siblings=cards().filter(c=>c!==d.card), center=d.y-d.dy+d.height/2;
    const before=siblings.find(c=>center<layoutTop(c)+c.offsetHeight/2) || null;
    if(d.card.nextElementSibling!==before) flipMove(d.card,before);
  }
  function scrollTarget() {
    for(let n=list.parentElement;n&&n!==document.body;n=n.parentElement){const s=getComputedStyle(n);if(/auto|scroll/.test(s.overflowY)&&n.scrollHeight>n.clientHeight+1)return n;}
    return document.scrollingElement || document.documentElement;
  }
  function autoScroll(d) {
    const target=d.scroll, isPage=target===document.scrollingElement||target===document.documentElement;
    const r=isPage?{top:0,bottom:window.innerHeight}:target.getBoundingClientRect();
    let top=Math.max(0,r.top),bottom=Math.min(window.innerHeight,r.bottom);
    const bar=document.querySelector('.topbar')?.getBoundingClientRect(); if(bar&&bar.bottom>top&&bar.top<=top+5)top=bar.bottom;
    const header=document.querySelector('#gamesTab > .subheading')?.getBoundingClientRect(); if(header&&header.top<=top+8&&header.bottom>top)top=header.bottom;
    const edge=Math.min(75,Math.max(25,(bottom-top)/4)); let speed=0;
    if(d.y<top+edge) speed=-Math.min(18,18*(top+edge-d.y)/edge);
    else if(d.y>bottom-edge) speed=Math.min(18,18*(d.y-bottom+edge)/edge);
    if(Math.abs(speed)>.1){const before=target.scrollTop; target.scrollTop+=speed; return target.scrollTop!==before;}
    return false;
  }
  function tick() {
    if(!drag)return;const d=drag; if(!d.card.isConnected || list.closest('.hidden')){finish(false);return;}
    positionGhost(d); if(d.moved && (autoScroll(d)||d.dirty)){place(d);d.dirty=false;}
    d.frame=requestAnimationFrame(tick);
  }
  function begin(grip,id,x,y,mode) {
    if(!grip?.isConnected||!list.contains(grip)||drag||cards().length<2)return false;
    const card=grip.closest('.game-editor'), head=card?.querySelector('.fixture-match-head'); if(!card||!head)return false;
    cleanLanding();stopMotion();
    const rect=card.getBoundingClientRect(),hr=head.getBoundingClientRect(),ghost=card.cloneNode(false);
    ghost.removeAttribute('id');ghost.removeAttribute('data-index');ghost.classList.remove('game-editor','fixture-expanded','fixture-drag-source');ghost.classList.add('woso-fixture-float');ghost.setAttribute('aria-hidden','true');ghost.inert=true;
    const clone=head.cloneNode(true);clone.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));ghost.append(clone);ghost.style.width=`${rect.width}px`;document.body.append(ghost);
    drag={id,mode,card,ghost,from:indexOf(card),original:cards(),x,y,startX:x,startY:y,dx:x-rect.left,dy:y-rect.top,height:hr.height+2,moved:false,dirty:false,scroll:scrollTarget(),frame:0};
    positionGhost(drag);card.classList.add('woso-fixture-placeholder');list.classList.add('woso-reordering');
    if(mode==='pointer')try{list.setPointerCapture(id);}catch{}
    announce('حالت جابجایی فعال شد'); drag.frame=requestAnimationFrame(tick);return true;
  }
  function start(e) {
    const grip=e.target.closest?.('.fixture-grip'); if(!grip||!list.contains(grip))return;
    // Block the earlier legacy pointer-sort listener. Touch uses a separate
    // non-passive touchmove only AFTER the hold, so the first swipe can scroll.
    if(e.pointerType==='touch'){e.stopImmediatePropagation();return;}
    if(!e.isPrimary||e.button!==0||drag||cards().length<2)return;
    e.preventDefault();e.stopImmediatePropagation();begin(grip,e.pointerId,e.clientX,e.clientY,'pointer');
  }
  function updateDrag(x,y){if(!drag)return;drag.x=x;drag.y=y;drag.dirty=true;if(Math.hypot(x-drag.startX,y-drag.startY)>4)drag.moved=true;}
  function move(e){if(!drag||drag.mode!=='pointer'||e.pointerId!==drag.id)return;e.preventDefault();e.stopImmediatePropagation();updateDrag(e.clientX,e.clientY);}
  function finish(commit) {
    cancelHold();if(!drag)return;const d=drag;drag=null;cancelAnimationFrame(d.frame); stopMotion();
    const to=cards().indexOf(d.card); if(!commit||!d.moved||to<0){for(const c of d.original)if(c.parentElement===list)list.append(c);}
    list.classList.remove('woso-reordering');d.card.classList.remove('woso-fixture-placeholder');
    if(d.mode==='pointer')try{if(list.hasPointerCapture(d.id))list.releasePointerCapture(d.id);}catch{}
    const changed=commit&&d.moved&&to>=0&&moveMatch(d.from,to);
    const target=changed?cards()[to]:d.card;
    if(!target?.isConnected||reduced()||!d.ghost.animate){d.ghost.remove();return;}
    const r=target.getBoundingClientRect(),end=`translate3d(${r.left}px,${r.top}px,0)`;
    if(!commit){d.ghost.remove();return;}
    target.classList.add('woso-fixture-landing'); const anim=d.ghost.animate([{transform:d.ghost.style.transform},{transform:end}],{duration:155,easing:'cubic-bezier(.2,.8,.2,1)',fill:'forwards'});
    landing={ghost:d.ghost,target,animation:anim};anim.onfinish=()=>{if(landing?.animation===anim)cleanLanding();};
  }
  function drop(x,y){updateDrag(x,y);positionGhost(drag);if(drag.moved)place(drag);finish(true);}
  function release(e){if(!drag||drag.mode!=='pointer'||e.pointerId!==drag.id)return;e.preventDefault();e.stopImmediatePropagation();if(e.type==='pointerup')drop(e.clientX,e.clientY);else finish(false);}
  function cancelHold(){if(!touchHold)return;clearTimeout(touchHold.timer);touchHold.grip.classList.remove('woso-fixture-hold');touchHold=null;}
  const touchById=(touches,id)=>Array.from(touches).find(t=>t.identifier===id);
  function touchStart(e){
    if(e.touches.length!==1){cancelHold();if(drag?.mode==='touch')finish(false);return;}
    const grip=e.target.closest?.('.fixture-grip');if(!grip||!list.contains(grip)||drag||cards().length<2)return;
    const t=e.changedTouches[0];if(!t)return;cancelHold();
    const hold={grip,id:t.identifier,x:t.clientX,y:t.clientY,startX:t.clientX,startY:t.clientY,timer:0};
    touchHold=hold;grip.classList.add('woso-fixture-hold');
    hold.timer=setTimeout(()=>{
      if(touchHold!==hold)return;
      cancelHold();begin(hold.grip,hold.id,hold.x,hold.y,'touch');
    },HOLD_MS);
  }
  function touchMove(e){
    if(e.touches.length!==1){cancelHold();if(drag?.mode==='touch')finish(false);return;}
    if(touchHold){const t=touchById(e.touches,touchHold.id);if(!t||!e.cancelable||Math.hypot(t.clientX-touchHold.startX,t.clientY-touchHold.startY)>HOLD_SLOP)cancelHold();else{touchHold.x=t.clientX;touchHold.y=t.clientY;}return;}
    if(drag?.mode!=='touch')return;const t=touchById(e.touches,drag.id);if(!t)return;
    // If native scrolling won the gesture, restore original order instead of
    // leaving a card floating or recording an accidental change.
    if(!e.cancelable){finish(false);return;}
    e.preventDefault();e.stopImmediatePropagation();updateDrag(t.clientX,t.clientY);
  }
  function touchEnd(e){
    if(touchHold&&touchById(e.changedTouches,touchHold.id))cancelHold();
    if(drag?.mode!=='touch')return;const t=touchById(e.changedTouches,drag.id);if(!t)return;
    if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();
    if(e.type==='touchend')drop(t.clientX,t.clientY);else finish(false);
  }
  list.addEventListener('pointerdown',start,{capture:true,passive:false});
  window.addEventListener('pointermove',move,{capture:true,passive:false});
  window.addEventListener('pointerup',release,{capture:true,passive:false});
  window.addEventListener('pointercancel',release,{capture:true,passive:false});
  // Native touch scrolling is allowed until a stationary long press activates.
  // Do not change touch-action mid-gesture: browsers fix it at pointerdown.
  window.addEventListener('touchstart',touchStart,{capture:true,passive:true});
  window.addEventListener('touchmove',touchMove,{capture:true,passive:false});
  window.addEventListener('touchend',touchEnd,{capture:true,passive:false});
  window.addEventListener('touchcancel',touchEnd,{capture:true,passive:false});
  window.addEventListener('scroll',()=>{if(touchHold)cancelHold();},{capture:true,passive:true});
  list.addEventListener('lostpointercapture',e=>{if(drag?.mode==='pointer'&&drag.id===e.pointerId)finish(false);});
  window.addEventListener('blur',()=>finish(false));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)finish(false);});
  list.addEventListener('contextmenu',e=>{if(e.target.closest?.('.fixture-grip'))e.preventDefault();});
  list.addEventListener('dragstart',e=>{if(e.target.closest?.('.fixture-grip'))e.preventDefault();});
  list.addEventListener('click',e=>{
    const grip=e.target.closest?.('.fixture-grip'), toggle=e.target.closest?.('[data-woso-toggle]'), step=e.target.closest?.('[data-woso-step]');
    if(grip){e.preventDefault();e.stopImmediatePropagation();return;}
    if(toggle){e.preventDefault();e.stopImmediatePropagation();const card=toggle.closest('.game-editor');setExpanded(card,!isExpanded(card));return;}
    if(step){e.preventDefault();e.stopImmediatePropagation();const card=step.closest('.game-editor'),i=indexOf(card);moveMatch(i,i+Number(step.dataset.wosoStep));}
  },true);
  list.addEventListener('keydown',e=>{const grip=e.target.closest?.('.fixture-grip');if(!grip||!['ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();e.stopImmediatePropagation();const i=indexOf(grip.closest('.game-editor')),to=i+(e.key==='ArrowUp'?-1:1);if(moveMatch(i,to))cards()[to]?.querySelector('.fixture-grip')?.focus({preventScroll:true});},true);
  document.addEventListener('keydown',e=>{if((drag||touchHold)&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();finish(false);}},true);
  list.addEventListener('input',e=>{if(e.target.dataset.field==='time'){const b=e.target.closest('.game-editor')?.querySelector('.fixture-match-time bdi');if(b)b.textContent=e.target.value||'—';}});
  // Earlier app.js builds render full cards and do not implement the existing sort button.
  if(legacy){const sort=document.getElementById('fixtureSortGames');sort?.addEventListener('click',()=>{
    const minutes=s=>{const latin=String(s||'').replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632));const m=latin.match(/(\d{1,2})\s*[:：]\s*(\d{2})/);return m&&+m[1]<24&&+m[2]<60?+m[1]*60+ +m[2]:Infinity;};
    const sorted=[...state.matches].sort((a,b)=>minutes(a.time)-minutes(b.time));if(sorted.every((m,i)=>m===state.matches[i]))return;
    rememberOpen();state.matches.splice(0,state.matches.length,...sorted);refreshGames();commitHistory('مرتب‌سازی مسابقات براساس ساعت');announce('مسابقات براساس ساعت مرتب شدند');
  });}
})();

/* National-match globe: 33px instead of 30px, centered in its original 42px slot. */
(() => {
  'use strict';
  function installGlobeSize() {
    if (typeof contain !== 'function' || typeof findFlag !== 'function') return;
    const previousContain = contain;
    contain = function(c, img, x, y, w, h) {
      const national = findFlag('woso-national-matches');
      if (img && national && img.src === national.image && w === 42 && h === 42) {
        const size = 33;
        return previousContain.call(this, c, img, x + (w - size) / 2, y + (h - size) / 2, size, size);
      }
      return previousContain.apply(this, arguments);
    };
    if (typeof queueRender === 'function') queueRender();
  }
  if (document.readyState === 'complete') installGlobeSize();
  else document.addEventListener('DOMContentLoaded', installGlobeSize, {once:true});
})();

/* Fixture-only: club country navigation + fixed-size picker logo previews.
   Keeps the separate national-team tab, original asset selection and shared data intact. */
(() => {
  'use strict';
  // Verified against the current data/teams.json (83 legacy logo records without country).
  // Keep alternative logo IDs: they are different selectable assets, not new teams.
  const byCountry = {
    ES:'barcelona real-madrid tltykh-bylbyw tltykhw-mdryd spnywl tnryfh dpwrtyww-alwz dpwrtyww-lkhrwny ryl-swsydd swy lwnth-bdlwn lwgrwnyw mdryd mdryd-2 wlnsy grnd eybar',
    DE:'bayern-munich ayntrkht-frnkhfwrt shtwtgrt byr-lwrkhwzn frybwrg lypzysh mynz nwrnbrg hmbwrg hwfnhym wrdrbrmn khln',
    'GB-ENG':'liverpool-fc arsnl stwn-wyl stwn-wyl-2 wrtwn brytwn byrmngm ttnhm ttnhm-2 lndn-syty-lywnsz lywrpwl mnchstr-syty mnchstr-ywnytd wst-hm chlsy khrystl-pls',
    FR:'montpellier-fc-logo strsbwrg twlwz synt-mlw flwry lns lw-awr lywn lywn-2 mrsy-2 mwn-plyh nnts prys prysn-jrmn',
    IT:'a-s-rm ath-myln f-sy-khwmw yntr-myln trnn sswlw sswlw-2 fywrntyn ltzyw ltzyw-2 npwly prm khwmw ywntws-2 ywwntws',
    AT:'astry-wyn astry-wyn-2', PT:'bnfykh', CH:'srwt', BE:'lwwn lwwn-2', SE:'hkhn', DK:'khwgh nordsjaelland'
  };
  const legacyCountry = new Map(Object.entries(byCountry).flatMap(([code,ids])=>ids.split(' ').map(id=>[id,code])));
  const logoAliases = new Map(Object.entries({
    'liverpool-fc':'lywrpwl','montpellier-fc-logo':'mwn-plyh','astry-wyn-2':'astry-wyn',
    'stwn-wyl-2':'stwn-wyl','ttnhm-2':'ttnhm','sswlw-2':'sswlw','ltzyw-2':'ltzyw',
    'lwwn-2':'lwwn','lywn-2':'lywn','mdryd-2':'mdryd','ywntws-2':'ywwntws'
  }));
  const names = {ES:'اسپانیا',DE:'آلمان','GB-ENG':'انگلستان',FR:'فرانسه',IT:'ایتالیا',US:'آمریکا',AT:'اتریش',PT:'پرتغال',CH:'سوئیس',BE:'بلژیک',SE:'سوئد',DK:'دانمارک', 'GB-SCT':'اسکاتلند','GB-WLS':'ولز','GB-NIR':'ایرلند شمالی'};
  const knownLeague = {nwsl:'US','usl-super-league':'US'};
  const english = {ES:'Spain',DE:'Germany','GB-ENG':'England',FR:'France',IT:'Italy',US:'United States USA',AT:'Austria',PT:'Portugal',CH:'Switzerland',BE:'Belgium',SE:'Sweden',DK:'Denmark'};
  const countryName = code => {
    if(names[code])return names[code];
    if(code==='unknown')return 'کشور نامشخص';
    try{return new Intl.DisplayNames(['fa'],{type:'region'}).of(code)||code;}catch{return code;}
  };
  function countryOf(item){
    if(legacyCountry.has(item.id))return legacyCountry.get(item.id);
    const code=String(item.country||knownLeague[item.league]||'').trim().toUpperCase();
    if(code==='ENG'||code==='EN')return 'GB-ENG';
    if(code==='USA')return 'US';
    if(code==='GER')return 'DE';
    if(code==='SCO')return 'GB-SCT';
    if(code==='WAL')return 'GB-WLS';
    if(code==='NIR')return 'GB-NIR';
    return /^[A-Z]{2}(?:-[A-Z]{3})?$/.test(code)?code:'unknown';
  }
  const isClub = item => item && item.type!=='country' && !String(item.id).startsWith('country-');
  const collator = new Intl.Collator('fa',{sensitivity:'base'});
  const minClubs = 4;
  function groupClubs(items){
    const countries=new Map();
    for(const item of items.filter(isClub)){
      const code=countryOf(item);
      if(!countries.has(code))countries.set(code,[]);
      countries.get(code).push(item);
    }
    const groups=[],other=[];
    for(const [code,clubs] of countries){
      const distinct=new Set(clubs.map(c=>logoAliases.get(c.id)||c.id)).size;
      if(code==='unknown'||distinct<minClubs)other.push(...clubs);
      else groups.push({id:code,name:countryName(code),clubs});
    }
    groups.sort((a,b)=>collator.compare(a.name,b.name));
    if(other.length)groups.push({id:'other',name:'سایر تیم‌ها',clubs:other});
    return groups;
  }
  function install(){
    const dialog=document.getElementById('assetDialog'), tabs=document.getElementById('fixtureAssetTabs');
    const results=document.getElementById('assetResults'), search=document.getElementById('assetSearch');
    const count=document.getElementById('assetCount');
    if(!dialog||!tabs||!results||!search||!count||typeof renderAssetResults!=='function'||typeof openAsset!=='function')return;
    if(document.getElementById('wosoClubCountries'))return;
    const previousRender=renderAssetResults, previousOpen=openAsset;
    const nav=document.createElement('div');nav.id='wosoClubCountries';nav.hidden=true;
    nav.setAttribute('role','group');nav.setAttribute('aria-label','دسته‌بندی تیم‌ها بر اساس کشور');tabs.after(nav);
    const style=document.createElement('style');style.id='wosoFixturePickerUpdate';
    style.textContent=`
      #wosoClubCountries{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 11px;padding:0 1px 2px}
      #wosoClubCountries[hidden]{display:none!important}
      #wosoClubCountries button{flex:0 0 auto;border:1px solid var(--edge);background:var(--input);color:var(--text);border-radius:8px;padding:6px 9px;min-height:32px;font:inherit;font-size:11px;font-weight:650;white-space:nowrap;line-height:1.45}
      #wosoClubCountries button[aria-pressed="true"]{border-color:var(--violet);color:var(--violet);background:color-mix(in srgb,var(--violet) 12%,var(--panel2))}
      #assetResults.woso-club-groups{display:grid;grid-template-columns:minmax(0,1fr);grid-auto-rows:max-content;align-content:start;gap:12px;overflow-x:hidden}
      #assetResults .woso-club-group{display:grid;grid-template-columns:minmax(0,1fr);gap:7px;min-width:0}
      #assetResults .woso-club-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0;padding:5px 3px 4px;border-bottom:1px solid var(--edge);font-size:12px;line-height:1.5;color:var(--text);font-weight:750}
      #assetResults .woso-club-heading small{font-size:10px;font-weight:500;color:var(--muted)}
      #assetResults .woso-club-result{width:100%;min-width:0;box-sizing:border-box}
      #assetResults .woso-club-result.is-selected{border-color:var(--violet)}
      #assetResults .woso-club-result .result-name{min-width:0;overflow-wrap:anywhere}
      /* The old grid thumb allowed intrinsic image sizing to overflow its tracks.
         A bounded flex container, explicit dimensions and inner padding fit any aspect ratio. */
      #assetDialog #assetResults :is(.woso-club-result,.woso-league-result) .result-thumb{display:flex!important;align-items:center;justify-content:center;flex:0 0 46px;width:46px;height:43px;min-width:46px;max-width:46px;min-height:43px;max-height:43px;padding:4px;box-sizing:border-box;overflow:hidden}
      #assetDialog #assetResults :is(.woso-club-result,.woso-league-result) .result-thumb img{display:block!important;flex:none;width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;max-width:100%!important;max-height:100%!important;object-fit:contain!important;object-position:center!important;transform:none!important}
      #gamesList .fixture-grip{touch-action:pan-y pinch-zoom!important}
      #gamesList .fixture-grip.woso-fixture-hold{border-color:var(--violet);background:color-mix(in srgb,var(--violet) 13%,var(--input))}
      @media(max-width:510px){
        #wosoClubCountries{gap:4px;margin-bottom:9px}
        #wosoClubCountries button{padding:6px 7px;min-height:34px;font-size:10px}
        #assetDialog:has(#wosoClubCountries:not([hidden])) #assetResults{max-height:min(450px,43dvh)}
        #assetDialog #assetResults :is(.woso-club-result,.woso-league-result) .result-thumb{flex-basis:41px;width:41px;height:39px;min-width:41px;max-width:41px;min-height:39px;max-height:39px;padding:3px}
      }
    `;
    document.head.append(style);
    let selected='all', lastGroup=[];
    const normalize=value=>typeof normalizeTeamQuery==='function'?normalizeTeamQuery(value):String(value??'').toLocaleLowerCase('fa').trim();
    const compact=value=>normalize(value).replace(/\s+/g,'');
    const matches=(item,q)=>{
      if(!q)return true;
      const code=countryOf(item),terms=[item.name,item.id,item.nameEn,item.english,countryName(code),english[code],...(Array.isArray(item.aliases)?item.aliases:[])];
      return terms.some(t=>normalize(t).includes(q)||compact(t).includes(compact(q)));
    };
    const teamKind=()=>['leftTeam','rightTeam'].includes(pickContext?.kind);
    function updateNav(groups){
      const options=[{id:'all',name:'همه تیم‌ها'},...groups];
      if(!options.some(x=>x.id===selected))selected='all';
      const signature=JSON.stringify(options.map(x=>[x.id,x.name]));
      if(nav.dataset.signature!==signature){
        nav.replaceChildren();
        for(const option of options){const btn=document.createElement('button');btn.type='button';btn.dataset.clubCountry=option.id;btn.textContent=option.name;nav.append(btn);}
        nav.dataset.signature=signature;
      }
      for(const btn of nav.querySelectorAll('button'))btn.setAttribute('aria-pressed',String(btn.dataset.clubCountry===selected));
    }
    function teamButton(item,query){
      const current=state.matches[pickContext.index]?.[pickContext.kind];
      const button=document.createElement('button');button.type='button';button.className='asset-result woso-club-result';button.dataset.assetId=item.id;
      if(item.id===current){button.classList.add('is-selected');button.setAttribute('aria-current','true');}
      const thumb=document.createElement('span');thumb.className='result-thumb';
      const img=document.createElement('img');img.loading='lazy';img.decoding='async';img.src=item.image;img.alt='';img.draggable=false;thumb.append(img);
      const name=document.createElement('span');name.className='result-name';name.textContent=item.name;
      const meta=document.createElement('span');meta.className='result-meta';
      if(item.id===current)meta.textContent='✓';
      else if(countryOf(item)==='unknown')meta.textContent='';
      else if(selected==='other'||(selected==='all'&&query))meta.textContent=countryName(countryOf(item));
      else if(!query&&typeof SUGGESTED_TEAM_IDS!=='undefined'&&SUGGESTED_TEAM_IDS.includes(item.id))meta.textContent='پیشنهادی';
      button.append(thumb,name,meta);return button;
    }
    function renderClubs(group,query){
      lastGroup=group;const groups=groupClubs(group);updateNav(groups);nav.hidden=false;
      results.classList.add('woso-club-groups');results.classList.remove('pattern-grid');dialog.classList.remove('pattern-dialog');
      const q=normalize(query),fragment=document.createDocumentFragment();let total=0;
      for(const category of groups){
        if(selected!=='all'&&selected!==category.id)continue;
        const clubs=category.clubs.filter(x=>matches(x,q)).sort((a,b)=>{
          if(q){const rank=x=>normalize(x.name).startsWith(q)?0:normalize(x.name).split(' ').some(w=>w.startsWith(q))?1:2;return rank(a)-rank(b)||collator.compare(a.name,b.name);}
          return collator.compare(a.name,b.name);
        });
        if(!clubs.length)continue;
        total+=clubs.length;const section=document.createElement('section');section.className='woso-club-group';
        const heading=document.createElement('h3');heading.className='woso-club-heading';heading.textContent=category.name;
        const small=document.createElement('small');small.textContent=clubs.length.toLocaleString('fa-IR')+' مورد';heading.append(small);section.append(heading);
        for(const item of clubs){const b=teamButton(item,q);if(category.id==='other'&&item.id!==state.matches[pickContext.index]?.[pickContext.kind])b.querySelector('.result-meta').textContent=countryOf(item)==='unknown'?'':countryName(countryOf(item));section.append(b);}
        fragment.append(section);
      }
      if(!total){const p=document.createElement('p');p.className='empty-results';p.textContent='موردی یافت نشد.';fragment.append(p);}
      count.textContent=total.toLocaleString('fa-IR')+' مورد';results.replaceChildren(fragment);
    }
    renderAssetResults=function(group,query){
      // Let the existing country-tab adapter set its private selected-tab state first.
      const value=previousRender.apply(this,arguments);
      const clubsTab=teamKind()&&tabs.querySelector('[data-fixture-asset-tab="teams"]')?.getAttribute('aria-pressed')==='true';
      if(clubsTab&&Array.isArray(group))renderClubs(group,query);
      else{
        nav.hidden=true;results.classList.remove('woso-club-groups');
        if(pickContext?.kind==='flag'){
          const leagueIds=new Set(group.filter(x=>x.type==='league').map(x=>x.id));
          for(const row of results.querySelectorAll('[data-asset-id]'))if(leagueIds.has(row.dataset.assetId))row.classList.add('woso-league-result');
        }
      }
      return value;
    };
    openAsset=function(){selected='all';return previousOpen.apply(this,arguments);};
    // Typing searches the whole club bank by default, even from a country filter.
    search.addEventListener('input',()=>{selected='all';results.scrollTop=0;},true);
    nav.addEventListener('click',e=>{
      const btn=e.target.closest('[data-club-country]');if(!btn||nav.hidden||!teamKind())return;
      selected=btn.dataset.clubCountry;renderClubs(lastGroup,search.value);results.scrollTop=0;
    });
    tabs.addEventListener('click',e=>{if(e.target.closest('[data-fixture-asset-tab]'))selected='all';},true);
    if(dialog.open&&Array.isArray(typeof teams==='undefined'?null:teams))renderAssetResults(teamKind()?teams:pickContext?.kind==='flag'?flags:patterns,search.value);
  }
  if(document.readyState==='complete')install();else document.addEventListener('DOMContentLoaded',install,{once:true});
})();
