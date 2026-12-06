/* WoSoCenter fixture editor: pointer sorting, FLIP motion and compact team cards.
   Uses the editor's existing state, history, persistence and canvas render APIs. */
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
  let drag = null, landing = null;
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
      const grip=card.querySelector('.fixture-grip'); if(grip) { grip.draggable=false; grip.style.touchAction='none'; }
    }
  }
  refreshGames = function(...args) {
    if(drag) finish(false);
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
    // Use layout coordinates, not animated rectangles, so displaced cards cannot oscillate.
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
  function start(e) {
    const grip=e.target.closest?.('.fixture-grip'); if(!grip||!list.contains(grip)||!e.isPrimary||e.button!==0||drag||cards().length<2) return;
    const card=grip.closest('.game-editor'), head=card?.querySelector('.fixture-match-head'); if(!card||!head)return;
    e.preventDefault();e.stopImmediatePropagation(); cleanLanding();stopMotion();
    const rect=card.getBoundingClientRect(),hr=head.getBoundingClientRect(),ghost=card.cloneNode(false);
    ghost.removeAttribute('id');ghost.removeAttribute('data-index');ghost.classList.remove('game-editor','fixture-expanded','fixture-drag-source');ghost.classList.add('woso-fixture-float');ghost.setAttribute('aria-hidden','true');ghost.inert=true;
    const clone=head.cloneNode(true);clone.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));ghost.append(clone);ghost.style.width=`${rect.width}px`;document.body.append(ghost);
    // The pointer remains over the same point of the card throughout the gesture.
    drag={id:e.pointerId,card,ghost,from:indexOf(card),original:cards(),x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,dx:e.clientX-rect.left,dy:e.clientY-rect.top,height:hr.height+2,moved:false,dirty:false,scroll:scrollTarget(),frame:0};
    positionGhost(drag);card.classList.add('woso-fixture-placeholder');list.classList.add('woso-reordering');
    try{list.setPointerCapture(e.pointerId);}catch{} announce('حالت جابجایی فعال شد'); drag.frame=requestAnimationFrame(tick);
  }
  function move(e){if(!drag||e.pointerId!==drag.id)return;e.preventDefault();e.stopImmediatePropagation();drag.x=e.clientX;drag.y=e.clientY;drag.dirty=true;if(Math.hypot(drag.x-drag.startX,drag.y-drag.startY)>4)drag.moved=true;}
  function finish(commit) {
    if(!drag)return;const d=drag;drag=null;cancelAnimationFrame(d.frame); stopMotion();
    const to=cards().indexOf(d.card); if(!commit||!d.moved||to<0){for(const c of d.original)if(c.parentElement===list)list.append(c);}
    list.classList.remove('woso-reordering');d.card.classList.remove('woso-fixture-placeholder');
    try{if(list.hasPointerCapture(d.id))list.releasePointerCapture(d.id);}catch{}
    const changed=commit&&d.moved&&to>=0&&moveMatch(d.from,to);
    const target=changed?cards()[to]:d.card;
    if(!target?.isConnected||reduced()||!d.ghost.animate){d.ghost.remove();return;}
    const r=target.getBoundingClientRect(),end=`translate3d(${r.left}px,${r.top}px,0)`;
    if(!commit){d.ghost.remove();return;}
    target.classList.add('woso-fixture-landing'); const anim=d.ghost.animate([{transform:d.ghost.style.transform},{transform:end}],{duration:155,easing:'cubic-bezier(.2,.8,.2,1)',fill:'forwards'});
    landing={ghost:d.ghost,target,animation:anim};anim.onfinish=()=>{if(landing?.animation===anim)cleanLanding();};
  }
  function release(e){if(!drag||e.pointerId!==drag.id)return;e.preventDefault();e.stopImmediatePropagation();if(e.type==='pointerup'){drag.x=e.clientX;drag.y=e.clientY;if(Math.hypot(drag.x-drag.startX,drag.y-drag.startY)>4)drag.moved=true;positionGhost(drag);if(drag.moved)place(drag);finish(true);}else finish(false);}
  list.addEventListener('pointerdown',start,{capture:true,passive:false});
  window.addEventListener('pointermove',move,{capture:true,passive:false});
  window.addEventListener('pointerup',release,{capture:true,passive:false});
  window.addEventListener('pointercancel',release,{capture:true,passive:false});
  list.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)finish(false);});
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
  document.addEventListener('keydown',e=>{if(drag&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();finish(false);}},true);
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
  // Run after the existing countries extension has installed its 30px sizing rule.
  if (document.readyState === 'complete') installGlobeSize();
  else document.addEventListener('DOMContentLoaded', installGlobeSize, {once:true});
})();
