/* Whole-site counters. One number per day per event. Nothing about the visitor is sent or stored. Each event is sent once per visit. */
(function(){
  var U = "https://jacakuicfwclkvjzxdgh.supabase.co/functions/v1/sj-count", ok = /^(www\.)?soccersjourney\.com$/.test(location.hostname), sent = {};
  window.sjHit = function(ev){ if(!ok || sent[ev]) return; sent[ev] = 1;
    try{ var b = JSON.stringify({ fn:"hit", body:{ event: ev } });
      if(navigator.sendBeacon) navigator.sendBeacon(U, new Blob([b], { type:"text/plain" }));
      else fetch(U, { method:"POST", headers:{ "Content-Type":"text/plain" }, body:b, keepalive:true }).catch(function(){}); }catch(e){} };
})();
