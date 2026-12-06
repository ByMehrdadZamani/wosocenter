/* WoSoCenter smart fixture import v2.0 — auto-fetch on opening, compact selectable cards. */
(() => {
  'use strict';
  const ENDPOINT = 'https://wosocenter-standings.mr-mehrdadzamani1382.workers.dev/api/fixtures';
  const LEAGUES = {
    ligaf: ['لیگا اف اسپانیا','liga-af-spain'],
    wsl: ['WSL انگلستان','wsl-england'],
    premiereligue: ['پریمیر لیگ فرانسه','premiere-league-france'],
    uwcl: ['لیگ قهرمانان اروپا','champions-league-europe'],
    uslsuperleague: ['سوپرلیگ آمریکا','usl-super-league-usa']
  };
  // Explicit aliases for the existing Persian logo catalogue. No fuzzy guesses.
  const ALIASES = {
    'barcelona':'barcelona','real madrid':'real-madrid','atletico madrid':'tltykhw-mdryd',
    'madrid cff':'mdryd','athletic club':'tltykh-bylbyw','athletic bilbao':'tltykh-bylbyw',
    'espanyol':'spnywl','cd tenerife':'tnryfh','tenerife':'tnryfh','real sociedad':'ryl-swsydd',
    'eibar':'eybar','deportivo':'dpwrtyww-lkhrwny','deportivo la coruna':'dpwrtyww-lkhrwny',
    'granada':'grnd','dux logrono':'lwgrwnyw','logrono':'lwgrwnyw','sevilla':'swy',
    'alaves':'dpwrtyww-alwz','deportivo alaves':'dpwrtyww-alwz','badalona':'lwnth-bdlwn',
    'fc badalona':'lwnth-bdlwn','levante badalona':'lwnth-bdlwn','valencia':'wlnsy',
    'arsenal':'arsnl','aston villa':'stwn-wyl','chelsea':'chlsy','everton':'wrtwn',
    'brighton':'brytwn','brighton hove albion':'brytwn','liverpool':'lywrpwl',
    'manchester city':'mnchstr-syty','man city':'mnchstr-syty',
    'manchester united':'mnchstr-ywnytd','man united':'mnchstr-ywnytd',
    'tottenham':'ttnhm','tottenham hotspur':'ttnhm','west ham':'wst-hm',
    'west ham united':'wst-hm','london city lionesses':'lndn-syty-lywnsz',
    'crystal palace':'khrystl-pls','birmingham city':'byrmngm','birmingham':'byrmngm',
    'lyon':'lywn','ol lyonnes':'lywn','olympique lyonnais':'lywn',
    'paris saint germain':'prysn-jrmn','psg':'prysn-jrmn','paris fc':'prys',
    'fleury':'flwry','fc fleury 91':'flwry','fleury 91':'flwry','nantes':'nnts',
    'le havre':'lw-awr','montpellier':'mwn-plyh','strasbourg':'strsbwrg',
    'marseille':'mrsy-2','olympique marseille':'mrsy-2','lens':'lns',
    'saint malo':'synt-mlw','toulouse':'twlwz','bayern munich':'bayern-munich',
    'eintracht frankfurt':'ayntrkht-frnkhfwrt','benfica':'bnfykh','roma':'a-s-rm',
    'as roma':'a-s-rm','juventus':'ywwntws','inter milan':'yntr-myln',
    'ac milan':'ath-myln','servette':'srwt','hacken':'hkhn','oh leuven':'lwwn',
    'leuven':'lwwn','koge':'khwgh','nordsjaelland':'nordsjaelland',
    'austria wien':'astry-wyn','austria vienna':'astry-wyn'
  };
  const normalize = s => String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
    .replace(/[^a-z0-9]+/g,' ').replace(/\b(soccer|women|womens|ladies|femenino|femenina|feminines|feminine)\b/g,' ')
    .replace(/\s+/g,' ').trim();
  const variants = s => { const n=normalize(s);return [n,n.replace(/\b(fc|cf|sc|afc|wfc)\b/g,' ').replace(/\s+/g,' ').trim()]; };
  function resolveTeam(team, catalogue) {
    const keys=[...variants(team?.id),...variants(team?.name)].filter(Boolean);
    const candidates=new Set();
    for(const k of keys) {
      if(ALIASES[k]&&catalogue.some(t=>t.id===ALIASES[k]))candidates.add(ALIASES[k]);
      for(const t of catalogue)if([...variants(t.id),...variants(t.nameEn)].filter(Boolean).includes(k))candidates.add(t.id);
    }
    return candidates.size===1?[...candidates][0]:'';
  }
  const iranDay = now => {
    const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(x=>[x.type,x.value]));
    return p.year+'-'+p.month+'-'+p.day;
  };
  const offsetDay = (date, offset) => {const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+offset);return d.toISOString().slice(0,10);};
  const dateLabel = day => {
    const p=Object.fromEntries(new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-arabext',{timeZone:'Asia/Tehran',weekday:'long',day:'numeric',month:'long'}).formatToParts(new Date(day+'T12:00:00Z')).map(x=>[x.type,x.value]));
    return {weekDay:p.weekday,monthDay:p.day+' '+p.month};
  };
  const timeLabel = time => {
    if(!time||!Number.isFinite(Date.parse(time)))return '';
    return new Intl.DateTimeFormat('fa-IR',{timeZone:'Asia/Tehran',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(time));
  };
  const el=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n;};
  const fa=n=>Number(n).toLocaleString('fa-IR');

  function install(){
    const opener=document.getElementById('smartFixtureOpen'),dialog=document.getElementById('smartFixtureDialog');
    if(!opener||!dialog||typeof project==='undefined'||typeof displayPage!=='function')return;
    const date=document.getElementById('smartFixtureDate');
    const status=document.getElementById('smartFixtureStatus'),results=document.getElementById('smartFixtureResults');
    const loading=document.getElementById('smartFixtureLoading'),progress=document.getElementById('smartFixtureProgress');
    const progressText=document.getElementById('smartFixtureProgressText'),retry=document.getElementById('smartFixtureRetry');
    const applyButton=document.getElementById('smartFixtureApply'),summary=document.getElementById('smartFixtureSummary');
    const selectAll=document.getElementById('smartFixtureSelectAll');
    const allLeagues=Object.keys(LEAGUES);
    let rows=[],resultDate='',generation=0,controller=null,busy=false,failed=[];
    const cardViews=new Map();
    const say=(value,error=false)=>{status.textContent=value;status.dataset.error=String(error);};
    const selected=()=>rows.filter(r=>r.selected);
    const eligible=r=>r.left&&r.right&&r.left!==r.right&&r.time;
    const clockIcon='<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
    const editIcon='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5 4 4M4 20l5-1 11-11a2.8 2.8 0 0 0-4-4L5 15z"/></svg>';
    const asciiTime=s=>String(s||'').replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776)).replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632));

    function updateSummary(){
      const picks=selected(),pending=picks.filter(r=>!eligible(r)).length,needed=Math.ceil(picks.length/MAX_GAMES);
      summary.textContent=picks.length?fa(picks.length)+' بازی انتخاب شد · '+fa(needed)+' صفحه جدید'+(pending?' · '+fa(pending)+' نیازمند تکمیل':''):'۰ بازی انتخاب شده';
      applyButton.disabled=busy||!picks.length||pending>0||project.pages.length+needed>40;
      selectAll.disabled=busy||!rows.length;
      selectAll.textContent=rows.length&&rows.every(r=>r.selected)?'لغو همه':'انتخاب همه';
      if(picks.length&&project.pages.length+needed>40)summary.textContent+=' · از سقف ۴۰ صفحه بیشتر است.';
    }
    function imageBadge(parent,asset,fallback){
      if(!asset?.image){parent.textContent=fallback;return;}
      const img=el('img');img.src=asset.image;img.alt='';img.loading='lazy';img.decoding='async';img.draggable=false;
      img.addEventListener('error',()=>{parent.textContent=fallback;},{once:true});parent.append(img);
    }
    function teamView(id,upstream){
      const team=teams.find(t=>t.id===id);
      const wrap=el('span','smart-team'),logo=el('span','smart-team-logo'),name=el('bdi','smart-team-name',team?.name||upstream?.name||'تیم نامشخص');
      name.dir='auto';name.title=name.textContent;
      imageBadge(logo,team,'⚽');wrap.append(logo,name);return wrap;
    }
    function teamPicker(row,side,team,onChange){
      const wrap=el('label','smart-team-select'),caption=el('span','',team?.name||'تیم نامشخص'),select=el('select');
      caption.dir='auto';select.setAttribute('aria-label','لوگوی '+caption.textContent);
      const empty=el('option','','لوگو را انتخاب کنید');empty.value='';select.append(empty);
      for(const t of [...teams].sort((a,b)=>a.name.localeCompare(b.name,'fa'))){const o=el('option','',t.name);o.value=t.id;select.append(o);}
      select.value=row[side];select.addEventListener('change',()=>{row[side]=select.value;onChange();});
      wrap.append(caption,select);return wrap;
    }
    function renderCard(row,index){
      const item=el('article','smart-result'),button=el('button','smart-card-select'),check=el('span','smart-check');
      button.type='button';check.setAttribute('aria-hidden','true');
      const meta=el('span','smart-card-meta'),number=el('span','smart-match-number','مسابقه '+fa(index+1));
      const league=el('span','smart-league-label'),leagueAsset=flags.find(f=>f.id===LEAGUES[row.league][1]);
      if(leagueAsset?.image){const img=el('img');img.src=leagueAsset.image;img.alt='';img.loading='lazy';league.append(img);}
      const leagueName=el('bdi','',LEAGUES[row.league][0]);leagueName.title=leagueName.textContent;league.append(leagueName);
      const time=el('span','smart-time'),timeText=el('bdi');time.innerHTML=clockIcon;time.append(timeText);
      meta.append(number,league,time);
      const pair=el('span','smart-teams');
      button.append(check,meta,pair);
      const edit=el('button','smart-card-edit');edit.type='button';edit.innerHTML=editIcon;
      edit.setAttribute('aria-label','اصلاح لوگو یا ساعت مسابقه '+fa(index+1));
      edit.title='اصلاح لوگو یا ساعت';
      const panel=el('div','smart-edit-panel');panel.id='smart-fixture-edit-'+index;
      edit.setAttribute('aria-controls',panel.id);
      panel.hidden=!row.editing;
      const hint=el('p','smart-edit-hint','در صورت نیاز، لوگو یا ساعت (به وقت ایران) را اصلاح کنید.');
      const selectors=el('div','smart-pair');
      const timeWrap=el('label','smart-time-edit','ساعت (به وقت ایران)');
      const field=el('input');field.type='time';field.value=asciiTime(row.time);
      timeWrap.append(field);
      let lastLeft=null,lastRight=null;
      function syncCard(){
        item.dataset.selected=String(row.selected);item.dataset.incomplete=String(!eligible(row));
        button.setAttribute('aria-pressed',String(row.selected));
        button.setAttribute('aria-label',(row.selected?'لغو انتخاب ':'انتخاب ')+(teams.find(t=>t.id===row.left)?.name||row.home?.name||'تیم اول')+' مقابل '+(teams.find(t=>t.id===row.right)?.name||row.away?.name||'تیم دوم')+'، '+(row.time||'ساعت نامشخص'));
        check.textContent=row.selected?'✓':'';
        timeText.textContent=row.time||'نامشخص';
        if(lastLeft!==row.left||lastRight!==row.right){
          pair.replaceChildren(teamView(row.left,row.home),el('span','smart-vs','VS'),teamView(row.right,row.away));
          lastLeft=row.left;lastRight=row.right;
        }
        edit.setAttribute('aria-expanded',String(Boolean(row.editing)));
        panel.hidden=!row.editing;
      }
      function change(){syncCard();updateSummary();}
      function setEditing(value){
        row.editing=Boolean(value);panel.hidden=!row.editing;edit.setAttribute('aria-expanded',String(row.editing));
        if(row.editing&&!selectors.children.length){
          selectors.append(teamPicker(row,'left',row.home,change),teamPicker(row,'right',row.away,change));
        }
      }
      panel.append(hint,selectors,timeWrap);
      field.addEventListener('input',()=>{row.time=field.value.replace(/d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[+d]);change();});
      button.addEventListener('click',()=>{
        row.selected=!row.selected;
        if(row.selected&&!eligible(row))setEditing(true);
        // Keep the user's existing manual correction open if they deliberately edited it.
        change();
      });
      edit.addEventListener('click',()=>setEditing(!row.editing));
      item.append(button,edit,panel);syncCard();
      if(row.editing)setEditing(true);
      cardViews.set(row,{sync:syncCard,setEditing});
      return item;
    }
    function renderRows(){
      cardViews.clear();results.replaceChildren();
      for(const [index,row] of rows.entries())results.append(renderCard(row,index));
      if(!rows.length){
        const empty=el('div','smart-empty'),symbol=el('span','smart-empty-symbol','◇');
        empty.append(symbol,el('strong','',failed.length===allLeagues.length?'دریافت بازی‌ها ناموفق بود':'مسابقه‌ای پیدا نشد'),el('span','',failed.length?'در صورت نیاز، روی «تلاش مجدد» بزنید.':'در این تاریخ، مسابقه‌ای در پاسخ لیگ‌های تحت پوشش وجود ندارد.'));
        results.append(empty);
      }
      updateSummary();
    }
    function setBusy(value){
      busy=value;loading.hidden=!value;results.hidden=value;retry.hidden=true;
      updateSummary();
    }
    function invalidate(clear=true){
      generation++;controller?.abort();controller=null;
      busy=false;loading.hidden=true;results.hidden=false;retry.hidden=true;
      if(clear){rows=[];resultDate='';failed=[];cardViews.clear();results.replaceChildren();}
      updateSummary();say('');
    }
    function open(){
      if(!teams.length||!flags.length){message('بانک لوگوها هنوز بارگذاری نشده است؛ کمی صبر کنید.','warning');return;}
      if(dialog.open)return;
      const today=iranDay(new Date());date.replaceChildren();
      for(const offset of [-1,0,1]){
        const day=offsetDay(today,offset),p=dateLabel(day);
        const option=el('option','',({[-1]:'دیروز',[0]:'امروز',[1]:'فردا'})[offset]+' · '+p.weekDay+' '+p.monthDay);
        option.value=day;date.append(option);
      }
      date.value=today;dialog.showModal();
      void fetchFixtures(allLeagues,false);
    }
    async function fetchFixtures(keys=allLeagues,preserve=false){
      const previous=preserve?rows.slice():[];
      invalidate(!preserve);
      const token=generation,currentDate=date.value;controller=new AbortController();const mainSignal=controller.signal;
      setBusy(true);say('دریافت از '+fa(keys.length)+' رقابت…');
      progress.max=keys.length;progress.value=0;progressText.textContent='۰ از '+fa(keys.length)+' لیگ';
      const next=[],errors=[];
      let cursor=0,finished=0;
      // Only two simultaneous Worker requests; the Worker also caches upstream data.
      // Avoid firing every provider request at once on a quota-limited API key.
      async function runQueue(){
        while(cursor<keys.length&&token===generation&&!mainSignal.aborted){
          const league=keys[cursor++],url=new URL(ENDPOINT);
          url.searchParams.set('league',league);url.searchParams.set('date',currentDate);
          const timeout=new AbortController(),abort=()=>timeout.abort();
          mainSignal.addEventListener('abort',abort,{once:true});const timer=setTimeout(abort,28000);
          try{
            const r=await fetch(url,{method:'GET',mode:'cors',credentials:'omit',cache:'no-store',signal:timeout.signal});const data=await r.json();
            if(token!==generation)return;
            if(!r.ok||data?.success!==true||!Array.isArray(data.matches)||data.league!==league||data.date!==currentDate)throw Error(data?.errorCode||'FETCH_ERROR');
            for(const m of data.matches){
              if(!m||typeof m.id!=='string'||m.league!==league||!m.homeTeam||!m.awayTeam)continue;
              const left=resolveTeam(m.homeTeam,teams),right=resolveTeam(m.awayTeam,teams),time=timeLabel(m.startTime);
              next.push({id:m.id,league,left,right,time,sortTime:typeof m.startTime==='string'&&Number.isFinite(Date.parse(m.startTime))?m.startTime:'9999',home:m.homeTeam,away:m.awayTeam,selected:false,editing:false});
            }
          }catch(e){
            if(token!==generation)return;
            errors.push({league,reason:e?.message==='RATE_OR_QUOTA_LIMIT'?'سقف API':e?.name==='AbortError'?'اتمام زمان':'خطای دریافت'});
          }finally{
            clearTimeout(timer);mainSignal.removeEventListener('abort',abort);
            if(token===generation){finished++;progress.value=finished;progressText.textContent=fa(finished)+' از '+fa(keys.length)+' لیگ بررسی شد';}
          }
        }
      }
      await Promise.all(Array.from({length:Math.min(2,keys.length)},runQueue));
      if(token!==generation)return;
      const previousMap=new Map(previous.map(r=>[r.league+'|'+r.id,r]));
      rows=[...new Map([...previous,...next.map(r=>previousMap.get(r.league+'|'+r.id)||r)].map(r=>[r.league+'|'+r.id,r])).values()]
        .sort((a,b)=>a.sortTime.localeCompare(b.sortTime)||a.id.localeCompare(b.id));
      resultDate=currentDate;controller=null;failed=errors;setBusy(false);renderRows();
      const incomplete=rows.filter(r=>!eligible(r)).length;
      const count=fa(rows.length)+' مسابقه';
      let msg=rows.length?count+' · برای انتخاب روی کارت بزنید':'۰ مسابقه دریافت شد';
      if(incomplete)msg+=' · '+fa(incomplete)+' نیازمند تکمیل';
      if(errors.length){msg+=' · '+fa(errors.length)+' لیگ ناموفق';status.title=errors.map(e=>LEAGUES[e.league][0]+' ('+e.reason+')').join('، ');retry.hidden=false;retry.title=status.title;}
      else {status.title='';retry.title='';}
      say(msg,errors.length>0);
    }
    function createPages(){
      const picks=selected();if(busy||!picks.length||picks.some(r=>!eligible(r))||!resultDate)return;
      const count=Math.ceil(picks.length/MAX_GAMES);if(project.pages.length+count>40){updateSummary();return;}
      const base=clone(state),style=base.matches[0]||DEFAULT_MATCH;
      const dateParts=dateLabel(resultDate);
      const formatted=picks.map(r=>{
        const m={...style,flag:LEAGUES[r.league][1],league:LEAGUES[r.league][0],leftTeam:r.left,rightTeam:r.right,time:r.time,leftBgInitialized:true,rightBgInitialized:true};
        for(const [side,id] of [['left',r.left],['right',r.right]])if(!m[side+'BgLocked'])m[side+'Bg']=teamLogoPaletteColor(id,m[side+'Bg']);
        return cleanMatch(m);
      });
      const newPages=[];
      for(let i=0;i<formatted.length;i+=MAX_GAMES){
        const data=cleanState({...clone(base),...dateParts,fixtureAutoDate:false,matches:formatted.slice(i,i+MAX_GAMES)});
        newPages.push({id:nextPageId(),title:'هوشمند '+dateParts.monthDay+' · '+fa(newPages.length+1),data});
      }
      project.pages.push(...newPages);project.activePageId=newPages[0].id;
      displayPage();commitHistory('ساخت '+fa(newPages.length)+' صفحه از برنامه مسابقات');
      dialog.close();message(fa(newPages.length)+' صفحه جدید ساخته شد؛ صفحات قبلی حفظ شدند.');
    }
    opener.addEventListener('click',open);
    document.getElementById('smartFixtureClose').addEventListener('click',()=>dialog.close());
    date.addEventListener('change',()=>{if(dialog.open)void fetchFixtures(allLeagues,false);});
    dialog.addEventListener('close',()=>{if(!dialog.open)invalidate();});
    retry.addEventListener('click',()=>{if(!busy&&failed.length)void fetchFixtures(failed.map(e=>e.league),true);});
    selectAll.addEventListener('click',()=>{
      const all=rows.every(r=>r.selected);
      rows.forEach(r=>{r.selected=!all;const view=cardViews.get(r);if(r.selected&&!eligible(r))view?.setEditing(true);view?.sync();});
      updateSummary();
    });
    applyButton.addEventListener('click',createPages);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
