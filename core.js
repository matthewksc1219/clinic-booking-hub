/* ClinicBookingHub core logic — pure, no network, no tracking. UMD for browser + Node tests. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ClinicCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var VERSION = '1.0.0';
  function toMin(t){ var p=String(t||'0:0').split(':'); return (+p[0])*60+(+p[1]||0); }
  function overlaps(aStart,aEnd,bStart,bEnd){ return toMin(aStart)<toMin(bEnd) && toMin(bStart)<toMin(aEnd); }
  function findConflicts(appts, cand, ignoreId){
    return (appts||[]).filter(function(a){
      return a.id!==ignoreId && a.therapistId===cand.therapistId && a.date===cand.date &&
        ['booked','arrived'].indexOf(a.status)>=0 && ['booked','arrived'].indexOf(cand.status||'booked')>=0 &&
        overlaps(cand.start,cand.end,a.start,a.end);
    });
  }
  function validateAppointment(c){
    var e=[];
    if(!c.patient||!String(c.patient).trim()) e.push('patient');
    if(!c.therapistId) e.push('therapist');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(c.date||'')) e.push('date');
    if(toMin(c.end)<=toMin(c.start)) e.push('time');
    return e;
  }
  function addDays(iso,n){ var d=new Date(iso+'T12:00:00'); d.setDate(d.getDate()+n); return d.toISOString().slice(0,10); }
  function followupList(appts, today, withinDays){
    var limit=addDays(today, withinDays==null?14:withinDays);
    return (appts||[]).filter(function(a){ return a.followupDate && a.followupDate<=limit && a.status!=='cancelled'; })
      .sort(function(a,b){ return a.followupDate<b.followupDate?-1:1; })
      .map(function(a){ return Object.assign({},a,{overdue:a.followupDate<today, dueToday:a.followupDate===today}); });
  }
  function sortWaitlist(list){
    var rank={high:0,normal:1,low:2};
    return (list||[]).slice().sort(function(a,b){
      var r=(rank[a.priority]==null?1:rank[a.priority])-(rank[b.priority]==null?1:rank[b.priority]);
      if(r) return r; return String(a.createdAt||'')<String(b.createdAt||'')?-1:1;
    });
  }
  function stats(appts, from, to){
    var rows=(appts||[]).filter(function(a){ return (!from||a.date>=from)&&(!to||a.date<=to); });
    var s={total:rows.length,booked:0,arrived:0,done:0,cancelled:0,noshow:0,byTherapist:{},byHour:{}};
    rows.forEach(function(a){
      if(s[a.status]!=null) s[a.status]++;
      s.byTherapist[a.therapistId]=(s.byTherapist[a.therapistId]||0)+1;
      var h=String(a.start||'').slice(0,2); if(h) s.byHour[h]=(s.byHour[h]||0)+1;
    });
    var denom=s.done+s.noshow+s.arrived;
    s.noShowRate=denom?Math.round(s.noshow/denom*1000)/10:0;
    s.completionRate=s.total?Math.round(s.done/s.total*1000)/10:0;
    return s;
  }
  function csvEscape(v){ v=v==null?'':String(v); return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v; }
  function toCSV(rows, cols){
    var head=cols.map(function(c){return csvEscape(c.label);}).join(',');
    var body=rows.map(function(r){ return cols.map(function(c){return csvEscape(r[c.key]);}).join(','); });
    return '\ufeff'+[head].concat(body).join('\r\n');
  }
  function anonymizeAggregate(appts, waitlist){
    var s=stats(appts);
    return {totalAppointments:s.total,done:s.done,cancelled:s.cancelled,noShow:s.noshow,
      noShowRate:s.noShowRate,completionRate:s.completionRate,byHour:s.byHour,
      waitlistCount:(waitlist||[]).length,
      note:'Aggregate counts only. No names, phone numbers, notes or health details.'};
  }
  function sanitizeExport(data){
    var copy=JSON.parse(JSON.stringify(data||{}));
    delete copy.apiKeys; delete copy.keys; delete copy.pinHash; delete copy.pin;
    if(copy.settings){ delete copy.settings.apiKeys; delete copy.settings.pinHash; delete copy.settings.pin; }
    if(Array.isArray(copy.agents)) copy.agents=copy.agents.map(function(a){ var x=Object.assign({},a); delete x.key; delete x.apiKey; return x; });
    copy.exportedAt=new Date().toISOString(); copy.app='ClinicBookingHub'; copy.version=VERSION;
    return copy;
  }
  function fillTemplate(tpl, vars){
    return String(tpl||'').replace(/\{(\w+)\}/g,function(m,k){ return vars&&vars[k]!=null?vars[k]:m; });
  }
  function withinSchedule(therapist, dateISO, start, end){
    if(!therapist) return false;
    if((therapist.leave||[]).indexOf(dateISO)>=0) return false;
    var dow=new Date(dateISO+'T12:00:00').getDay();
    if((therapist.days||[]).indexOf(dow)<0) return false;
    return toMin(start)>=toMin(therapist.start||'09:00') && toMin(end)<=toMin(therapist.end||'18:00');
  }
  function localAnalysis(appts, waitlist){
    var s=stats(appts); var tips=[];
    if(s.noShowRate>=15) tips.push('noShowHigh');
    var busy=Object.keys(s.byHour).sort(function(a,b){return s.byHour[b]-s.byHour[a];})[0];
    if(busy) tips.push('busyHour:'+busy);
    if((waitlist||[]).length>=5) tips.push('waitlistLong');
    if(!tips.length) tips.push('stable');
    return {stats:s,tips:tips};
  }
  return {VERSION:VERSION,toMin:toMin,overlaps:overlaps,findConflicts:findConflicts,
    validateAppointment:validateAppointment,addDays:addDays,followupList:followupList,
    sortWaitlist:sortWaitlist,stats:stats,csvEscape:csvEscape,toCSV:toCSV,
    anonymizeAggregate:anonymizeAggregate,sanitizeExport:sanitizeExport,
    fillTemplate:fillTemplate,withinSchedule:withinSchedule,localAnalysis:localAnalysis};
});
