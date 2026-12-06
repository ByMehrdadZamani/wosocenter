/* WoSoCenter smart fixture import v1.0 — opt-in, no reload, no secrets. */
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
    const date=document.getElementById('smartFixtureDate'), leagueBox=document.getElementById('smartFixtureLeagues');
    const status=document.getElementById('smartFixtureStatus'), results=document.getElementById('smartFixtureResults');
    const fetchButton=document.getElementById('smartFixtureFetch'), applyButton=document.getElementById('smartFixtureApply');
    const summary=document.getElementById('smartFixtureSummary'), selectAll=document.getElementById('smartFixtureSelectAll');
    let rows=[],resultDate='',generation=0,controller=null,busy=false;
    for(const [key,[name]] of Object.entries(LEAGUES)){
      const label=el('label','smart-league'),input=el('input');input.type='checkbox';input.value=key;input.checked=key==='ligaf';
      label.append(input,el('span','',name));leagueBox.append(label);
    }
    const say=(value,error=false)=>{status.textContent=value;status.dataset.error=String(error);};
    const selected=()=>rows.filter(r=>r.selected);
    const eligible=r=>r.left&&r.right&&r.left!==r.right&&r.time;
    function updateSummary(){
      const picks=selected(),pending=picks.filter(r=>!eligible(r)).length,needed=Math.ceil(picks.length/MAX_GAMES);
      summary.textContent=picks.length?fa(picks.length)+' بازی انتخاب شده · '+fa(needed)+' صفحه جدید'+(pending?' · '+fa(pending)+' نیازمند تکمیل':''):'مسابقه‌ای انتخاب نشده است.';
      applyButton.disabled=busy||!picks.length||pending>0||project.pages.length+needed>40;
      selectAll.disabled=busy||!rows.length;
      if(picks.length&&project.pages.length+needed>40)summary.textContent+=' · از سقف ۴۰ صفحه بیشتر است.';
    }
    function teamPicker(row,side,team){
      const wrap=el('label','smart-team-select'),caption=el('span','',team?.name||'تیم نامشخص'),select=el('select');
      caption.dir='auto';select.setAttribute('aria-label','لوگوی '+caption.textContent);
      const empty=el('option','','لوگو را انتخاب کنید');empty.value='';select.append(empty);
      for(const t of [...teams].sort((a,b)=>a.name.localeCompare(b.name,'fa'))){const o=el('option','',t.name);o.value=t.id;select.append(o);}
      select.value=row[side];select.addEventListener('change',()=>{row[side]=select.value;updateSummary();});
      wrap.append(caption,select);return wrap;
    }
    function renderRows(){
      results.replaceChildren();
      for(const row of rows){
        const item=el('article','smart-result'),head=el('label','smart-result-head'),check=el('input');check.type='checkbox';check.checked=row.selected;
        check.addEventListener('change',()=>{row.selected=check.checked;updateSummary();});
        const label=el('strong','',LEAGUES[row.league][0]),time=el('span','smart-time',row.time||'ساعت اعلام نشده');
        head.append(check,label,time);
        const pair=el('div','smart-pair');pair.append(teamPicker(row,'left',row.home),teamPicker(row,'right',row.away));
        item.append(head,pair);
        if(!row.time){const warning=el('label','smart-time-edit','ساعت (به وقت ایران)');const field=el('input');field.type='time';field.addEventListener('input',()=>{row.time=field.value.replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[+d]);updateSummary();});warning.append(field);item.append(warning);}
        results.append(item);
      }
      updateSummary();
    }
    function invalidate(){
      generation++;controller?.abort();controller=null;busy=false;rows=[];resultDate='';results.replaceChildren();fetchButton.disabled=false;updateSummary();say('لیگ و تاریخ را انتخاب کنید، سپس دریافت مسابقات را بزنید.');
    }
    function open(){
      if(!teams.length||!flags.length){message('بانک لوگوها هنوز بارگذاری نشده است؛ کمی صبر کنید.','warning');return;}
      invalidate();
      const today=iranDay(new Date());date.replaceChildren();
      for(const offset of [-1,0,1]){const day=offsetDay(today,offset),p=dateLabel(day);const option=el('option','',({[-1]:'دیروز',[0]:'امروز',[1]:'فردا'})[offset]+' · '+p.weekDay+' '+p.monthDay);option.value=day;date.append(option);}
      date.value=today;dialog.showModal();
    }
    async function fetchFixtures(){
      const keys=[...leagueBox.querySelectorAll('input:checked')].map(n=>n.value);
      if(!keys.length){say('حداقل یک لیگ را انتخاب کنید.',true);return;}
      invalidate();
      const token=generation,currentDate=date.value;controller=new AbortController();const mainSignal=controller.signal;
      busy=true;fetchButton.disabled=true;updateSummary();const next=[],errors=[];
      for(let i=0;i<keys.length;i++){
        if(token!==generation)return;
        const league=keys[i],url=new URL(ENDPOINT);url.searchParams.set('league',league);url.searchParams.set('date',currentDate);
        say('در حال دریافت '+LEAGUES[league][0]+' ('+fa(i+1)+' از '+fa(keys.length)+')…');
        const timeout=new AbortController();const abort=()=>timeout.abort();mainSignal.addEventListener('abort',abort,{once:true});const timer=setTimeout(abort,28000);
        try{
          const r=await fetch(url,{method:'GET',mode:'cors',credentials:'omit',cache:'no-store',signal:timeout.signal});const data=await r.json();
          if(!r.ok||data?.success!==true||!Array.isArray(data.matches)||data.league!==league||data.date!==currentDate)throw Error(data?.errorCode||'FETCH_ERROR');
          for(const m of data.matches){
            if(!m||typeof m.id!=='string'||m.league!==league||!m.homeTeam||!m.awayTeam)continue;
            const left=resolveTeam(m.homeTeam,teams),right=resolveTeam(m.awayTeam,teams),time=timeLabel(m.startTime);
            next.push({id:m.id,league,left,right,time,sortTime:m.startTime||'9999',home:m.homeTeam,away:m.awayTeam,selected:Boolean(left&&right&&left!==right&&time)});
          }
        }catch(e){if(token!==generation)return;errors.push(LEAGUES[league][0]+' ('+(e?.message==='RATE_OR_QUOTA_LIMIT'?'سقف API':e?.name==='AbortError'?'اتمام زمان':'خطای دریافت')+')');}
        finally{clearTimeout(timer);mainSignal.removeEventListener('abort',abort);}
      }
      if(token!==generation)return;
      rows=[...new Map(next.map(r=>[r.league+'|'+r.id,r])).values()].sort((a,b)=>a.sortTime.localeCompare(b.sortTime)||a.id.localeCompare(b.id));
      resultDate=currentDate;busy=false;controller=null;fetchButton.disabled=false;renderRows();
      const msg=rows.length?fa(rows.length)+' مسابقه دریافت شد. لوگوهای نامشخص را دستی انتخاب کنید.':'مسابقه‌ای برای لیگ‌ها و تاریخ انتخابی در پاسخ سرویس پیدا نشد.';
      say(msg+(errors.length?' دریافت ناموفق: '+errors.join('، '):''),errors.length>0);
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
    date.addEventListener('change',invalidate);leagueBox.addEventListener('change',invalidate);
    dialog.addEventListener('close',invalidate);fetchButton.addEventListener('click',fetchFixtures);
    selectAll.addEventListener('click',()=>{const all=rows.every(r=>r.selected);rows.forEach(r=>{r.selected=!all;});renderRows();});
    applyButton.addEventListener('click',createPages);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
