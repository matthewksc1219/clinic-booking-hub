'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert');
const root=path.join(__dirname,'..');const C=require(path.join(root,'core.js'));
let n=0;function ok(c,m){assert(c,m);n++;console.log('ok',n,m)}
ok(C.VERSION==='1.0.0','version');
ok(C.overlaps('10:00','10:45','10:30','11:00'),'overlap true');
ok(!C.overlaps('10:00','10:45','10:45','11:00'),'adjacent no overlap');
const appts=[{id:'1',patient:'A',therapistId:'t1',date:'2026-12-20',start:'10:00',end:'10:45',status:'booked',followupDate:'2026-12-19'},
{id:'2',patient:'B',therapistId:'t1',date:'2026-12-20',start:'11:00',end:'11:30',status:'done',followupDate:'2026-12-25'},
{id:'3',patient:'C',therapistId:'t2',date:'2026-12-20',start:'10:00',end:'10:30',status:'noshow',followupDate:'2026-12-20'}];
ok(C.findConflicts(appts,{therapistId:'t1',date:'2026-12-20',start:'10:30',end:'11:00',status:'booked'}).length===1,'conflict same therapist');
ok(C.findConflicts(appts,{therapistId:'t2',date:'2026-12-20',start:'11:00',end:'11:30',status:'booked'}).length===0,'no conflict other slot');
ok(C.validateAppointment({patient:'',therapistId:'',date:'x',start:'11:00',end:'10:00'}).length===4,'validation');
ok(C.addDays('2026-12-31',1)==='2027-01-01','addDays year');
const fu=C.followupList(appts,'2026-12-20',14);ok(fu.length===3&&fu[0].overdue&&fu[1].dueToday,'followup overdue/today sorted');
const wl=C.sortWaitlist([{priority:'low',createdAt:'1'},{priority:'high',createdAt:'2'},{priority:'normal',createdAt:'3'}]);
ok(wl[0].priority==='high'&&wl[2].priority==='low','waitlist priority');
const s=C.stats(appts);ok(s.total===3&&s.done===1&&s.noshow===1,'stats counts');ok(s.noShowRate===50,'noshow rate');
ok(C.csvEscape('a,"b"')==='"a,""b"""','csv escape');
ok(C.toCSV([{a:'x'}],[{key:'a',label:'A'}]).includes('x'),'csv build');
const agg=C.anonymizeAggregate(appts,[{},{}]);ok(agg.waitlistCount===2&&!JSON.stringify(agg).includes('"A"'),'aggregate anonymized');
const exp=C.sanitizeExport({apiKeys:{x:1},pinHash:'h',agents:[{provider:'ollama',key:'SECRET'}],settings:{pinHash:'h',lang:'zh-Hant'}});
ok(!JSON.stringify(exp).includes('SECRET')&&!exp.apiKeys&&!exp.pinHash,'export strips keys/pin');
ok(C.fillTemplate('Hi {name} {x}',{name:'Ken'})==='Hi Ken {x}','template fill');
ok(C.withinSchedule({days:[6],start:'09:00',end:'18:00',leave:[]},'2026-12-19','10:00','10:45'),'within schedule Sat');
ok(!C.withinSchedule({days:[6],start:'09:00',end:'18:00',leave:['2026-12-19']},'2026-12-19','10:00','10:45'),'leave blocks');
ok(C.localAnalysis(appts,[]).tips.length>=1,'local analysis');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
['zh-Hant','zh-Hans',"'en'",'localStorage','永不賣廣告','唔做醫療診斷','唔取代醫療紀錄','Ollama','LM Studio','version.json','serviceWorker','aria-live','data-panel="waitlist"','data-panel="followup"','data-panel="therapists"','data-panel="visits"','data-panel="reports"','data-panel="templates"','data-panel="ai"','data-panel="calendar"'].forEach(k=>ok(html.includes(k),'html contains '+k));
ok(!/googletagmanager|google-analytics|adsbygoogle|facebook\.net|hotjar|mixpanel/i.test(html),'no trackers/ads');
ok(!html.includes('自動發送、')===false,'no-auto-send wording present');
// i18n parity: count keys per language block roughly via known keys
['appName','disclaimer','followup','waitlist','aiNote','neverAds'].forEach(k=>{
  const count=(html.match(new RegExp(k+':','g'))||[]).length;ok(count>=3,'i18n parity '+k+' x'+count)});
['manifest.webmanifest','sw.js','icon.svg','version.json','VERSION','README.md','docs/comparison.md','docs/privacy.md','.github/workflows/ci.yml'].forEach(f=>ok(fs.existsSync(path.join(root,f)),'exists '+f));
ok(JSON.parse(fs.readFileSync(path.join(root,'version.json'),'utf8')).version==='1.0.0','version.json');
ok(fs.readFileSync(path.join(root,'VERSION'),'utf8').trim()==='1.0.0','VERSION file');
console.log(`\n${n} tests passed`);
