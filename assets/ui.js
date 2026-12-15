/* small UI helpers shared by the tool pages */
function $(id){ return document.getElementById(id); }
function pv(id){ return CIS.toPence($(id).value); }
function h(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function todayIso(){ var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function ld(d){ return CIS.dayName(d) + ' ' + CIS.longDate(d); }
function bind(ids, fn){ ids.forEach(function(id){ var el = $(id); if (el) { el.addEventListener('input', fn); el.addEventListener('change', fn); } }); fn(); }
