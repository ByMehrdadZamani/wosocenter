/* WoSoCenter smart fixture import v4.0 — compact live league counts, seven leagues, three-day date cards and daily prepared fixtures. */
(() => {
  'use strict';
  const ENDPOINT = 'https://wosocenter-standings.mr-mehrdadzamani1382.workers.dev/api/fixtures';
  const LEAGUES = {
    ligaf: ['لیگا اف اسپانیا','liga-af-spain'],
    wsl: ['WSL انگلستان','wsl-england'],
    premiereligue: ['پریمیر لیگ فرانسه','premiere-league-france'],
    uwcl: ['لیگ قهرمانان اروپا','champions-league-europe'],
    uslsuperleague: ['سوپرلیگ آمریکا','usl-super-league-usa'],
    frauenbundesliga: ['بوندسلیگا آلمان','bundesliga-germany'],
    serieawomen: ['سری آ ایتالیا','serie-a-italy']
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
    'charlton athletic':'charlton-athletic','charlton':'charlton-athletic',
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
    'austria wien':'astry-wyn','austria vienna':'astry-wyn',
    'ud tenerife':'tnryfh','costa adeje tenerife':'tnryfh','granadilla tenerife':'tnryfh',
    'rcd espanyol':'spnywl','atletico de madrid':'tltykhw-mdryd','deportivo la coruna abanca':'dpwrtyww-lkhrwny',
    'deportivo abanca':'dpwrtyww-lkhrwny','real sociedad de futbol':'ryl-swsydd',
    'levante las planas':'lwnth-bdlwn','badalona women':'lwnth-bdlwn',
    'brighton and hove albion':'brytwn','london city':'lndn-syty-lywnsz',
    'olympique lyonnais feminin':'lywn','ol lyon':'lywn',
    'montpellier herault':'mwn-plyh','montpellier herault sc':'mwn-plyh',
    'paris saint-germain':'prysn-jrmn','paris saint germain fc':'prysn-jrmn',
    'rc lens':'lns','rc strasbourg':'strsbwrg','rc strasbourg alsace':'strsbwrg',
    'olympique de marseille':'mrsy-2','le havre ac':'lw-awr','le havre athletic club':'lw-awr',
    'sl benfica':'bnfykh','sport lisboa e benfica':'bnfykh','bayern munchen':'bayern-munich',
    'fc bayern munchen':'bayern-munich','fc bayern munich':'bayern-munich',
    'eintracht frankfurt frauen':'ayntrkht-frnkhfwrt','bk hacken':'hkhn',
    'oud heverlee leuven':'lwwn','hb koge':'khwgh','servette chenois':'srwt',
    'servette chenois feminin':'srwt','servette fc chenois':'srwt',
    'internazionale':'yntr-myln','inter':'yntr-myln','milan':'ath-myln',
    'juventus fc':'ywwntws','fiorentina':'fywrntyn','sassuolo':'sswlw',
    'bayer leverkusen':'byr-lwrkhwzn','hoffenheim':'hwfnhym','tsg hoffenheim':'hwfnhym',
    'freiburg':'frybwrg','rb leipzig':'lypzysh','werder bremen':'wrdrbrmn',
    'hamburger sv':'hmbwrg','hamburg':'hmbwrg','fc koln':'khln','1 fc koln':'khln',
    'nurnberg':'nwrnbrg','1 fc nurnberg':'nwrnbrg','stuttgart':'shtwtgrt',
    'napoli':'npwly','lazio':'ltzyw','parma':'prm','fc como':'f-sy-khwmw','como':'f-sy-khwmw',
    'ternana':'trnn','mainz':'mynz',
    // All 14 current German and 12 Italian clubs; keep the two Como clubs distinct.
    'vfl wolfsburg':'wolfsburg-women','wolfsburg':'wolfsburg-women',
    'fc union berlin':'union-berlin-women','union berlin':'union-berlin-women','1 fc union berlin':'union-berlin-women',
    'sv werder bremen':'wrdrbrmn','sc freiburg':'frybwrg','tsg 1899 hoffenheim':'hwfnhym',
    '1899 hoffenheim':'hwfnhym','1 fc koln':'khln','fc cologne':'khln','cologne':'khln',
    'bayer 04 leverkusen':'byr-lwrkhwzn','bayer leverkusen 04':'byr-lwrkhwzn',
    'fsv mainz 05':'mynz','1 fsv mainz 05':'mynz','mainz 05':'mynz',
    'vfb stuttgart':'shtwtgrt','1 fc nuremberg':'nwrnbrg','nuremberg':'nwrnbrg',
    'ss lazio':'ltzyw','ss lazio 1900':'ltzyw','ac fiorentina':'fywrntyn','acf fiorentina':'fywrntyn',
    'us sassuolo':'sswlw','us sassuolo calcio':'sswlw','sassuolo calcio':'sswlw',
    'napoli femminile':'npwly','parma calcio':'prm','parma calcio 1913':'prm','ternana calcio':'trnn',
    'como 1907':'khwmw','calcio como':'khwmw','fc como women':'f-sy-khwmw',
    // IDs verified with the actual GOAL API preview for the coming matchdays.
    'goal-cmr79jkrr087rrx06r0ctjmg8':'bayern-munich','goal-cmr79jktk088vrx0632guqzn5':'nwrnbrg',
    'goal-cmr7ben970y5urx06kxyvdqdj':'ywwntws','goal-cmr7dkbnn1welrx067ld8x3d7':'f-sy-khwmw',
    'goal-cmr7benal0y70rx06i9u6da1k':'a-s-rm','goal-cmr7benao0y71rx06vm992gc8':'yntr-myln',
    'goal-cmr7o9kwl6a2grx06777h2xd8':'ath-myln','goal-cmr7o9kwi6a2erx06rk971vqr':'fywrntyn'
  };
  const EXTRA_NAMES = {
  "barcelona": [
    "FC Barcelona",
    "Barcelona Femeni",
    "Barça",
    "FC Barcelona Femeni"
  ],
  "real-madrid": [
    "Real Madrid CF",
    "Real Madrid Femenino"
  ],
  "tltykhw-mdryd": [
    "Club Atletico de Madrid",
    "Atletico Madrid Femenino",
    "Atl Madrid",
    "Atlético Madrid"
  ],
  "mdryd": [
    "Madrid CFF",
    "Madrid Club de Futbol Femenino",
    "Madrid CF Femenino",
    "Madrid C.F.F."
  ],
  "tltykh-bylbyw": [
    "Athletic Club Bilbao",
    "Ath Bilbao",
    "Athletic Club de Bilbao"
  ],
  "tnryfh": [
    "Costa Adeje Tenerife Egatesa",
    "UDG Tenerife",
    "UD Granadilla Tenerife",
    "CD Tenerife Femenino",
    "Granadilla Tenerife Sur",
    "Costa Adeje Tenerife"
  ],
  "spnywl": [
    "RCD Espanyol de Barcelona",
    "Espanyol de Barcelona"
  ],
  "ryl-swsydd": [
    "Real Sociedad San Sebastian",
    "Real Sociedad Femenino"
  ],
  "eybar": [
    "SD Eibar",
    "Sociedad Deportiva Eibar"
  ],
  "dpwrtyww-lkhrwny": [
    "Deportivo de La Coruna",
    "RC Deportivo",
    "RC Deportivo La Coruna",
    "Deportivo Abanca",
    "Dep La Coruna",
    "Deportivo La Coruña"
  ],
  "grnd": [
    "Granada CF",
    "Granada Club de Futbol"
  ],
  "lwgrwnyw": [
    "DUX Logroño",
    "DUX Logrono Femenino",
    "EDF Logrono",
    "Escuelas de Futbol de Logrono"
  ],
  "swy": [
    "Sevilla FC"
  ],
  "dpwrtyww-alwz": [
    "Deportivo Alavés",
    "D Alaves"
  ],
  "lwnth-bdlwn": [
    "FC Levante Badalona",
    "FC Levante Las Planas",
    "Levante Badalona FC"
  ],
  "wlnsy": [
    "Valencia CF"
  ],
  "arsnl": [
    "Arsenal FC"
  ],
  "stwn-wyl": [
    "Aston Villa FC"
  ],
  "chlsy": [
    "Chelsea FC"
  ],
  "wrtwn": [
    "Everton FC"
  ],
  "brytwn": [
    "Brighton and Hove",
    "Brighton Hove",
    "Brighton & Hove Albion FC",
    "Brighton and Hove Albion FC"
  ],
  "lywrpwl": [
    "Liverpool FC"
  ],
  "mnchstr-syty": [
    "Manchester City FC",
    "Man City FC",
    "Man. City"
  ],
  "mnchstr-ywnytd": [
    "Manchester United FC",
    "Manchester Utd",
    "Man Utd",
    "Man. United",
    "Man. Utd"
  ],
  "ttnhm": [
    "Tottenham Hotspur FC",
    "Spurs"
  ],
  "wst-hm": [
    "West Ham United FC",
    "West Ham Utd"
  ],
  "lndn-syty-lywnsz": [
    "London City Lionesses FC",
    "London City Lionesses WFC"
  ],
  "khrystl-pls": [
    "Crystal Palace FC"
  ],
  "byrmngm": [
    "Birmingham City FC",
    "Birmingham City WFC"
  ],
  "charlton-athletic": [
    "Charlton Athletic FC",
    "Charlton Athletic WFC"
  ],
  "lywn": [
    "OL Lyonnes",
    "Olympique Lyonnais Féminin",
    "Olympique Lyon",
    "Lyon Féminin"
  ],
  "prysn-jrmn": [
    "Paris SG",
    "Paris S-G",
    "Paris St Germain",
    "Paris St-Germain",
    "Paris Saint Germain Féminine",
    "Paris Saint-Germain Féminines"
  ],
  "prys": [
    "Paris FC Féminines",
    "Paris Football Club"
  ],
  "flwry": [
    "FC Fleury 91 Coeur d Essonne",
    "Fleury 91 FC",
    "FC Fleury"
  ],
  "nnts": [
    "FC Nantes"
  ],
  "lw-awr": [
    "Havre AC",
    "Le Havre AC Féminines"
  ],
  "mwn-plyh": [
    "Montpellier HSC",
    "Montpellier HSC Féminines",
    "MHSC",
    "Montpellier Hérault Sport Club"
  ],
  "strsbwrg": [
    "Racing Club de Strasbourg Alsace",
    "Racing Strasbourg"
  ],
  "mrsy-2": [
    "OM",
    "Olympique Marseille Féminines",
    "Marseille FC",
    "Olympique de Marseille Féminines"
  ],
  "lns": [
    "Racing Club de Lens",
    "RC Lens Féminin"
  ],
  "synt-mlw": [
    "US Saint Malo",
    "US Saint-Malo"
  ],
  "twlwz": [
    "Toulouse FC"
  ],
  "bayern-munich": [
    "FC Bayern München",
    "Bayern München Frauen",
    "Bayern Munchen",
    "Bayern München",
    "FC Bayern"
  ],
  "ayntrkht-frnkhfwrt": [
    "Eintracht Frankfurt FC",
    "SGE Frankfurt"
  ],
  "bnfykh": [
    "SL Benfica Feminino",
    "Benfica Lisbon",
    "Benfica Lisboa",
    "SL Benfica"
  ],
  "a-s-rm": [
    "AS Roma Femminile",
    "Roma Femminile"
  ],
  "ywwntws": [
    "Juventus FC Women",
    "Juventus Turin",
    "Juventus Femminile"
  ],
  "yntr-myln": [
    "FC Internazionale Milano",
    "Internazionale Milano",
    "Inter Milano",
    "Inter Women",
    "FC Inter Milan"
  ],
  "ath-myln": [
    "AC Milan Femminile",
    "Milan Femminile"
  ],
  "srwt": [
    "Servette FC Chenois Féminin",
    "Servette FC Chênois Féminin",
    "Servette FCCF",
    "Servette FC"
  ],
  "hkhn": [
    "BK Häcken FF",
    "BK Hacken FF",
    "Häcken"
  ],
  "lwwn": [
    "OH Leuven Women",
    "Oud-Heverlee Leuven",
    "OHL"
  ],
  "khwgh": [
    "HB Køge",
    "HB Koege",
    "Køge",
    "Koege"
  ],
  "nordsjaelland": [
    "FC Nordsjælland",
    "FC Nordsjaelland",
    "Nordsjaelland",
    "Nordsjælland"
  ],
  "astry-wyn": [
    "FK Austria Wien",
    "Austria Wien Frauen",
    "FK Austria Vienna"
  ],
  "fywrntyn": [
    "ACF Fiorentina Femminile",
    "Fiorentina Femminile"
  ],
  "sswlw": [
    "US Sassuolo Calcio Femminile"
  ],
  "byr-lwrkhwzn": [
    "Bayer 04 Leverkusen Frauen",
    "Bayer 04",
    "Leverkusen"
  ],
  "hwfnhym": [
    "TSG 1899 Hoffenheim Frauen",
    "1899 Hoffenheim"
  ],
  "frybwrg": [
    "Sport Club Freiburg",
    "SC Freiburg Frauen"
  ],
  "lypzysh": [
    "RasenBallsport Leipzig",
    "RB Leipzig Frauen"
  ],
  "wrdrbrmn": [
    "SV Werder Bremen Frauen",
    "SV Werder"
  ],
  "hmbwrg": [
    "Hamburger Sport Verein",
    "Hamburger SV Frauen",
    "HSV"
  ],
  "khln": [
    "1. FC Köln",
    "FC Koeln",
    "1 FC Koeln",
    "1. FC Cologne",
    "Köln",
    "Koeln"
  ],
  "nwrnbrg": [
    "1. FC Nürnberg",
    "FC Nuernberg",
    "1 FC Nuernberg",
    "Nürnberg",
    "Nuernberg"
  ],
  "shtwtgrt": [
    "VfB Stuttgart Frauen"
  ],
  "npwly": [
    "SSC Napoli",
    "Napoli Women",
    "SSD Napoli Femminile"
  ],
  "ltzyw": [
    "SS Lazio Women",
    "Lazio Femminile"
  ],
  "prm": [
    "Parma Calcio 1913 Femminile",
    "Parma Femminile"
  ],
  "f-sy-khwmw": [
    "FC Como Women",
    "Como Women FC",
    "F.C. Como Women"
  ],
  "khwmw": [
    "Como 1907 Femminile",
    "Como 1907 Women"
  ],
  "trnn": [
    "Ternana Women",
    "Ternana Femminile",
    "Ternana Calcio Women"
  ],
  "mynz": [
    "1. FSV Mainz 05",
    "FSV Mainz 05 Frauen"
  ],
  "wolfsburg-women": [
    "VfL Wolfsburg Frauen",
    "VFL Wolfsburg",
    "Wolfsburg"
  ],
  "union-berlin-women": [
    "1. FC Union Berlin",
    "FC Union Berlin Frauen"
  ],
  "angel-city-fc": [
    "Angel City",
    "ACFC"
  ],
  "bay-fc": [
    "Bay FC"
  ],
  "boston-legacy-fc": [
    "Boston Legacy"
  ],
  "chicago-stars-fc": [
    "Chicago Stars",
    "Chicago Red Stars"
  ],
  "denver-summit-fc": [
    "Denver Summit"
  ],
  "gotham-fc": [
    "NJ NY Gotham FC",
    "NJ/NY Gotham",
    "Gotham"
  ],
  "houston-dash": [
    "Houston Dash FC"
  ],
  "kansas-city-current": [
    "KC Current",
    "Kansas City Current FC"
  ],
  "north-carolina-courage": [
    "NC Courage",
    "North Carolina Courage FC"
  ],
  "orlando-pride": [
    "Orlando Pride FC"
  ],
  "portland-thorns-fc": [
    "Portland Thorns"
  ],
  "racing-louisville-fc": [
    "Racing Louisville",
    "Louisville Racing"
  ],
  "san-diego-wave-fc": [
    "San Diego Wave",
    "SD Wave"
  ],
  "seattle-reign-fc": [
    "Seattle Reign",
    "OL Reign"
  ],
  "utah-royals-fc": [
    "Utah Royals"
  ],
  "washington-spirit": [
    "Washington Spirit FC"
  ],
  "brooklyn-fc": [
    "Brooklyn",
    "Brooklyn Football Club"
  ],
  "carolina-ascent-fc": [
    "Carolina Ascent"
  ],
  "dallas-trinity-fc": [
    "Dallas Trinity"
  ],
  "dc-power-fc": [
    "DC Power",
    "D.C. Power FC",
    "DC Power Football Club"
  ],
  "fort-lauderdale-united-fc": [
    "Fort Lauderdale United",
    "Ft Lauderdale United",
    "Ft. Lauderdale United FC",
    "Fort Lauderdale Utd",
    "FTL UTD"
  ],
  "lexington-sc": [
    "Lexington Sporting Club",
    "Lexington",
    "Lexington Soccer Club"
  ],
  "sporting-jax": [
    "Sporting JAX FC",
    "Sporting Jacksonville"
  ],
  "tampa-bay-sun-fc": [
    "Tampa Bay Sun",
    "Tampa Bay Sun Football Club"
  ]
};
  const normalize = s => String(s??'').normalize('NFKD').toLowerCase()
    .replace(/ß/g,'ss').replace(/æ/g,'ae').replace(/ø/g,'o').replace(/œ/g,'oe')
    .replace(/\p{M}/gu,'').replace(/[آأإٱ]/g,'ا').replace(/[يى]/g,'ی').replace(/ك/g,'ک')
    .replace(/women[’']s/g,'women').replace(/&/g,' and ').replace(/[^\p{L}\p{N}]+/gu,' ')
    .replace(/\b(soccer|women|womens|woman|ladies|femenino|femenina|femeni|feminin|feminine|feminines|femminile|femminili|feminino|frauen|damen|kvinder|damer|vrouwen|w)\b/g,' ')
    .replace(/\s+/g,' ').trim();
  const variants = s => {const n=normalize(s);return [...new Set([n,n.replace(/\b(fc|cf|sc|afc|wfc|fk|sv|ac|rc|cd|ud|sd)\b/g,' ').replace(/\s+/g,' ').trim()])].filter(Boolean);};
  const addIndex=(index,key,id)=>{if(!key)return;if(!index.has(key))index.set(key,new Set());index.get(key).add(id);};
  const aliasesExact=new Map(),aliasesLoose=new Map();
  function addAlias(name,id){
    const [exact,loose]=variants(name);addIndex(aliasesExact,exact,id);addIndex(aliasesLoose,loose||exact,id);
  }
  for(const [name,id] of Object.entries(ALIASES))addAlias(name,id);
  for(const [id,names] of Object.entries(EXTRA_NAMES))for(const name of names)addAlias(name,id);
  const LINK_KEY='woso-smart-team-links-v1';
  let savedLinks={};
  try{const parsed=JSON.parse(localStorage.getItem(LINK_KEY)||'{}');if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed))savedLinks=parsed;}catch(_){}
  const linkKey=(team,league)=>JSON.stringify([league,String(team?.id||'').trim()||'name:'+normalize(team?.name)]);
  function rememberTeam(team,league,id){
    savedLinks[linkKey(team,league)]=id;
    try{localStorage.setItem(LINK_KEY,JSON.stringify(savedLinks));}catch(_){}
  }
  function resolveTeam(team,catalogue,league){
    const byId=new Map(catalogue.filter(t=>t.image&&!t.id.startsWith('country-')&&t.type!=='country').map(t=>[t.id,t]));
    const rawId=String(team?.id||'').trim();
    const saved=savedLinks[linkKey(team,league)];
    if(byId.has(saved))return saved;
    if(byId.has(rawId))return rawId;
    const allowed=set=>[...(set||[])].filter(id=>byId.has(id));
    const unique=set=>{const ids=allowed(set);return ids.length===1?ids[0]:'';};
    const known=unique(aliasesExact.get(normalize(rawId)));
    if(known)return known;
    const fields=[team?.name,team?.displayName,team?.shortName,team?.fullName,team?.nameEn,team?.slug,team?.englishName].filter(Boolean);
    const exactMatches=new Set(),looseMatches=new Set();
    for(const raw of fields){
      const [exact,loose]=variants(raw);
      if(!exact)continue;
      for(const id of allowed(aliasesExact.get(exact)))exactMatches.add(id);
      if(!aliasesExact.has(exact))for(const t of byId.values()){
        if([t.id,t.name,t.nameEn].some(n=>normalize(n)===exact))exactMatches.add(t.id);
      }
      for(const id of allowed(aliasesLoose.get(loose||exact)))looseMatches.add(id);
      for(const t of byId.values())if([t.id,t.nameEn].some(n=>variants(n).includes(loose||exact)))looseMatches.add(t.id);
    }
    if(exactMatches.size)return exactMatches.size===1?[...exactMatches][0]:'';
    return looseMatches.size===1?[...looseMatches][0]:'';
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
  // The cache belongs to the current Iran calendar day, separately for each date and league.
  // Empty successful results are cached too. Failed requests never enter the cache.
  const CACHE_KEY='woso-smart-fixtures-cache-v3';
  let dayCache={day:'',entries:{},prepared:{}};
  const PREPARED_TTL=26*60*60*1000;
  // The reveal is per document visit (including reload), not a persistent fixture-cache property.
  const PRESENTATION_MS=1000;
  let presentationVisits={day:'',dates:new Set()};
  function resetPresentationVisits(){presentationVisits={day:'',dates:new Set()};}
  function firstPresentation(date,requestDay){
    if(presentationVisits.day!==requestDay)presentationVisits={day:requestDay,dates:new Set()};
    if(presentationVisits.dates.has(date))return false;
    presentationVisits.dates.add(date);
    return true;
  }

  function validMatches(matches,league){
    return Array.isArray(matches)&&matches.every(m=>m&&typeof m.id==='string'&&m.league===league&&
      m.homeTeam&&typeof m.homeTeam==='object'&&m.awayTeam&&typeof m.awayTeam==='object');
  }
  function cacheForToday(){
    const today=iranDay(new Date());
    if(dayCache.day!==today){
      dayCache={day:today,entries:{},prepared:{}};
      try{
        const saved=JSON.parse(localStorage.getItem(CACHE_KEY)||'null');
        if(saved?.day===today&&saved.entries&&typeof saved.entries==='object'&&!Array.isArray(saved.entries))dayCache={day:today,entries:saved.entries,prepared:saved.prepared&&typeof saved.prepared==='object'&&!Array.isArray(saved.prepared)?saved.prepared:{}};
        else localStorage.removeItem(CACHE_KEY);
      }catch(_){}
    }
    return dayCache;
  }
  function cached(date,league){
    const cache=cacheForToday(),key=date+'|'+league,stamp=cache.prepared[key];
    if(stamp&&(!Number.isFinite(Date.parse(stamp))||new Date().getTime()-Date.parse(stamp)>=PREPARED_TTL)){
      delete cache.entries[key];delete cache.prepared[key];
      try{localStorage.setItem(CACHE_KEY,JSON.stringify(cache));}catch(_){}
      return null;
    }
    const value=cache.entries[key];
    return validMatches(value,league)?value:null;
  }
  function remember(date,league,matches,requestDay,updatedAt){
    const cache=cacheForToday();
    if(cache.day!==requestDay)return;
    const key=date+'|'+league;
    cache.entries[key]=matches;
    if(updatedAt&&Number.isFinite(Date.parse(updatedAt)))cache.prepared[key]=updatedAt;
    else delete cache.prepared[key];
    try{localStorage.setItem(CACHE_KEY,JSON.stringify(cache));}catch(_){}
  }
  // Loading the page only reads prepared data from the Worker; it never triggers the upstream API.
  // Missing snapshots are left untouched and will use the normal fallback only when a date is opened.
  async function preloadPrepared(day){
    await Promise.all(Object.keys(LEAGUES).map(async league=>{
      if(cached(day,league)!==null)return;
      const url=new URL(ENDPOINT);
      url.searchParams.set('league',league);url.searchParams.set('date',day);url.searchParams.set('saved','1');
      const timeout=new AbortController(),timer=setTimeout(()=>timeout.abort(),2500);
      try{
        const r=await fetch(url,{method:'GET',mode:'cors',credentials:'omit',cache:'no-store',signal:timeout.signal});
        if(!r.ok)return;
        const data=await r.json();
        if(data?.success===true&&data.prepared===true&&!data.partial&&data.league===league&&data.date===day&&validMatches(data.matches,league)&&Number.isFinite(Date.parse(data.updatedAt))&&cached(day,league)===null){
          remember(day,league,data.matches,day,data.updatedAt);
        }
      }catch(_){}finally{clearTimeout(timer);}
    }));
  }
  const el=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n;};
  const fa=n=>Number(n).toLocaleString('fa-IR');

  function install(){
    const opener=document.getElementById('smartFixtureOpen'),dialog=document.getElementById('smartFixtureDialog');
    if(!opener||!dialog||typeof project==='undefined'||typeof displayPage!=='function')return;
    const dates=document.getElementById('smartFixtureDate'),leagueGrid=document.getElementById('smartFixtureLeagues');
    const status=document.getElementById('smartFixtureStatus'),results=document.getElementById('smartFixtureResults');
    const loading=document.getElementById('smartFixtureLoading'),progress=document.getElementById('smartFixtureProgress'),loadingTitle=document.getElementById('smartFixtureLoadingTitle');
    const progressText=document.getElementById('smartFixtureProgressText'),retry=document.getElementById('smartFixtureRetry');
    const presentation=document.getElementById('smartFixturePresentation'),presentationBar=document.getElementById('smartFixturePresentationBar'),presentationPercent=document.getElementById('smartFixturePresentationPercent');
    const applyButton=document.getElementById('smartFixtureApply'),summary=document.getElementById('smartFixtureSummary');
    const selectAll=document.getElementById('smartFixtureSelectAll');
    const allLeagues=Object.keys(LEAGUES);
    let rows=[],resultDate='',chosenDate='',dateBase='',generation=0,controller=null,busy=false,failed=[];
    const preloadDay=iranDay(new Date());
    let preloading=null,presenting=false,presentationFrame=null;
    const cardViews=new Map(),leagueViews=new Map(),leagueStates=new Map();
    const statusRow=document.getElementById('smartFixtureStatusRow');
    const say=(value,error=false)=>{status.textContent=value;status.dataset.error=String(error);if(statusRow)statusRow.hidden=!error;};
    const selected=()=>rows.filter(r=>r.selected);
    const eligible=r=>Boolean(r.left&&r.right&&r.left!==r.right&&r.time);
    const clockIcon='<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
    function reusesEmptyPage(){return typeof state!=='undefined'&&Array.isArray(state.matches)&&state.matches.length===0;}
    function additionalPages(count){return Math.max(0,Math.ceil(count/MAX_GAMES)-(reusesEmptyPage()?1:0));}
    function updateSummary(){
      const picks=selected(),available=rows.filter(eligible),needed=additionalPages(picks.length);
      const destination=reusesEmptyPage()?'صفحه فعلی'+(needed?' + '+fa(needed)+' صفحه جدید':''):fa(needed)+' صفحه جدید';
      summary.textContent=picks.length?fa(picks.length)+' بازی انتخاب شد · '+destination:'۰ بازی انتخاب شده';
      applyButton.disabled=presenting||!picks.length||project.pages.length+needed>40;
      selectAll.disabled=presenting||!available.length;
      selectAll.textContent=available.length&&available.every(r=>r.selected)?'لغو همه':'انتخاب همه';
      if(picks.length&&project.pages.length+needed>40)summary.textContent+=' · از سقف ۴۰ صفحه بیشتر است.';
    }
    function imageBadge(parent,asset,fallback){
      if(!asset?.image){parent.textContent=fallback;return;}
      const img=el('img');img.src=asset.image;img.alt='';img.loading='lazy';img.decoding='async';img.draggable=false;
      img.addEventListener('error',()=>{parent.textContent=fallback;},{once:true});parent.append(img);
    }
    // Counters describe the selected date, not selected matches. Pending/errors are never shown as zero.
    function renderLeagueCounts(){
      if(!leagueGrid)return;
      if(!leagueViews.size){
        for(const league of allLeagues){
          const [name,flagId]=LEAGUES[league];
          const card=el('div','smart-league-count'),logo=el('span','smart-league-symbol'),count=el('span','smart-league-number');
          card.setAttribute('role','img');
          logo.setAttribute('aria-hidden','true');count.setAttribute('aria-hidden','true');
          imageBadge(logo,flags.find(f=>f.id===flagId),'⚽');
          card.append(logo,count);leagueGrid.append(card);
          leagueViews.set(league,{card,count,name});
        }
      }
      const totals=new Map(allLeagues.map(league=>[league,0]));
      for(const row of rows)totals.set(row.league,(totals.get(row.league)||0)+1);
      for(const [league,view] of leagueViews){
        const state=leagueStates.get(league)||'pending',total=totals.get(league)||0;
        const {card,count,name}=view;
        const label=state==='ready'?fa(total)+' بازی':state==='partial'?(total?fa(total)+' بازی (دریافت ناقص)':'تعداد نامشخص (دریافت ناقص)'):state==='error'?'دریافت ناموفق':'در حال بررسی';
        card.dataset.state=state;
        card.dataset.empty=String(state==='ready'&&total===0);
        const description=name+' · '+label;
        card.title=description;card.setAttribute('aria-label',description);
        const value=state==='ready'?fa(total):state==='partial'?(total?fa(total)+'+':'—'):state==='error'?'—':'…';
        if(count.textContent!==value)count.textContent=value;
      }
    }
    function teamView(id,upstream){
      const team=teams.find(t=>t.id===id);
      const wrap=el('span','smart-team'),logo=el('span','smart-team-logo'),name=el('bdi','smart-team-name',team?.name||upstream?.name||'تیم نامشخص');
      name.dir='auto';name.title=name.textContent;
      imageBadge(logo,team,'⚽');wrap.append(logo,name);return wrap;
    }
    function renderCard(row,index){
      const item=el('article','smart-result'),button=el('button','smart-card-select');
      button.type='button';
      const meta=el('span','smart-card-meta'),number=el('span','smart-match-number','مسابقه '+fa(index+1));
      const league=el('span','smart-league-label'),leagueAsset=flags.find(f=>f.id===LEAGUES[row.league][1]);
      if(leagueAsset?.image){const img=el('img');img.src=leagueAsset.image;img.alt='';img.loading='lazy';league.append(img);}
      const leagueName=el('bdi','',LEAGUES[row.league][0]);leagueName.title=leagueName.textContent;league.append(leagueName);
      const time=el('span','smart-time'),timeText=el('bdi');time.innerHTML=clockIcon;time.append(timeText);
      meta.append(number,league,time);
      const pair=el('span','smart-teams');
      button.append(meta,pair);
      const available=eligible(row);
      const leftName=teams.find(t=>t.id===row.left)?.name||row.home?.name||'تیم اول';
      const rightName=teams.find(t=>t.id===row.right)?.name||row.away?.name||'تیم دوم';
      const description=leftName+' مقابل '+rightName+'، '+(row.time||'ساعت نامشخص');
      pair.append(teamView(row.left,row.home),el('span','smart-vs','VS'),teamView(row.right,row.away));
      timeText.textContent=row.time||'نامشخص';
      item.dataset.incomplete=String(!available);
      button.disabled=!available;
      function syncCard(){
        item.dataset.selected=String(row.selected);
        button.setAttribute('aria-pressed',String(row.selected));
        button.setAttribute('aria-label',(row.selected?'لغو انتخاب ':'انتخاب ')+description);
      }
      button.addEventListener('click',()=>{
        if(!available)return;
        row.selected=!row.selected;
        syncCard();updateSummary();
      });
      item.append(button);
      if(!available){
        const reason=!row.left||!row.right||row.left===row.right?'لوگوی یکی از تیم‌ها در بانک تطبیق داده نشد':'ساعت مسابقه هنوز مشخص نیست';
        item.append(el('div','smart-unavailable',reason));
        if(!row.left||!row.right||row.left===row.right){
          const editor=el('div','smart-logo-editor');
          editor.style.cssText='display:grid;gap:8px;padding:8px 12px 12px';
          const choices=teams.filter(t=>t.image&&!t.id.startsWith('country-')&&t.type!=='country').sort((a,b)=>a.name.localeCompare(b.name,'fa'));
          for(const [side,upstream] of [['left',row.home],['right',row.away]]){
            if(row[side]&&row.left!==row.right)continue;
            const label=el('label','', 'انتخاب لوگو: '+(upstream?.name||'تیم نامشخص'));
            const select=el('select');select.style.cssText='width:100%;font:inherit;color:inherit;background:var(--input);border:1px solid var(--edge);border-radius:8px;padding:8px';
            select.append(new Option('انتخاب از بانک لوگوها',''));
            for(const t of choices)select.append(new Option(t.name,t.id));
            select.value=row[side]||'';
            const save=el('button','btn secondary','ذخیره تطبیق');save.type='button';
            save.disabled=!select.value||select.value===row[side==='left'?'right':'left'];
            select.addEventListener('change',()=>{save.disabled=!select.value||select.value===row[side==='left'?'right':'left'];});
            save.addEventListener('click',()=>{
              const id=select.value;
              if(!choices.some(t=>t.id===id)||id===row[side==='left'?'right':'left'])return;
              rememberTeam(upstream,row.league,id);
              for(const other of rows){
                if(other.league!==row.league)continue;
                const before=[other.left,other.right];
                other.left=resolveTeam(other.home,teams,other.league);
                other.right=resolveTeam(other.away,teams,other.league);
                if(before[0]!==other.left||before[1]!==other.right){if(!eligible(other))other.selected=false;cardViews.delete(other);}
              }
              renderRows();
            });
            label.append(select);editor.append(label,save);
          }
          item.append(editor);
        }
        button.title=reason;
      }
      syncCard();cardViews.set(row,{sync:syncCard,node:item,number});
      return item;
    }
    function renderRows(){
      renderLeagueCounts();
      const scroll=results.scrollTop,live=new Set(rows);
      for(const row of cardViews.keys())if(!live.has(row))cardViews.delete(row);
      const nodes=rows.map((row,index)=>{const view=cardViews.get(row);if(!view)return renderCard(row,index);view.number.textContent='مسابقه '+fa(index+1);return view.node;});
      results.replaceChildren(...nodes);results.scrollTop=scroll;
      results.hidden=busy&&!rows.length;loading.dataset.compact=String(busy&&rows.length>0);
      if(!rows.length&&!busy){
        const empty=el('div','smart-empty'),symbol=el('span','smart-empty-symbol','◇');
        empty.append(symbol,el('strong','',failed.length===allLeagues.length?'دریافت بازی‌ها ناموفق بود':'مسابقه‌ای پیدا نشد'),el('span','',failed.length?'در صورت نیاز، روی «تلاش مجدد» بزنید.':'در این تاریخ، مسابقه‌ای در پاسخ لیگ‌های تحت پوشش وجود ندارد.'));
        results.append(empty);
      }
      updateSummary();
    }
    function stopPresentation(){
      if(presentationFrame!==null)cancelAnimationFrame(presentationFrame);
      presentationFrame=null;presenting=false;dialog.dataset.presenting='false';
      if(presentation)presentation.hidden=true;
    }
    function startPresentation(token){
      if(!presentation||!presentationBar||!presentationPercent)return;
      presenting=true;dialog.dataset.presenting='true';presentation.hidden=false;
      presentationBar.value=0;presentationPercent.textContent=fa(0)+'٪';updateSummary();
      const started=performance.now();
      function tick(now){
        if(token!==generation||!presenting)return;
        const percent=Math.max(0,Math.min(100,Math.floor((now-started)*100/PRESENTATION_MS)));
        presentationBar.value=percent;
        presentationPercent.textContent=fa(percent)+'٪';
        if(percent<100){presentationFrame=requestAnimationFrame(tick);return;}
        // Give the completed bar one paint before revealing the actual available data.
        presentationFrame=requestAnimationFrame(()=>{
          if(token!==generation)return;
          stopPresentation();updateSummary();
        });
      }
      presentationFrame=requestAnimationFrame(tick);
    }
    function setBusy(value){
      busy=value;loading.hidden=!value;results.hidden=value&&!rows.length;loading.dataset.compact=String(value&&rows.length>0);retry.hidden=true;
      updateSummary();
    }
    function invalidate(clear=true){
      generation++;stopPresentation();controller?.abort();controller=null;
      busy=false;loading.hidden=true;results.hidden=false;retry.hidden=true;
      if(clear){rows=[];resultDate='';failed=[];leagueStates.clear();cardViews.clear();results.replaceChildren();}
      updateSummary();say('');
    }
    function syncDates(){
      for(const button of dates.children)button.setAttribute('aria-pressed',String(button.value===chosenDate));
    }
    function renderDates(today,selectedOffset=0){
      dateBase=today;chosenDate=offsetDay(today,selectedOffset);dates.replaceChildren();
      for(const [offset,label] of [[-1,'دیروز'],[0,'امروز'],[1,'فردا']]){
        const day=offsetDay(today,offset),p=dateLabel(day);
        const button=el('button','smart-date-option');
        button.type='button';button.value=day;
        button.setAttribute('aria-label',label+'، '+p.weekDay+' '+p.monthDay);
        button.append(el('span','smart-date-name',label),el('span','smart-date-month',p.monthDay));
        button.addEventListener('click',()=>{
          if(!dialog.open)return;
          const now=iranDay(new Date());
          if(now!==dateBase){renderDates(now,offset);void fetchFixtures(allLeagues,false);return;}
          if(chosenDate===day)return;
          chosenDate=day;syncDates();void fetchFixtures(allLeagues,false);
        });
        dates.append(button);
      }
      syncDates();
    }
    function open(){
      if(!teams.length||!flags.length){message('بانک لوگوها هنوز بارگذاری نشده است؛ کمی صبر کنید.','warning');return;}
      if(dialog.open)return;
      renderDates(iranDay(new Date()));dialog.showModal();
      void fetchFixtures(allLeagues,false);
    }
    async function fetchFixtures(keys=allLeagues,preserve=false){
      invalidate(!preserve);
      const token=generation,currentDate=chosenDate,requestDay=iranDay(new Date());
      const firstVisit=!preserve&&firstPresentation(currentDate,requestDay);
      if(loadingTitle)loadingTitle.textContent='درحال دریافت لیست بازی‌ها';
      resultDate=currentDate;
      if(firstVisit)startPresentation(token);
      for(const league of keys)leagueStates.set(league,'pending');
      renderLeagueCounts();
      if(preloading&&currentDate===preloadDay&&keys.some(league=>cached(currentDate,league)===null)){
        setBusy(true);say('در حال خواندن برنامه آماده…');progress.max=allLeagues.length;progress.value=0;progressText.textContent='بررسی حافظه روزانه';
        await preloading;
        if(token!==generation)return;
      }
      const errors=[],missing=[];
      function mergeMatches(league,matches,partial=false){
        const previous=new Map(rows.filter(r=>r.league===league).map(r=>[r.id,r]));
        const incoming=new Map();
        for(const m of matches){
          const left=resolveTeam(m.homeTeam,teams,league),right=resolveTeam(m.awayTeam,teams,league),time=timeLabel(m.startTime);
          const row={id:m.id,league,left,right,time,sortTime:typeof m.startTime==='string'&&Number.isFinite(Date.parse(m.startTime))?new Date(m.startTime).toISOString():'9999',home:m.homeTeam,away:m.awayTeam,selected:false};
          row.selected=Boolean(previous.get(m.id)?.selected&&eligible(row));incoming.set(m.id,row);
        }
        if(partial)for(const [id,row] of previous)if(!incoming.has(id))incoming.set(id,row);
        rows=[...rows.filter(r=>r.league!==league),...incoming.values()].sort((a,b)=>a.sortTime.localeCompare(b.sortTime)||a.id.localeCompare(b.id));
      }
      for(const league of keys){
        const hit=cached(currentDate,league);
        if(hit!==null){mergeMatches(league,hit);leagueStates.set(league,'ready');}else missing.push(league);
      }
      const cacheCount=keys.length-missing.length;
      const reasonFor=code=>code==='RATE_OR_QUOTA_LIMIT'?'سقف API':code==='UPSTREAM_TIMEOUT'||code==='AbortError'?'اتمام زمان':'خطای دریافت';
      if(missing.length){
        controller=new AbortController();const mainSignal=controller.signal;
        let finished=0;
        setBusy(true);say('دریافت از '+fa(missing.length)+' رقابت…'+(cacheCount?' · '+fa(cacheCount)+' از حافظه':''));
        progress.max=missing.length;progress.value=0;progressText.textContent='۰ از '+fa(missing.length)+' لیگ';renderRows();
        // Requests run in parallel; each league becomes interactive as soon as its result arrives.
        async function fetchLeague(league){
          if(token!==generation||mainSignal.aborted)return;
          const url=new URL(ENDPOINT);url.searchParams.set('league',league);url.searchParams.set('date',currentDate);url.searchParams.set('progressive','1');
          const timeout=new AbortController(),abort=()=>timeout.abort();
          mainSignal.addEventListener('abort',abort,{once:true});const timer=setTimeout(abort,12000);
          try{
            const r=await fetch(url,{method:'GET',mode:'cors',credentials:'omit',cache:'no-store',signal:timeout.signal});const data=await r.json();
            if(!r.ok||data?.success!==true||data.league!==league||data.date!==currentDate||!validMatches(data.matches,league))throw Error(data?.errorCode||'FETCH_ERROR');
            if(!data.partial)remember(currentDate,league,data.matches,requestDay,data.prepared?data.updatedAt:undefined);
            if(token!==generation)return;
            mergeMatches(league,data.matches,Boolean(data.partial));
            leagueStates.set(league,data.partial?'partial':'ready');
            if(data.partial)errors.push({league,reason:'دریافت ناقص · '+reasonFor(data.errorCode)});
          }catch(e){
            if(token!==generation)return;
            leagueStates.set(league,'error');
            errors.push({league,reason:reasonFor(e?.name==='AbortError'?'AbortError':e?.message)});
          }finally{
            clearTimeout(timer);mainSignal.removeEventListener('abort',abort);
            if(token===generation){finished++;progress.value=finished;progressText.textContent=fa(finished)+' از '+fa(missing.length)+' لیگ بررسی شد';
              say(rows.length?fa(rows.length)+' مسابقه آماده انتخاب · دریافت سایر لیگ‌ها…':'در حال دریافت لیست بازی‌ها…');renderRows();}
          }
        }
        await Promise.all(missing.map(fetchLeague));
      }
      if(token!==generation)return;
      controller=null;failed=errors;setBusy(false);renderRows();
      if(errors.length){
        status.title=errors.map(e=>LEAGUES[e.league][0]+' ('+e.reason+')').join('، ');
        retry.hidden=false;retry.title=status.title;
        say(fa(errors.length)+' لیگ ناقص یا ناموفق',true);
      }else{status.title='';retry.title='';say('');}
    }
    function createPages(){
      const picks=selected();if(presenting||!picks.length||picks.some(r=>!eligible(r))||!resultDate)return;
      const reuse=reusesEmptyPage(),count=additionalPages(picks.length);if(project.pages.length+count>40){updateSummary();return;}
      const base=clone(state),style={...DEFAULT_MATCH,...(base.matches[0]||base.emptyMatchStyle||{})};
      const dateParts=dateLabel(resultDate);
      const formatted=picks.map(r=>{
        const m={...style,flag:LEAGUES[r.league][1],league:LEAGUES[r.league][0],leftTeam:r.left,rightTeam:r.right,time:r.time,leftBgInitialized:true,rightBgInitialized:true};
        for(const [side,id] of [['left',r.left],['right',r.right]])if(!m[side+'BgLocked'])m[side+'Bg']=teamLogoPaletteColor(id,m[side+'Bg']);
        return cleanMatch(m);
      });
      const newPages=[];let usedPage=null;
      for(let i=0;i<formatted.length;i+=MAX_GAMES){
        const data=cleanState({...clone(base),...dateParts,fixtureAutoDate:false,matches:formatted.slice(i,i+MAX_GAMES)});
        if(reuse&&i===0){usedPage=project.pages.find(p=>p.id===project.activePageId);usedPage.data=data;continue;}
        newPages.push({id:nextPageId(),title:'هوشمند '+dateParts.monthDay+' · '+fa(newPages.length+1),data});
      }
      project.pages.push(...newPages);project.activePageId=(usedPage||newPages[0]).id;
      displayPage();commitHistory('افزودن '+fa(picks.length)+' بازی از برنامه مسابقات');
      dialog.close();message(fa(picks.length)+' بازی اضافه شد؛ سایر صفحات حفظ شدند.');
    }
    // Back/forward cache restores the old document rather than running its script again.
    // Count that as a new visit, without clearing the matches cache or existing selection.
    window.addEventListener('pageshow',event=>{
      if(!event.persisted)return;
      resetPresentationVisits();
      if(!dialog.open)return;
      const today=iranDay(new Date());
      if(today!==dateBase){renderDates(today);void fetchFixtures(allLeagues,false);return;}
      if(firstPresentation(chosenDate,today)){stopPresentation();startPresentation(generation);}
    });
    opener.addEventListener('click',open);
    document.getElementById('smartFixtureClose').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('close',()=>{if(!dialog.open)invalidate();});
    retry.addEventListener('click',()=>{if(!busy&&failed.length)void fetchFixtures(failed.map(e=>e.league),true);});
    selectAll.addEventListener('click',()=>{
      const available=rows.filter(eligible),all=available.every(r=>r.selected);
      available.forEach(r=>{r.selected=!all;cardViews.get(r)?.sync();});
      updateSummary();
    });
    applyButton.addEventListener('click',createPages);
    if(allLeagues.some(league=>cached(preloadDay,league)===null)){
      preloading=preloadPrepared(preloadDay).finally(()=>{preloading=null;});
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
