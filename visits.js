
/* visits.js — Suivi des visiteurs (localStorage, sans backend) */
(function(){
  var VISITS_KEY = "lgdVisits";
  var MAX_VISITS = 300;
  var SESSION_KEY = "lgdSessionId";
  var IP_KEY = "lgdCachedIp";

  function getVisits(){ try{ return JSON.parse(localStorage.getItem(VISITS_KEY) || "[]"); }catch(e){ return []; } }
  function saveVisits(list){ try{ localStorage.setItem(VISITS_KEY, JSON.stringify(list.slice(-MAX_VISITS))); }catch(e){} }

  function getSessionId(){
    var id = sessionStorage.getItem(SESSION_KEY);
    if(!id){ id = "s" + Date.now().toString(36) + Math.random().toString(36).slice(2,7); sessionStorage.setItem(SESSION_KEY, id); }
    return id;
  }

  function parseDevice(){
    var ua = navigator.userAgent;
    var device = "desktop", os = "?", browser = "?";
    if(/Android/i.test(ua)){ device = "mobile"; os = "Android"; }
    else if(/iPhone|iPad|iPod/i.test(ua)){ device = "mobile"; os = "iOS"; }
    else if(/Windows/i.test(ua)){ os = "Windows"; }
    else if(/Mac OS X/i.test(ua)){ os = "macOS"; }
    else if(/Linux/i.test(ua)){ os = "Linux"; }
    if(/Edg\//.test(ua)) browser = "Edge";
    else if(/Chrome\//.test(ua) && !/OPR/.test(ua)) browser = "Chrome";
    else if(/Firefox\//.test(ua)) browser = "Firefox";
    else if(/Safari\//.test(ua)) browser = "Safari";
    var m = ua.match(/(Chrome|Firefox|Safari|Edg)\/([\d]+)/);
    if(m) browser += " " + m[2];
    return { device: device, os: os, browser: browser };
  }

  function currentUserInfo(){
    try{
      var u = JSON.parse(localStorage.getItem("lgdCurrentUser") || "null");
      if(u && u.nom) return { nom: u.nom, tel: u.tel || "" };
      if(sessionStorage.getItem("lgdAdminAuth") === "1") return { nom: "Admin", tel: "admin" };
    }catch(e){}
    return null;
  }

  function fetchIpInfo(){
    return new Promise(function(resolve){
      var cached = null;
      try{ cached = JSON.parse(sessionStorage.getItem(IP_KEY) || "null"); }catch(e){}
      if(cached && Date.now() - cached.ts < 3600000){ resolve(cached.info); return; }
      var timeout = setTimeout(function(){
        resolve({ ip:"", country:"", countryCode:"", city:"", region:"" });
      }, 4000);
      fetch("https://ipwho.is/").then(function(r){ return r.json(); }).then(function(info){
        clearTimeout(timeout);
        if(!info || info.success === false){
          resolve({ ip:"", country:"", countryCode:"", city:"", region:"" });
          return;
        }
        var infoClean = {
          ip: info.ip || "",
          country: info.country || "",
          countryCode: info.country_code || "",
          city: info.city || "",
          region: info.region || ""
        };
        try{ sessionStorage.setItem(IP_KEY, JSON.stringify({ ts: Date.now(), info: infoClean })); }catch(e){}
        resolve(infoClean);
      }).catch(function(){
        clearTimeout(timeout);
        resolve({ ip:"", country:"", countryCode:"", city:"", region:"" });
      });
    });
  }

  function getPageName(){
    return (location.pathname.split("/").pop() || "index.html");
  }

  function updateSession(patch){
    var visits = getVisits();
    var id = getSessionId();
    var v = null;
    for(var i=0;i<visits.length;i++){ if(visits[i].sessionId === id){ v = visits[i]; break; } }
    if(!v){
      var dev = parseDevice();
      v = {
        sessionId: id,
        start: Date.now(),
        lastSeen: Date.now(),
        duration: 0,
        pages: [],
        ip: "",
        country: "",
        city: "",
        device: dev.device,
        os: dev.os,
        browser: dev.browser,
        referrer: document.referrer || "direct"
      };
      visits.push(v);
    }
    if(patch){ for(var k in patch){ if(patch.hasOwnProperty(k)) v[k] = patch[k]; } }
    v.lastSeen = Date.now();
    v.duration = Math.round((v.lastSeen - v.start) / 1000);
    v.user = currentUserInfo();
    saveVisits(visits);
    return v;
  }

  function addPage(){
    var visits = getVisits();
    var id = getSessionId();
    var v = null;
    for(var i=0;i<visits.length;i++){ if(visits[i].sessionId === id){ v = visits[i]; break; } }
    if(v){
      var page = getPageName();
      if(!v.pages) v.pages = [];
      if(v.pages[v.pages.length - 1] !== page){
        v.pages.push(page);
        if(v.pages.length > 40) v.pages = v.pages.slice(-40);
      }
      saveVisits(visits);
    }
  }

  async function init(){
    if(document.body.getAttribute("data-page") === "admin") return;
    var v = updateSession();
    addPage();
    if(!v.ip){
      try{
        var info = await fetchIpInfo();
        if(info && info.ip){
          updateSession({
            ip: info.ip,
            country: info.country,
            countryCode: info.countryCode,
            city: info.city,
            region: info.region
          });
        }
      }catch(e){}
    }
    setInterval(function(){
      if(document.visibilityState === "visible") updateSession();
    }, 60000);
    document.addEventListener("visibilitychange", function(){
      if(document.visibilityState === "hidden") updateSession();
    });
    window.addEventListener("beforeunload", function(){ updateSession(); });
  }

  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.lgdGetVisits = getVisits;
  window.lgdClearVisits = function(){ localStorage.removeItem(VISITS_KEY); };
})();
