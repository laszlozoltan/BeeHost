/* Látogatottság (GoatCounter) – ugyanaz a megoldás, mint a laszlozoltan.github.io/personal oldalon.
   - Minden oldalletöltést elküld a GoatCounternek (útvonal: /BeeHost/…), de csak az éles GitHub Pages címen.
   - A lábléc alá kiírja az adott oldal megtekintéseinek számát
     (GoatCounterben kell: Settings → "Allow adding visitor counts on your website" – a személyes oldalhoz már be van kapcsolva).
   - A főoldalon havi oszlopdiagramot rajzol az elmúlt 12 hónap látogatóiról: stats/visits.json,
     amelyet naponta a .github/workflows/visit-stats.yml frissít ({updated, days:{"YYYY-MM-DD":látogatók}}). */
(function(){
  var GC_CODE = "laszlozoltan";
  var LIVE = location.hostname === "laszlozoltan.github.io";
  var TX = {
    hu:{views:"Az oldal megtekintései: {n}", vis_h:"Látogatók az elmúlt évben", vis_cap:"Havi látogatószám a teljes BeeHost-honlapon · összesen {n} · frissítve: {d}"},
    ro:{views:"Vizualizări ale paginii: {n}", vis_h:"Vizitatori în ultimul an", vis_cap:"Vizitatori lunari, întregul site BeeHost · total {n} · actualizat: {d}"},
    en:{views:"Page views: {n}", vis_h:"Visitors in the past year", vis_cap:"Monthly visitors, whole BeeHost site · total {n} · updated {d}"}
  };
  function lang(){ var c=document.body.className.match(/lang-(hu|ro|en)/); return c?c[1]:"hu"; }
  function t(k){ return TX[lang()][k]; }

  /* 1) számlálás */
  if(LIVE && GC_CODE){
    var sc=document.createElement("script"); sc.async=true; sc.src="https://gc.zgo.at/count.js";
    sc.setAttribute("data-goatcounter","https://"+GC_CODE+".goatcounter.com/count");
    document.head.appendChild(sc);
  }

  /* 2) oldalankénti megtekintésszám a láblécben */
  var views=null, nViews=null;
  function drawViews(){ if(views && nViews!=null){ views.textContent=t("views").replace("{n}", nViews); views.hidden=false; } }
  if(LIVE && GC_CODE){
    var f=document.querySelector("footer .wrap");
    if(f){ views=document.createElement("span"); views.className="views"; views.hidden=true; f.appendChild(views);
      var p=location.pathname.replace(/index\.html$/,"");
      fetch("https://"+GC_CODE+".goatcounter.com/counter/"+encodeURIComponent(p)+".json")
        .then(function(r){ return r.ok ? r.json() : r.status===404 ? {count:"1"} : Promise.reject(r.status); })
        .then(function(j){ nViews=j.count; drawViews(); }).catch(function(){});
    }
  }

  /* 3) havi látogatói diagram (csak ahol van <section id="latogatok">) */
  var box=document.getElementById("latogatok"), data=null;
  function drawChart(){
    if(!box || !data) return;
    var L=lang(), now=new Date(), months=[], i;
    for(i=11;i>=0;i--){ var d=new Date(now.getFullYear(), now.getMonth()-i, 1);
      months.push({k:d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0"), d:d, n:0}); }
    var idx={}; months.forEach(function(m,i){ idx[m.k]=i; });
    Object.keys(data.days||{}).forEach(function(day){ var i=idx[day.slice(0,7)]; if(i!==undefined) months[i].n += data.days[day]; });
    var max=Math.max.apply(null,[1].concat(months.map(function(m){return m.n;}))), total=months.reduce(function(a,m){return a+m.n;},0);
    var W=600,H=190,top=18,bot=22,bw=W/12,ch=H-top-bot;
    var fmtM=new Intl.DateTimeFormat(L,{month:"short"}), fmtN=new Intl.NumberFormat(L);
    var bars=months.map(function(m,i){ var h=Math.round(m.n/max*ch), x=i*bw+6, y=top+ch-h;
      var lab=fmtM.format(m.d).replace(/\.$/,"")+(m.d.getMonth()===0||i===0 ? " ’"+String(m.d.getFullYear()).slice(2) : "");
      return '<g><title>'+lab+': '+fmtN.format(m.n)+'</title><rect class="bar'+(i===11?' cur':'')+'" x="'+x+'" y="'+y+'" width="'+(bw-12)+'" height="'+Math.max(h, m.n?1:0)+'" rx="2"/>'
        +'<text x="'+(x+(bw-12)/2)+'" y="'+(y-5)+'" text-anchor="middle">'+(m.n?fmtN.format(m.n):'')+'</text>'
        +'<text x="'+(x+(bw-12)/2)+'" y="'+(H-6)+'" text-anchor="middle">'+lab+'</text></g>'; }).join("");
    var upd=data.updated ? new Date(data.updated).toLocaleDateString(L) : "–";
    box.querySelector(".vis-body").innerHTML='<h3>'+t("vis_h")+'</h3>'
      +'<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+t("vis_h")+'"><line x1="0" x2="'+W+'" y1="'+(top+ch+.5)+'" y2="'+(top+ch+.5)+'" stroke="var(--line)"/>'+bars+'</svg>'
      +'<p class="note">'+t("vis_cap").replace("{n}",fmtN.format(total)).replace("{d}",upd)+'</p>';
    box.hidden=false;
  }
  if(box){
    fetch("stats/visits.json",{cache:"no-cache"}).then(function(r){ return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function(j){ data=j; drawChart(); }).catch(function(){});
  }

  /* nyelvváltáskor újraírjuk a feliratokat */
  new MutationObserver(function(){ drawViews(); drawChart(); }).observe(document.body,{attributes:true,attributeFilter:["class"]});
})();
