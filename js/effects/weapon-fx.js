/* ══════════════════════════════════════════════════════════════
   WEAPON FX ENGINE  (js/effects/weapon-fx.js)
   Efek senjata berbasis <canvas>, cara kerja slash mengikuti Fruit Ninja:
     • sebuah "kepala" bilah bergerak cepat sepanjang lintasan (garis / kurva),
     • jejaknya adalah pita (ribbon) yang meruncing: tebal di kepala, tipis di ekor,
     • jejak hidup singkat lalu memudar, diikuti percikan (splatter) di titik potong.
   Warna dikalibrasi ke tema terang industrial (#dcdedc, ink #121416, cyan #14a8d8, merah #d42b2b, amber #c76a00):
   tanpa glow neon & tanpa inti putih murni — tepi ink tegas + badan aksen + highlight tipis.
   Dipanggil dari _wpnTouchFx(id,cx,cy) di answer-fx.js.
   ══════════════════════════════════════════════════════════════ */
const WFX_INK="#121416";
/* aksen per senjata (sudah dikalibrasi untuk latar terang) */
const WFX_COL={
  cyan:  {main:"#14a8d8",dark:"#0b6f93",light:"#8fdcf3"},
  amber: {main:"#c76a00",dark:"#7a4000",light:"#f2b25c"},
  red:   {main:"#d42b2b",dark:"#7d1212",light:"#f08a8a"},
  steel: {main:"#5d6a73",dark:"#2b3338",light:"#b9c3c9"},
  green: {main:"#1f7a45",dark:"#0f4526",light:"#7fcf9f"},
  purple:{main:"#7a3fb0",dark:"#46206c",light:"#c6a2e6"},
  yellow:{main:"#e0a800",dark:"#7a5c00",light:"#ffe27a"},
  pink:  {main:"#c93a78",dark:"#6e1b40",light:"#f2a0c3"}
};

const WpnFX=(function(){
  let cv=null,ctx=null,items=[],raf=0,last=0,dpr=1,resizeRaf=0;

  function ensure(){
    if(cv&&cv.isConnected)return;
    cv=document.createElement("canvas");
    cv.id="wpn-fx-canvas";
    cv.style.cssText="position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:20005;will-change:contents;";
    document.body.appendChild(cv);
    try{ ctx=cv.getContext("2d",{alpha:true,desynchronized:true})||cv.getContext("2d"); }catch(e){ ctx=cv.getContext("2d"); }
    resize();
  }
  function resize(){
    if(!cv)return;
    dpr=Math.min(1.5,window.devicePixelRatio||1);   // kanvas efek: 1,5× cukup tajam, ±44% lebih sedikit piksel diisi per frame
    cv.width=Math.round(window.innerWidth*dpr);
    cv.height=Math.round(window.innerHeight*dpr);
  }
  window.addEventListener("resize",function(){ if(resizeRaf)return; resizeRaf=requestAnimationFrame(function(){ resizeRaf=0; resize(); }); },{passive:true});

  function opacity(){let o=shopData&&shopData.weaponFxOpacity!=null?Number(shopData.weaponFxOpacity):1;return isNaN(o)?1:o;}
  function scale(){let s=shopData&&shopData.weaponFxSize!=null?Number(shopData.weaponFxSize):1;return isNaN(s)||s<=0?1:s;}

  function frame(t){
    if(!cv||!cv.isConnected){raf=0;items.length=0;return;}
    let dt=Math.min(50,Math.max(0,t-(last||t)));last=t;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,window.innerWidth,window.innerHeight);
    ctx.globalAlpha=opacity();
    let S=scale(), w=0;
    for(let i=0;i<items.length;i++){
      let it=items[i];
      if(it.delay>0){it.delay-=dt;items[w++]=it;continue;}
      it.age+=dt;
      if(it.age>=it.life)continue;
      ctx.save();
      try{it.draw(ctx,it.age/it.life,it.age,S);}catch(e){}
      ctx.restore();
      items[w++]=it;
    }
    items.length=w;
    if(w){raf=requestAnimationFrame(frame);}
    else{raf=0;last=0;ctx.clearRect(0,0,window.innerWidth,window.innerHeight);}
  }
  function add(life,delay,draw){
    ensure();
    items.push({life:life,delay:delay||0,age:0,draw:draw});
    if(!raf){last=0;raf=requestAnimationFrame(frame);}
  }
  function clear(){items=[];if(ctx&&cv)ctx.clearRect(0,0,window.innerWidth,window.innerHeight);}

  /* ── helpers ── */
  const ease={
    out:function(x){return 1-Math.pow(1-x,3);},
    outQ:function(x){return 1-Math.pow(1-x,5);},
    inOut:function(x){return x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2;}
  };

  /* Titik pada kurva kuadrat (p0,c,p1) */
  function qpt(p0,c,p1,u){
    let a=1-u;
    return {x:a*a*p0.x+2*a*u*c.x+u*u*p1.x, y:a*a*p0.y+2*a*u*c.y+u*u*p1.y};
  }

  /* ── PITA SLASH (inti efek ala Fruit Ninja) ──
     Lintasan = kurva kuadrat p0→p1 (c = titik kontrol; bengkok kecil memberi kesan ayunan tangan).
     headDur : lama kepala menempuh lintasan (ms), tail : lama jejak bertahan (ms).
     Pita digambar sebagai poligon meruncing dari N sampel; tebal tiap sampel = f(umur sampel, posisi). */
  function slash(o){
    let p0=o.from,p1=o.to,c=o.ctrl||{x:(p0.x+p1.x)/2,y:(p0.y+p1.y)/2};
    let col=o.col||WFX_COL.cyan, W=o.width||10, headDur=o.head||110, tail=o.tail||200;
    let life=headDur+tail, N=28, TRAIL=0.82;
    add(life,o.delay||0,function(g,u,age,S){
      let h=ease.outQ(Math.min(1,age/headDur));                       // posisi kepala 0→1 (melesat lalu melambat)
      let k=age<=headDur?0:ease.inOut(Math.min(1,(age-headDur)/tail)); // fase ekor "tersedot" setelah kepala berhenti
      let t0=(Math.max(0,h-TRAIL))*(1-k)+k*h;                          // posisi ujung ekor
      let fade=1-k*k;
      if(h-t0<0.004)return;
      let pts=[];
      for(let i=0;i<=N;i++)pts.push(qpt(p0,c,p1,t0+(h-t0)*(i/N)));
      let L=[],R=[],wmax=W*S*(1-k*0.45);
      for(let i=0;i<=N;i++){
        let q=pts[Math.min(N,i+1)], r=pts[Math.max(0,i-1)];
        let dx=q.x-r.x,dy=q.y-r.y,d=Math.hypot(dx,dy)||1;
        let nx=-dy/d,ny=dx/d, f=i/N;
        let w=wmax*Math.pow(f,0.8);                                   // runcing di ekor, tebal di kepala
        if(f>0.93)w*=1-(f-0.93)/0.07*0.55;                            // ujung kepala sedikit membulat
        L.push([pts[i].x+nx*w/2,pts[i].y+ny*w/2]);
        R.push([pts[i].x-nx*w/2,pts[i].y-ny*w/2]);
      }
      function ribbon(sc,fill,alpha){
        g.globalAlpha=opacity()*fade*alpha;g.fillStyle=fill;g.beginPath();
        for(let i=0;i<=N;i++){let m=pts[i];let x=m.x+(L[i][0]-m.x)*sc,y=m.y+(L[i][1]-m.y)*sc;i?g.lineTo(x,y):g.moveTo(x,y);}
        for(let i=N;i>=0;i--){let m=pts[i];g.lineTo(m.x+(R[i][0]-m.x)*sc,m.y+(R[i][1]-m.y)*sc);}
        g.closePath();g.fill();
      }
      ribbon(1.22,WFX_INK,0.95);      // tepi ink tegas (kontras di latar terang)
      ribbon(1.0,col.main,1);          // badan aksen
      ribbon(0.46,col.light,1);        // sorot terang
      ribbon(0.15,"#ffffff",1);        // kilap tipis di inti bilah
      let hd=pts[N];
      g.globalAlpha=opacity()*fade;g.fillStyle="#fff";g.strokeStyle=WFX_INK;g.lineWidth=1.2;
      g.beginPath();g.arc(hd.x,hd.y,Math.max(1.6,wmax*0.2),0,Math.PI*2);g.fill();g.stroke();
    });
  }

  /* Garis lurus tipis (untuk Rebellion judgment cut, laser, tracer) */
  function line(o){
    let p0=o.from,p1=o.to,col=o.col||WFX_COL.cyan,W=o.width||3,dur=o.dur||260;
    add(dur,o.delay||0,function(g,u,age,S){
      let grow=Math.min(1,u/0.22), fade=u<0.4?1:1-(u-0.4)/0.6;
      let a={x:p0.x+(p1.x-p0.x)*Math.max(0,(u-0.35)/0.65*0.9),y:p0.y+(p1.y-p0.y)*Math.max(0,(u-0.35)/0.65*0.9)};
      let b={x:p0.x+(p1.x-p0.x)*ease.outQ(grow),y:p0.y+(p1.y-p0.y)*ease.outQ(grow)};
      g.lineCap="round";
      g.globalAlpha=opacity()*fade;
      g.strokeStyle=WFX_INK;g.lineWidth=(W+2.4)*S;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();
      g.strokeStyle=col.main;g.lineWidth=W*S;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();
      g.strokeStyle="#fff";g.lineWidth=Math.max(1,W*0.35*S);g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();
    });
  }

  /* Partikel serpihan (diamond / shard / kotak) — percikan setelah tebasan */
  function sparks(o){
    let n=o.n||10,col=o.col||WFX_COL.cyan,spread=o.spread||Math.PI*2,base=o.angle||0,
        speed=o.speed||[70,160],size=o.size||[3,6],dur=o.dur||420,grav=o.grav==null?260:o.grav,
        delay=o.delay||0,kind=o.kind||"shard";
    let ps=[];
    for(let i=0;i<n;i++){
      let a=base+(Math.random()-0.5)*spread, v=speed[0]+Math.random()*(speed[1]-speed[0]);
      ps.push({vx:Math.cos(a)*v,vy:Math.sin(a)*v,s:size[0]+Math.random()*(size[1]-size[0]),
        r:Math.random()*Math.PI,vr:(Math.random()-0.5)*14,c:Math.random()<0.5?col.main:col.dark,l:0.6+Math.random()*0.4});
    }
    add(dur,delay,function(g,u,age,S){
      let t=age/1000;
      ps.forEach(function(p){
        let life=u/p.l; if(life>=1)return;
        let x=o.x+p.vx*t*(1-0.45*t), y=o.y+p.vy*t+0.5*grav*t*t;
        let s=p.s*S*(1-life*0.7);
        g.globalAlpha=opacity()*(1-life*life);
        g.translate(x,y);g.rotate(p.r+p.vr*t);
        g.fillStyle=p.c;g.strokeStyle=WFX_INK;g.lineWidth=1;
        g.beginPath();
        if(kind==="square"){g.rect(-s,-s,s*2,s*2);}
        else if(kind==="streak"){g.rect(-s*2.4,-s*0.28,s*4.8,s*0.56);}
        else{g.moveTo(0,-s*1.5);g.lineTo(s*0.8,0);g.lineTo(0,s*1.5);g.lineTo(-s*0.8,0);g.closePath();}
        g.fill();g.stroke();
        g.setTransform(dpr,0,0,dpr,0,0);
      });
    });
  }

  /* Cincin tekanan (gelombang kejut) — kotak-bulat tegas, bukan glow */
  function ring(o){
    let col=o.col||WFX_COL.amber,r0=o.r0||10,r1=o.r1||90,W=o.width||5,dur=o.dur||420,sy=o.squash==null?1:o.squash;
    add(dur,o.delay||0,function(g,u,age,S){
      let e=ease.outQ(u),r=(r0+(r1-r0)*e)*S;
      g.globalAlpha=opacity()*(1-u);
      g.save();g.translate(o.x,o.y);g.scale(1,sy);
      g.strokeStyle=WFX_INK;g.lineWidth=(W+2.5)*(1-u*0.6)*S;g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();
      g.strokeStyle=col.main;g.lineWidth=W*(1-u*0.6)*S;g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();
      g.restore();
    });
  }

  /* Bintang kilat (muzzle flash / glint) */
  function star(o){
    let col=o.col||WFX_COL.yellow,R=o.r||26,pts=o.points||4,dur=o.dur||160,rot=o.rot||0;
    add(dur,o.delay||0,function(g,u,age,S){
      let e=u<0.3?u/0.3:1-(u-0.3)/0.7, r=R*S*e;
      g.globalAlpha=opacity();
      g.translate(o.x,o.y);g.rotate(rot);
      g.beginPath();
      for(let i=0;i<pts*2;i++){
        let a=i*Math.PI/pts-Math.PI/2, rr=i%2?r*0.28:r;
        i?g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr):g.moveTo(Math.cos(a)*rr,Math.sin(a)*rr);
      }
      g.closePath();
      g.fillStyle=col.light;g.strokeStyle=WFX_INK;g.lineWidth=2;g.fill();g.stroke();
      g.beginPath();g.arc(0,0,Math.max(1,r*0.22),0,Math.PI*2);g.fillStyle="#fff";g.fill();
    });
  }

  /* Retakan radial (hammer / punch / bonk) */
  function cracks(o){
    let col=o.col||WFX_COL.amber,n=o.n||7,len=o.len||70,dur=o.dur||460;
    let rays=[];
    for(let i=0;i<n;i++){
      let a=(i/n)*Math.PI*2+Math.random()*0.5, segs=[], x=0,y=0, L=len*(0.6+Math.random()*0.6);
      for(let k=0;k<4;k++){a+=(Math.random()-0.5)*0.7;x+=Math.cos(a)*L/4;y+=Math.sin(a)*L/4;segs.push({x:x,y:y});}
      rays.push(segs);
    }
    add(dur,o.delay||0,function(g,u,age,S){
      let grow=ease.outQ(Math.min(1,u/0.3)), fade=u<0.55?1:1-(u-0.55)/0.45;
      g.globalAlpha=opacity()*fade;g.translate(o.x,o.y);g.lineJoin="miter";g.lineCap="butt";
      [WFX_INK,col.main].forEach(function(c,pass){
        g.strokeStyle=c;g.lineWidth=(pass?2.2:4.4)*S;
        rays.forEach(function(sg){
          g.beginPath();g.moveTo(0,0);
          let upto=Math.max(1,Math.ceil(sg.length*grow));
          for(let i=0;i<upto;i++)g.lineTo(sg[i].x*S*(i===upto-1?grow:1),sg[i].y*S*(i===upto-1?grow:1));
          g.stroke();
        });
      });
    });
  }

  /* Hati (outline tegas) */
  function heart(o){
    let col=o.col||WFX_COL.pink,s=o.s||14,dur=o.dur||640,dx=o.dx||0,dy=o.dy||-70;
    add(dur,o.delay||0,function(g,u,age,S){
      let e=ease.out(u),x=o.x+dx*e,y=o.y+dy*e-Math.sin(u*Math.PI)*12,sz=s*S*(0.6+0.5*Math.sin(Math.min(1,u*2)*Math.PI*0.5))*(1-u*0.25);
      g.globalAlpha=opacity()*(u<0.7?1:1-(u-0.7)/0.3);
      g.translate(x,y);g.scale(sz/10,sz/10);
      g.beginPath();g.moveTo(0,4);g.bezierCurveTo(-12,-4,-6,-13,0,-6);g.bezierCurveTo(6,-13,12,-4,0,4);g.closePath();
      g.fillStyle=col.main;g.strokeStyle=WFX_INK;g.lineWidth=1.6;g.fill();g.stroke();
      g.beginPath();g.arc(-3.4,-6,1.5,0,Math.PI*2);g.fillStyle="#fff";g.fill();
    });
  }

  /* Lingkaran rune (bookmagic) */
  function rune(o){
    let col=o.col||WFX_COL.purple,r=o.r||52,dur=o.dur||560;
    add(dur,o.delay||0,function(g,u,age,S){
      let e=ease.outQ(Math.min(1,u/0.35)),fade=u<0.6?1:1-(u-0.6)/0.4,R=r*S*e;
      g.globalAlpha=opacity()*fade;g.translate(o.x,o.y);g.rotate(u*1.6);
      [[WFX_INK,5],[col.main,2.4]].forEach(function(p){
        g.strokeStyle=p[0];g.lineWidth=p[1]*S;
        g.beginPath();g.arc(0,0,R,0,Math.PI*2);g.stroke();
        g.beginPath();
        for(let i=0;i<6;i++){let a=i*Math.PI/3;i?g.lineTo(Math.cos(a)*R*0.78,Math.sin(a)*R*0.78):g.moveTo(Math.cos(a)*R*0.78,Math.sin(a)*R*0.78);}
        g.closePath();g.stroke();
      });
    });
  }

  /* Retakan dimensi (Rebellion): garis tipis yang membuka celah lalu menutup — bertahan lebih lama dari jejak slash */
  function crack(o){
    let col=o.col||WFX_COL.red, dur=o.dur||720, gap=o.gap||3.2;
    let dx=Math.cos(o.ang),dy=Math.sin(o.ang),nx=-dy,ny=dx,h=o.len/2;
    add(dur,o.delay||0,function(g,u,age,S){
      let open=u<0.18?ease.outQ(u/0.18):1-ease.inOut((u-0.18)/0.82)*0.85;       // celah membuka cepat, menutup pelan
      let fade=u<0.55?1:1-(u-0.55)/0.45;
      let grow=ease.outQ(Math.min(1,u/0.12));                                    // panjang retakan tumbuh dari titik tengah
      let L=h*grow, gp=gap*open*S;
      let ax=o.x-dx*L,ay=o.y-dy*L,bx=o.x+dx*L,by=o.y+dy*L;
      g.globalAlpha=opacity()*fade;
      // isi celah (gelap kemerahan, runcing di ujung)
      g.fillStyle=col.dark;g.beginPath();
      g.moveTo(ax,ay);g.lineTo(o.x+nx*gp,o.y+ny*gp);g.lineTo(bx,by);g.lineTo(o.x-nx*gp,o.y-ny*gp);g.closePath();g.fill();
      // tepi celah
      g.lineCap="round";
      g.strokeStyle=WFX_INK;g.lineWidth=2.2*S;g.beginPath();g.moveTo(ax,ay);g.lineTo(o.x+nx*gp,o.y+ny*gp);g.lineTo(bx,by);g.lineTo(o.x-nx*gp,o.y-ny*gp);g.closePath();g.stroke();
      // garis terang tipis di tengah (hanya saat awal)
      if(u<0.35){g.globalAlpha=opacity()*(1-u/0.35);g.strokeStyle=col.light;g.lineWidth=1.4*S;g.beginPath();g.moveTo(ax,ay);g.lineTo(bx,by);g.stroke();}
    });
  }

  return {add:add,slash:slash,line:line,sparks:sparks,ring:ring,star:star,cracks:cracks,heart:heart,rune:rune,crack:crack,clear:clear,ease:ease};
})();

/* ── Tag teks senjata dinonaktifkan agar efek sentuhan murni visual tanpa teks ramai ── */
function _wpnTag(){ return null; }
function _wpnEnsureTagKf(){
  if(document.getElementById("wpn-tag-kf"))return;
  let s=document.createElement("style");s.id="wpn-tag-kf";
  s.textContent="@keyframes wpnTagIn{0%{opacity:0;transform:translate(-50%,-30%) scale(.7);}18%{opacity:1;transform:translate(-50%,-70%) scale(1.06);}30%{transform:translate(-50%,-80%) scale(1);}75%{opacity:1;}100%{opacity:0;transform:translate(-50%,-190%) scale(.95);}}"
    +"@keyframes wpnKeyIn{0%{opacity:0;transform:translateY(8px) scale(.8);}20%{opacity:1;transform:translateY(0) scale(1);}70%{opacity:1;}100%{opacity:0;transform:translateY(-26px) scale(.95);}}";
  document.head.appendChild(s);
}

/* ══════════════════════════════════════════════════════════════
   DEFINISI EFEK PER SENJATA
   ══════════════════════════════════════════════════════════════ */
let _wpnSlashFlip=1; // arah ayunan bergantian kiri↔kanan seperti swipe nyata
function _wpnDir(base,jit){ // sudut ayunan (rad) dengan sedikit variasi
  return base+(Math.random()-0.5)*(jit||0.35);
}
function _wpnAxis(cx,cy,ang,len,bend){ // dua titik + titik kontrol melewati (cx,cy)
  let dx=Math.cos(ang),dy=Math.sin(ang),b=bend==null?len*0.12:bend;
  return {
    from:{x:cx-dx*len*0.5,y:cy-dy*len*0.5},
    to:{x:cx+dx*len*0.5,y:cy+dy*len*0.5},
    ctrl:{x:cx-dy*b,y:cy+dx*b}
  };
}

const WPN_FX_DEFS={
  /* ── C tier ── */
  keyboard:function(cx,cy){
    _wpnEnsureTagKf();
    const keys=["XP","A","B","C","↵","+2%","OK"];
    let C=WFX_COL.steel;
    keys.forEach(function(k,i){
      let el=document.createElement("div");
      let x=cx+(i-3)*40+(Math.random()-0.5)*16,y=cy-16+Math.random()*26;
      el.style.cssText="position:fixed;left:"+x+"px;top:"+y+"px;pointer-events:none;z-index:20010;"
        +"font-family:'Share Tech Mono',monospace;font-size:13px;font-weight:700;color:"+WFX_INK+";"
        +"background:#f3f4f3;border:2px solid "+WFX_INK+";border-bottom-width:4px;padding:3px 7px;min-width:14px;text-align:center;"
        +"opacity:0;animation:wpnKeyIn .6s ease-out "+(i*0.05)+"s forwards;";
      el.textContent=k;
      document.body.appendChild(el);
      setTimeout(function(){el.remove();},900+i*50);
    });
    WpnFX.sparks({x:cx,y:cy,n:6,col:C,speed:[40,90],size:[2,3.5],dur:360,kind:"square",angle:-Math.PI/2,spread:1.6,grav:120});
  },

  cutter:function(cx,cy){ // gunting: dua tebasan menyilang cepat
    let C=WFX_COL.steel;
    [-1,1].forEach(function(s,i){
      let a=_wpnAxis(cx,cy,s*0.7+Math.PI,150,s*14);
      WpnFX.slash({from:a.from,to:a.to,ctrl:a.ctrl,col:C,width:9,head:80,tail:170,delay:i*55});
    });
    WpnFX.sparks({x:cx,y:cy,n:7,col:C,delay:90,speed:[60,130],size:[2,4],dur:380,kind:"streak"});
  },

  pistol:function(cx,cy){
    let C=WFX_COL.yellow, vw=window.innerWidth;
    let sx=Math.max(0,cx-vw*0.45);
    WpnFX.line({from:{x:sx,y:cy},to:{x:cx+60,y:cy},col:C,width:4,dur:230});
    WpnFX.star({x:cx+60,y:cy,col:C,r:30,points:5,dur:190,delay:40,rot:0.3});
    WpnFX.sparks({x:cx+60,y:cy,n:6,col:C,speed:[80,170],size:[2,3.5],dur:330,kind:"streak",angle:0,spread:1.4,grav:200,delay:40});
  },

  hammer:function(cx,cy){
    let C=WFX_COL.amber;
    WpnFX.cracks({x:cx,y:cy,col:C,n:8,len:84,delay:70});
    WpnFX.ring({x:cx,y:cy,col:C,r0:8,r1:96,width:6,dur:440,delay:60,squash:0.62});
    /* ayunan palu turun dari atas */
    WpnFX.slash({from:{x:cx-26,y:cy-170},to:{x:cx,y:cy},ctrl:{x:cx-70,y:cy-70},col:C,width:16,head:90,tail:200});
    WpnFX.sparks({x:cx,y:cy,n:10,col:C,delay:80,speed:[80,190],size:[3,6],dur:480,angle:-Math.PI/2,spread:2.6});
  },

  /* ── B tier ── */
  punch:function(cx,cy){
    let C=WFX_COL.cyan;
    [0,1,2].forEach(function(i){WpnFX.ring({x:cx,y:cy,col:C,r0:6,r1:44+i*26,width:5-i,dur:380,delay:i*60});});
    WpnFX.cracks({x:cx,y:cy,col:C,n:6,len:60,delay:20});
    WpnFX.star({x:cx,y:cy,col:C,r:34,points:8,dur:200});
    WpnFX.sparks({x:cx,y:cy,n:8,col:C,speed:[70,150],size:[2.5,5],dur:420,kind:"square"});
  },

  katana:function(cx,cy){ // satu tebasan panjang bersih ala Fruit Ninja + percikan di titik potong
    let C=WFX_COL.cyan, ang=_wpnDir(-0.42,0.28);
    if(_wpnSlashFlip<0)ang=Math.PI+ang; _wpnSlashFlip*=-1;
    let a=_wpnAxis(cx,cy,ang,360,38);
    WpnFX.slash({from:a.from,to:a.to,ctrl:a.ctrl,col:C,width:15,head:120,tail:230});
    WpnFX.sparks({x:cx,y:cy,n:9,col:C,delay:50,angle:ang+Math.PI/2,spread:1.3,speed:[90,200],size:[2.5,5],dur:440,kind:"shard"});
    WpnFX.sparks({x:cx,y:cy,n:9,col:C,delay:50,angle:ang-Math.PI/2,spread:1.3,speed:[90,200],size:[2.5,5],dur:440,kind:"shard"});
  },

  ak47:function(cx,cy){
    let C=WFX_COL.amber, vw=window.innerWidth;
    for(let i=0;i<8;i++){
      let y=cy+(Math.random()-0.5)*90, x1=cx+(Math.random()-0.5)*vw*0.3;
      WpnFX.line({from:{x:Math.max(0,x1-vw*0.4),y:y+(Math.random()-0.5)*14},to:{x:x1+60,y:y},col:C,width:3,dur:210,delay:i*34});
      WpnFX.star({x:x1+60,y:y,col:C,r:12+Math.random()*8,points:4,dur:130,delay:i*34+70,rot:Math.random()});
    }
    WpnFX.sparks({x:cx,y:cy,n:10,col:C,speed:[60,150],size:[2,3.5],dur:420,kind:"streak",angle:0,spread:2.2,delay:60});
  },

  /* ── A tier ── */
  shotgun:function(cx,cy){
    let C=WFX_COL.amber;
    WpnFX.star({x:cx-30,y:cy,col:C,r:34,points:6,dur:180});
    for(let i=0;i<11;i++){
      let ang=(Math.random()-0.5)*0.9, d=110+Math.random()*130;
      let a=_wpnAxis(cx,cy,ang,d,0);
      WpnFX.line({from:{x:cx-20,y:cy},to:{x:cx-20+Math.cos(ang)*d,y:cy+Math.sin(ang)*d},col:C,width:3,dur:280,delay:i*14});
    }
    WpnFX.sparks({x:cx+60,y:cy,n:12,col:C,speed:[100,240],size:[2,4],dur:460,kind:"square",angle:0,spread:1.5,delay:40});
  },

  bomb:function(cx,cy){
    let C=WFX_COL.purple;
    WpnFX.ring({x:cx,y:cy,col:C,r0:10,r1:120,width:8,dur:520,delay:120});
    WpnFX.ring({x:cx,y:cy,col:WFX_COL.red,r0:4,r1:70,width:5,dur:380,delay:120});
    WpnFX.star({x:cx,y:cy,col:C,r:60,points:10,dur:260,delay:110});
    WpnFX.sparks({x:cx,y:cy,n:16,col:C,speed:[110,260],size:[3,6.5],dur:560,delay:120,kind:"shard"});
  },

  lightsaber:function(cx,cy){ // ayunan busur lebar (kepala bergerak melengkung)
    let C=WFX_COL.purple, flip=_wpnSlashFlip; _wpnSlashFlip*=-1;
    let R=130;
    WpnFX.slash({from:{x:cx-R*flip,y:cy+R*0.45},to:{x:cx+R*flip,y:cy-R*0.7},ctrl:{x:cx-R*0.2*flip,y:cy-R*1.15},col:C,width:20,head:150,tail:260});
    WpnFX.slash({from:{x:cx-R*0.9*flip,y:cy+R*0.55},to:{x:cx+R*1.1*flip,y:cy-R*0.4},ctrl:{x:cx,y:cy-R*0.85},col:{main:C.light,dark:C.main,light:"#fff"},width:9,head:150,tail:220,delay:30});
    WpnFX.sparks({x:cx,y:cy-R*0.3,n:12,col:C,speed:[60,150],size:[2,3.5],dur:420,kind:"streak",delay:70});
  },

  chainsaw:function(cx,cy){ // gergaji: zig-zag cepat + serpihan
    let C=WFX_COL.red;
    let n=5, step=44, x0=cx-n*step/2;
    for(let i=0;i<n;i++){
      let up=i%2===0;
      WpnFX.slash({from:{x:x0+i*step,y:cy+(up?26:-26)},to:{x:x0+(i+1)*step,y:cy+(up?-26:26)},col:C,width:9,head:45,tail:130,delay:i*38});
    }
    WpnFX.sparks({x:cx,y:cy,n:16,col:C,speed:[80,210],size:[2,4.5],dur:520,kind:"square",delay:60,angle:-Math.PI/2,spread:3});
    WpnFX.ring({x:cx,y:cy,col:C,r0:10,r1:70,width:4,dur:380,delay:50});
  },

  /* ── S tier ── */
  sword:function(cx,cy){ // tebasan vertikal berat dari atas + gelombang di tanah
    let C=WFX_COL.red, vh=window.innerHeight;
    WpnFX.slash({from:{x:cx-14,y:Math.max(0,cy-vh*0.45)},to:{x:cx+10,y:Math.min(vh,cy+vh*0.28)},ctrl:{x:cx-48,y:cy-40},col:C,width:20,head:110,tail:240});
    WpnFX.ring({x:cx+10,y:Math.min(vh-10,cy+vh*0.28),col:C,r0:8,r1:130,width:6,dur:460,delay:90,squash:0.28});
    WpnFX.sparks({x:cx+10,y:Math.min(vh-10,cy+vh*0.28),n:12,col:C,speed:[90,220],size:[2.5,5.5],dur:520,delay:90,angle:-Math.PI/2,spread:2.4});
  },

  dualsword:function(cx,cy){ // dua tebasan menyilang (X) + percikan benturan
    let C1=WFX_COL.red,C2=WFX_COL.cyan;
    let a=_wpnAxis(cx,cy,-0.72,300,26), b=_wpnAxis(cx,cy,0.72+Math.PI,300,-26);
    WpnFX.slash({from:a.from,to:a.to,ctrl:a.ctrl,col:C1,width:14,head:105,tail:230});
    WpnFX.slash({from:b.from,to:b.to,ctrl:b.ctrl,col:C2,width:14,head:105,tail:230,delay:70});
    WpnFX.star({x:cx,y:cy,col:WFX_COL.yellow,r:36,points:4,dur:220,delay:120,rot:0.4});
    WpnFX.sparks({x:cx,y:cy,n:14,col:C1,delay:120,speed:[100,230],size:[2.5,5],dur:480});
  },

  laser:function(cx,cy){
    let C=WFX_COL.red, vw=window.innerWidth;
    WpnFX.line({from:{x:0,y:cy},to:{x:vw,y:cy},col:C,width:5,dur:360});
    WpnFX.line({from:{x:0,y:cy+9},to:{x:vw,y:cy+9},col:{main:C.light,dark:C.main,light:"#fff"},width:2,dur:300,delay:30});
    WpnFX.star({x:cx,y:cy,col:C,r:30,points:6,dur:220,delay:60});
    WpnFX.sparks({x:cx,y:cy,n:10,col:C,speed:[60,150],size:[2,3.5],dur:420,kind:"streak",angle:-Math.PI/2,spread:3,delay:80});
  },

  rebellion:function(cx,cy){ /* VERGIL — JUDGMENT CUT: rentetan tebasan tipis menembus satu titik, meninggalkan retakan dimensi, lalu pecah. Tanpa flash & tanpa getaran. */
    if(window._currentRebToken)window._currentRebToken.active=false;
    let tok={active:true}; window._currentRebToken=tok;
    let curCombo=(typeof combo!=="undefined"?combo:0)||0;
    let C=curCombo>=25?{main:"#e01818",dark:"#4a0808",light:"#ffb0b0"}
        :curCombo>=12?{main:"#d42b2b",dark:"#5a0e0e",light:"#f4a0a0"}
        :{main:"#b83030",dark:"#4a1414",light:"#e8aaaa"};
    let cutCount=curCombo>=25?8:curCombo>=18?7:curCombo>=12?6:curCombo>=5?5:curCombo>=3?4:3;
    /* sudut dibagi merata lalu diacak urutannya; tiap tebasan lewat sedikit di samping pusat → pola menjari */
    let base=Math.random()*Math.PI, angs=[];
    for(let i=0;i<cutCount;i++)angs.push(base+i*Math.PI/cutCount+(Math.random()-0.5)*0.12);
    angs.sort(function(){return Math.random()-0.5;});
    let step=48;
    angs.forEach(function(a,i){
      setTimeout(function(){
        if(!tok.active)return;
        let off=(Math.random()-0.5)*26, nx=-Math.sin(a), ny=Math.cos(a);
        let px=cx+nx*off, py=cy+ny*off, len=300+Math.random()*180, dx=Math.cos(a), dy=Math.sin(a);
        let from={x:px-dx*len/2,y:py-dy*len/2}, to={x:px+dx*len/2,y:py+dy*len/2};
        WpnFX.slash({from:from,to:to,col:C,width:6,head:46,tail:150});         // bilah super cepat
        WpnFX.crack({x:px,y:py,ang:a,len:len*0.92,col:C,gap:2.6,dur:760,delay:40}); // retakan yang tertinggal
      },i*step);
    });
    let end=cutCount*step+70;
    setTimeout(function(){ // pecahan dimensi di akhir
      if(!tok.active)return;
      WpnFX.sparks({x:cx,y:cy,n:10+cutCount*2,col:C,speed:[90,230],size:[3,7],dur:620,kind:"shard",grav:140});
    },end);
  },

  crystal:function(){ /* tanpa efek sendiri — slot senjata menembak satu per satu */ },

  /* ── lainnya (kompatibilitas) ── */
  bonk:function(cx,cy){
    let C=WFX_COL.yellow;
    WpnFX.star({x:cx,y:cy,col:C,r:44,points:8,dur:240});
    WpnFX.ring({x:cx,y:cy,col:C,r0:10,r1:80,width:5,dur:380});
    WpnFX.sparks({x:cx,y:cy,n:8,col:C,speed:[70,150],size:[3,6],dur:440,kind:"square"});
  },
  knife:function(cx,cy){
    let C=WFX_COL.steel;
    [0,1].forEach(function(i){
      let a=_wpnAxis(cx,cy+(i-0.5)*26,-0.6+i*0.28,190,10);
      WpnFX.slash({from:a.from,to:a.to,ctrl:a.ctrl,col:C,width:8,head:70,tail:160,delay:i*60});
    });
    WpnFX.star({x:cx+50,y:cy-12,col:C,r:16,points:4,dur:200,delay:100});
  },
  dagger:function(cx,cy){
    let C=WFX_COL.purple, a=_wpnAxis(cx,cy,-0.1,200,0);
    WpnFX.slash({from:a.from,to:a.to,ctrl:a.ctrl,col:C,width:9,head:70,tail:170});
    WpnFX.star({x:cx+90,y:cy-6,col:C,r:20,points:4,dur:220,delay:60});
  },
  bookmagic:function(cx,cy){
    let C=WFX_COL.purple;
    WpnFX.rune({x:cx,y:cy,col:C,r:56});
    WpnFX.sparks({x:cx,y:cy,n:12,col:C,speed:[40,110],size:[2.5,5],dur:600,grav:-60,kind:"shard"});
  },
  heart:function(cx,cy){
    let C=WFX_COL.pink;
    for(let i=0;i<9;i++){
      WpnFX.heart({x:cx,y:cy,col:C,s:12+Math.random()*8,dx:(Math.random()-0.5)*160,dy:-40-Math.random()*70,delay:i*34,dur:640});
    }
    WpnFX.ring({x:cx,y:cy,col:C,r0:8,r1:70,width:4,dur:420});
  },
  /* ── gacha-exclusive weapons (8 iconic theme-faithful 2D semi-3D FX, zero text tags) ── */
  gc_wpn_c1:function(cx,cy){ // Bawang / Negi (Hatsune Miku): ayunan tongkat daun bawang + dampak pegas + irisan cincin bawang
    let flip=_wpnSlashFlip; _wpnSlashFlip*=-1;
    let baseAng=_wpnDir(-0.35*flip,0.2);
    // 1. Tongkat bawang 2D semi-3D berayun penuh menghantam titik sentuh lalu memantul
    WpnFX.add(520,0,function(g,u,age,S){
      let swing=u<0.36?WpnFX.ease.outQ(u/0.36):(u<0.62?1-Math.sin(((u-0.36)/0.26)*Math.PI)*0.18:1);
      let fade=u<0.68?1:1-(u-0.68)/0.32;
      let sweep=(swing-0.88)*1.75*flip;
      g.globalAlpha=opacity2()*fade;
      g.translate(cx-flip*38*S,cy+18*S);
      g.rotate(baseAng+sweep);
      g.scale(S,S);
      g.lineJoin="round";g.lineCap="round";
      // Serabut akar bawang di pangkal
      g.strokeStyle="#d6d0c0";g.lineWidth=1.4;
      [-4,-1.5,1.5,4].forEach(function(ry){g.beginPath();g.moveTo(-44,ry);g.lineTo(-52-Math.abs(ry),ry*1.6);g.stroke();});
      // Batang putih semi-3D (highlight atas + bayangan bawah + outline ink)
      g.fillStyle="#f4f7f2";g.strokeStyle=WFX_INK;g.lineWidth=2;
      g.beginPath();g.roundRect?g.roundRect(-44,-5.5,48,11,4):g.rect(-44,-5.5,48,11);g.fill();
      g.fillStyle="#c8d6cc";g.fillRect(-42,1.2,44,3.5);
      g.fillStyle="#ffffff";g.fillRect(-40,-4,40,2);
      g.beginPath();g.roundRect?g.roundRect(-44,-5.5,48,11,4):g.rect(-44,-5.5,48,11);g.stroke();
      // Cincin lipatan V di tengah tangkai
      g.fillStyle="#39c5bb";g.beginPath();g.moveTo(0,-5.5);g.lineTo(9,-1);g.lineTo(0,5.5);g.lineTo(-4,0);g.closePath();g.fill();g.stroke();
      // Dua helai daun hijau + aksen teal Miku
      g.fillStyle="#15803d";
      g.beginPath();g.moveTo(3,-5);g.quadraticCurveTo(28,-16,52,-12);g.quadraticCurveTo(32,-2,4,-1);g.closePath();g.fill();g.stroke();
      g.fillStyle="#22c55e";
      g.beginPath();g.moveTo(4,0);g.quadraticCurveTo(30,2,56,12);g.quadraticCurveTo(28,13,3,5);g.closePath();g.fill();g.stroke();
      g.strokeStyle="#39c5bb";g.lineWidth=1.5;g.beginPath();g.moveTo(10,-6);g.quadraticCurveTo(28,-11,45,-9);g.stroke();
    });
    // 2. Ledakan kejut tumpul & potongan cincin daun bawang beterbangan saat kontak (delay 145ms)
    WpnFX.ring({x:cx,y:cy,col:WFX_COL.green,r0:6,r1:46,width:4.5,dur:260,delay:145});
    WpnFX.star({x:cx,y:cy,col:{main:"#39c5bb",dark:"#15803d",light:"#d1fae5"},r:24,points:5,dur:170,delay:145,rot:0.4});
    let rings=[];
    for(let i=0;i<6;i++){
      let a=(i/6)*Math.PI*2+Math.random()*0.6, v=65+Math.random()*95;
      rings.push({vx:Math.cos(a)*v,vy:Math.sin(a)*v-45,vr:(Math.random()-0.5)*10,r:4.5+Math.random()*2.5,leaf:i%2===0});
    }
    WpnFX.add(440,150,function(g,u,age,S){
      let t=age/1000, fade=u<0.65?1:1-(u-0.65)/0.35;
      rings.forEach(function(p){
        let x=cx+p.vx*t, y=cy+p.vy*t+220*t*t, sz=p.r*S*(1-u*0.25);
        g.save();g.globalAlpha=opacity2()*fade;g.translate(x,y);g.rotate(p.vr*t);
        if(p.leaf){
          g.fillStyle="#39c5bb";g.strokeStyle=WFX_INK;g.lineWidth=1.2;
          g.beginPath();g.moveTo(-sz*1.3,0);g.lineTo(0,-sz*0.55);g.lineTo(sz*1.3,0);g.lineTo(0,sz*0.55);g.closePath();g.fill();g.stroke();
        } else {
          g.strokeStyle=WFX_INK;g.lineWidth=3.4;g.beginPath();g.arc(0,0,sz,0,Math.PI*2);g.stroke();
          g.strokeStyle="#86efac";g.lineWidth=1.8;g.beginPath();g.arc(0,0,sz,0,Math.PI*2);g.stroke();
        }
        g.restore();
      });
    });
  },

  gc_wpn_c2:function(cx,cy){ // Handgun / Silver Ghost (RE4): bidikan laser merah -> 3 lubang tembakan berbevel logam + selongsong 9mm mental + asap
    // Phase 1: Laser sight merah (0-85ms) mengunci target
    WpnFX.add(110,0,function(g,u,age,S){
      let sx=Math.max(0,cx-190*S), sy=cy+78*S;
      let a=u<0.65?1:1-(u-0.65)/0.35;
      g.globalAlpha=opacity2()*a;
      g.strokeStyle="#e30018";g.lineWidth=1.6*S;g.beginPath();g.moveTo(sx,sy);g.lineTo(cx,cy);g.stroke();
      g.fillStyle="#ff1e38";g.beginPath();g.arc(cx,cy,3.4*S,0,Math.PI*2);g.fill();
      g.fillStyle="#ffffff";g.beginPath();g.arc(cx,cy,1.3*S,0,Math.PI*2);g.fill();
    });
    // Phase 2: 3 tembakan 9mm beruntun + lubang peluru + selongsong kuningan + asap tipis
    let hits=[{dx:0,dy:0,d:55},{dx:-28,dy:18,d:135},{dx:26,dy:-16,d:215}];
    hits.forEach(function(h,idx){
      let hx=cx+h.dx, hy=cy+h.dy;
      WpnFX.star({x:hx,y:hy,col:WFX_COL.yellow,r:22,points:6,dur:115,delay:h.d,rot:idx*0.6});
      WpnFX.cracks({x:hx,y:hy,col:WFX_COL.steel,n:6,len:36,dur:560,delay:h.d+10});
      // Lubang peluru semi-3D (rim sobek logam + lubang hitam dalam + pantulan cahaya atas-kiri)
      WpnFX.add(640,h.d+8,function(g,u,age,S){
        let pop=WpnFX.ease.outQ(Math.min(1,u/0.14)), fade=u<0.62?1:1-(u-0.62)/0.38;
        let r=8.2*S*pop;
        g.globalAlpha=opacity2()*fade;
        g.fillStyle="#4b5563";g.strokeStyle=WFX_INK;g.lineWidth=1.7;
        g.beginPath();g.arc(hx,hy,r+2.4*S,0,Math.PI*2);g.fill();g.stroke();
        g.strokeStyle="#d1d5db";g.lineWidth=1.5*S;
        g.beginPath();g.arc(hx,hy,r+1.1*S,Math.PI*0.95,Math.PI*1.65);g.stroke();
        g.fillStyle="#0b0d10";
        g.beginPath();g.arc(hx,hy,r*0.66,0,Math.PI*2);g.fill();
        // Selongsong kuningan 9mm terlempar ke kanan-atas
        let t=age/1000;
        let sx=hx+24*S+130*t*S, sy=hy-8*S-125*t*S+320*t*t*S;
        g.save();g.translate(sx,sy);g.rotate(t*14+idx);g.scale(S,S);
        g.fillStyle="#eab308";g.strokeStyle=WFX_INK;g.lineWidth=1.2;
        g.fillRect(-2.2,-5,4.4,10);g.strokeRect(-2.2,-5,4.4,10);
        g.fillStyle="#fef08a";g.fillRect(-1,-4,1.6,7);
        g.fillStyle="#854d0e";g.fillRect(-2.2,3,4.4,2);
        g.restore();
        // Kepulan asap mesiu naik perlahan
        let smY=hy-18*u*S-14*S*pop, smR=(5+9*u)*S;
        g.globalAlpha=opacity2()*fade*0.35*(1-u*0.6);
        g.fillStyle="#9ca3af";g.beginPath();g.arc(hx+(idx-1)*4*S,smY,smR,0,Math.PI*2);g.fill();
      });
    });
  },

  gc_wpn_b1:function(cx,cy){ // Excalibur (Fate): bilah pedang Excalibur emas & angin Invisible Air menebas -> gelombang sabit Mana Burst
    let flip=_wpnSlashFlip; _wpnSlashFlip*=-1;
    let ang=_wpnDir(0.58*flip,0.18);
    // 1. Pedang Excalibur berpelindung angin (gagang biru, crossguard bersayap emas, bilah suci) menyabet menyilang
    WpnFX.add(540,0,function(g,u,age,S){
      let p=WpnFX.ease.outQ(Math.min(1,u/0.34)), fade=u<0.62?1:1-(u-0.62)/0.38;
      let sweep=(p-0.65)*1.55*flip;
      g.save();
      g.globalAlpha=opacity2()*fade;
      g.translate(cx,cy);g.rotate(ang+sweep);g.scale(S,S);
      g.lineJoin="miter";
      // Gagang biru royal & pommel emas
      g.fillStyle="#1d4ed8";g.strokeStyle=WFX_INK;g.lineWidth=1.8;
      g.fillRect(-38,-3.5,24,7);g.strokeRect(-38,-3.5,24,7);
      g.fillStyle="#fbbf24";
      g.beginPath();g.arc(-40,0,5,0,Math.PI*2);g.fill();g.stroke();
      // Crossguard emas bersayap (ciri khas Fate Excalibur)
      g.beginPath();g.moveTo(-14,-18);g.lineTo(-6,-7);g.lineTo(-6,7);g.lineTo(-14,18);g.lineTo(-19,14);g.lineTo(-15,5);g.lineTo(-15,-5);g.lineTo(-19,-14);g.closePath();
      g.fillStyle="#fbbf24";g.fill();g.stroke();
      // Bilah pedang emas-cahaya dengan alur tengah & tepi terang
      g.beginPath();g.moveTo(-6,-6.5);g.lineTo(68,-4.5);g.lineTo(84,0);g.lineTo(68,4.5);g.lineTo(-6,6.5);g.closePath();
      g.fillStyle="#fde047";g.fill();g.stroke();
      g.fillStyle="#ffffff";g.beginPath();g.moveTo(-4,-5.5);g.lineTo(67,-3.5);g.lineTo(80,0);g.lineTo(67,-1);g.lineTo(-4,-1.5);g.closePath();g.fill();
      g.strokeStyle="#b45309";g.lineWidth=1.4;g.beginPath();g.moveTo(0,0);g.lineTo(64,0);g.stroke();
      // Lilitan angin Invisible Air biru-cyan mengelilingi bilah
      if(u<0.65){
        g.strokeStyle="#38bdf8";g.lineWidth=2;
        for(let w=0;w<2;w++){
          g.beginPath();
          for(let x=4;x<=72;x+=6){
            let y=Math.sin(x*0.18-u*18+w*Math.PI)*8.5;
            x===4?g.moveTo(x,y):g.lineTo(x,y);
          }
          g.stroke();
        }
      }
      g.restore();
    });
    // 2. Gelombang sabit Mana Burst emas meluncur maju ke depan
    WpnFX.add(480,105,function(g,u,age,S){
      let e=WpnFX.ease.outQ(u), fade=u<0.55?1:1-(u-0.55)/0.45;
      let dist=85*e*S, r=58*S*(0.7+0.55*e);
      g.save();
      g.globalAlpha=opacity2()*fade;
      g.translate(cx+Math.cos(ang)*dist,cy+Math.sin(ang)*dist);
      g.rotate(ang);
      g.beginPath();
      g.moveTo(-r*0.2,-r*0.92);
      g.quadraticCurveTo(r*0.9,0,-r*0.2,r*0.92);
      g.quadraticCurveTo(r*0.32,0,-r*0.2,-r*0.92);
      g.closePath();
      g.fillStyle="#f59e0b";g.strokeStyle=WFX_INK;g.lineWidth=2;g.fill();g.stroke();
      g.beginPath();
      g.moveTo(-r*0.08,-r*0.74);
      g.quadraticCurveTo(r*0.72,0,-r*0.08,r*0.74);
      g.quadraticCurveTo(r*0.35,0,-r*0.08,-r*0.74);
      g.closePath();
      g.fillStyle="#fef08a";g.fill();
      g.restore();
    });
    WpnFX.sparks({x:cx,y:cy,n:14,col:WFX_COL.yellow,delay:90,speed:[55,160],size:[2.5,5.5],dur:540,grav:-150,kind:"shard"});
  },

  gc_wpn_b2:function(cx,cy){ // Cartridge (MiSide): 12 kotak spinner loading halus lalu glitch chromatic RGB + robekan scanline
    let C=WFX_COL.pink, C2=WFX_COL.cyan;
    WpnFX.add(640,0,function(g,u,age,S){
      let fade=u<0.72?1:1-(u-0.72)/0.28;
      let rot=u*Math.PI*2.5;
      let glitch=u>0.22&&u<0.85;
      let n=12, rad=36*S, bs=6.8*S;
      for(let i=0;i<n;i++){
        let th=rot+(i/n)*Math.PI*2;
        let jx=glitch&&(i%3===0)?Math.sin(age*0.13+i)*12*S:0;
        let jy=glitch&&(i%2===1)?Math.cos(age*0.09+i)*6*S:0;
        let bx=cx+Math.cos(th)*rad+jx, by=cy+Math.sin(th)*rad+jy;
        let trail=(i/n);
        if(glitch){
          g.globalAlpha=opacity2()*fade*0.68;
          g.fillStyle="#ff2a78";g.fillRect(bx-bs/2-4*S,by-bs/2-1*S,bs,bs);
          g.fillStyle="#00f0ff";g.fillRect(bx-bs/2+4*S,by-bs/2+1*S,bs,bs);
          if(i%4===0){g.fillStyle="#ffe600";g.fillRect(bx-bs/2,by-bs/2+4*S,bs*0.9,bs*0.6);}
        }
        g.globalAlpha=opacity2()*fade*(0.28+0.72*trail);
        g.fillStyle=(i%2===0)?C.main:C2.main;
        g.strokeStyle=WFX_INK;g.lineWidth=1.5;
        g.fillRect(bx-bs/2,by-bs/2,bs,bs);g.strokeRect(bx-bs/2,by-bs/2,bs,bs);
      }
      if(glitch){
        g.globalAlpha=opacity2()*fade*0.88;
        for(let k=0;k<4;k++){
          let ly=cy+(Math.sin(age*0.07+k*1.9))*32*S, lw=(22+((k*19)%38))*S;
          g.fillStyle=k%2?"#ff2a78":"#00f0ff";
          g.fillRect(cx-lw/2+(k%2?1:-1)*14*S,ly,lw,2.6*S);
        }
      }
    });
    WpnFX.sparks({x:cx,y:cy,n:10,col:C,delay:145,speed:[85,195],size:[2.5,5],dur:420,kind:"square"});
  },

  gc_wpn_b3:function(cx,cy){ // Death Note: 3 baris tulisan kaligrafi tinta cepat + kilau pena -> dicoret silang tajam merah-hitam
    let C=WFX_COL.red;
    let lines=[
      {dx0:-54,dy0:-20,dx1:48,dy1:-14,d:0},
      {dx0:-50,dy0:-2, dx1:54,dy1:4,  d:60},
      {dx0:-46,dy0:16, dx1:44,dy1:21, d:120}
    ];
    lines.forEach(function(ln,idx){
      WpnFX.add(560,ln.d,function(g,u,age,S){
        let p=WpnFX.ease.outQ(Math.min(1,u/0.34)), fade=u<0.65?1:1-(u-0.65)/0.35;
        g.globalAlpha=opacity2()*fade;g.lineCap="round";g.lineJoin="round";
        // Kontras kertas tipis di belakang goresan agar terbaca jelas di card gelap/terang
        g.strokeStyle="#f0ede4";g.lineWidth=4.6*S;
        let buildPath=function(maxP){
          g.beginPath();
          let steps=10;
          for(let i=0;i<=steps;i++){
            let f=i/steps; if(f>maxP) break;
            let x=cx+(ln.dx0+(ln.dx1-ln.dx0)*f)*S;
            let y=cy+(ln.dy0+(ln.dy1-ln.dy0)*f+Math.sin(i*2.6+idx)*4.2)*S;
            i?g.lineTo(x,y):g.moveTo(x,y);
          }
        };
        buildPath(p);g.stroke();
        g.strokeStyle=WFX_INK;g.lineWidth=2.6*S;
        buildPath(p);g.stroke();
        // Kilau ujung pena saat menulis
        if(u<0.38){
          let px=cx+(ln.dx0+(ln.dx1-ln.dx0)*p)*S, py=cy+(ln.dy0+(ln.dy1-ln.dy0)*p)*S;
          g.fillStyle="#e0a800";g.beginPath();g.moveTo(px,py);g.lineTo(px+6*S,py-11*S);g.lineTo(px+10*S,py-8*S);g.closePath();g.fill();
        }
      });
    });
    // Coretan merah meruncing silang X menghapus tulisan (poligon tajam, bukan pita Fruit Ninja)
    let crosses=[
      {ax:-66,ay:12,bx:68,by:-16,d:185},
      {ax:-52,ay:-24,bx:56,by:24,d:235}
    ];
    crosses.forEach(function(cr){
      WpnFX.add(380,cr.d,function(g,u,age,S){
        let p=WpnFX.ease.outQ(Math.min(1,u/0.26)), fade=u<0.6?1:1-(u-0.6)/0.4;
        let x0=cx+cr.ax*S, y0=cy+cr.ay*S;
        let x1=cx+(cr.ax+(cr.bx-cr.ax)*p)*S, y1=cy+(cr.ay+(cr.by-cr.ay)*p)*S;
        let tx=x1-x0, ty=y1-y0, ln=Math.hypot(tx,ty)||1, nx=-ty/ln*2.8*S, ny=tx/ln*2.8*S;
        let mx=(x0+x1)*0.5, my=(y0+y1)*0.5;
        g.globalAlpha=opacity2()*fade;
        g.fillStyle=WFX_INK;g.beginPath();g.moveTo(x0,y0);g.lineTo(mx+nx*1.3,my+ny*1.3);g.lineTo(x1,y1);g.lineTo(mx-nx*1.3,my-ny*1.3);g.closePath();g.fill();
        g.fillStyle=C.main;g.beginPath();g.moveTo(x0,y0);g.lineTo(mx+nx*0.8,my+ny*0.8);g.lineTo(x1,y1);g.lineTo(mx-nx*0.8,my-ny*0.8);g.closePath();g.fill();
      });
    });
    WpnFX.sparks({x:cx,y:cy,n:10,col:C,delay:200,speed:[55,145],size:[2,4.2],dur:400,kind:"shard"});
  },

  gc_wpn_a1:function(cx,cy){ // Yamato (DMC): kilau sarung pedang (Iaido) -> merobek retakan ruang dimensi biru-ungu + garisan Judgment Cut lalu menutup tajam
    let C=WFX_COL.cyan, C2=WFX_COL.purple, ang=_wpnDir(-0.48,0.34);
    let dx=Math.cos(ang), dy=Math.sin(ang), nx=-dy, ny=dx;
    // Phase 1: Kilau tarikan Iaido & goresan tipis setajam jarum
    WpnFX.star({x:cx,y:cy,col:{main:"#38bdf8",dark:"#1d4ed8",light:"#ffffff"},r:34,points:4,dur:140,delay:0,rot:ang});
    // Phase 2: Robekan ruang dimensi bersegi + retakan internal Judgment Cut + tutup cepat saat pedang disarungkan
    WpnFX.add(720,45,function(g,u,age,S){
      let open=u<0.18?WpnFX.ease.outQ(u/0.18):(u<0.76?1:Math.max(0,1-(u-0.76)/0.24));
      if(open<=0.02) return;
      let fade=u<0.75?1:1-(u-0.75)/0.25;
      let L=148*S*Math.min(1,open*1.35+0.25), gw=18*open*S;
      let pA=[cx-dx*L,cy-dy*L], pB=[cx+dx*L,cy+dy*L];
      let pT1=[cx-dx*L*0.28+nx*gw*0.85,cy-dy*L*0.28+ny*gw*0.85];
      let pT2=[cx+dx*L*0.32+nx*gw,cy+dy*L*0.32+ny*gw];
      let pD2=[cx+dx*L*0.28-nx*gw*0.9,cy+dy*L*0.28-ny*gw*0.9];
      let pD1=[cx-dx*L*0.34-nx*gw*0.95,cy-dy*L*0.34-ny*gw*0.95];
      g.globalAlpha=opacity2()*fade;
      // Interior ruang gelap hampa dimensi
      g.fillStyle="#070913";
      g.beginPath();g.moveTo(pA[0],pA[1]);g.lineTo(pT1[0],pT1[1]);g.lineTo(pT2[0],pT2[1]);g.lineTo(pB[0],pB[1]);g.lineTo(pD2[0],pD2[1]);g.lineTo(pD1[0],pD1[1]);g.closePath();
      g.fill();
      g.strokeStyle=C2.main;g.lineWidth=3.4*S;g.stroke();
      g.strokeStyle="#38bdf8";g.lineWidth=1.5*S;g.stroke();
      // 4 garisan Judgment Cut di dalam celah ruang dimensi
      if(u>0.12&&u<0.74){
        g.strokeStyle="#e0f2fe";g.lineWidth=1.4*S;
        [-0.36,-0.1,0.16,0.38].forEach(function(off,k){
          let ox=cx+dx*(L*off), oy=cy+dy*(L*off);
          let a2=ang+(k%2===0?0.9:-0.85), r2=gw*1.25;
          g.beginPath();g.moveTo(ox-Math.cos(a2)*r2,oy-Math.sin(a2)*r2);g.lineTo(ox+Math.cos(a2)*r2,oy+Math.sin(a2)*r2);g.stroke();
        });
      }
      // Garis putih menyala tepat saat celah terbuka atau menutup (klik sarung pedang!)
      if(u<0.24||u>0.74){
        g.strokeStyle="#ffffff";g.lineWidth=1.8*S;
        g.beginPath();g.moveTo(pA[0],pA[1]);g.lineTo(pB[0],pB[1]);g.stroke();
      }
    });
    WpnFX.sparks({x:cx,y:cy,n:14,col:C,delay:540,speed:[105,245],size:[3,6.5],dur:460,kind:"shard",grav:80});
  },

  gc_wpn_a2:function(cx,cy){ // Portal Gun (Rick & Morty): 3 percikan plasma menyatu -> pusaran cairan portal hijau bergelembung organik -> implosi
    let PG={main:"#26cc38",dark:"#0d3b14",light:"#a7f432"};
    // Phase 1: Tembakan plasma hijau melesat ke pusat
    for(let b=0;b<3;b++){
      let bAng=(b/3)*Math.PI*2+0.4;
      WpnFX.add(110,0,function(g,u,age,S){
        let p=1-WpnFX.ease.outQ(u), dist=58*p*S;
        g.globalAlpha=opacity2()*(1-u*0.4);
        g.fillStyle="#a7f432";g.strokeStyle=WFX_INK;g.lineWidth=1.4;
        g.beginPath();g.arc(cx+Math.cos(bAng)*dist,cy+Math.sin(bAng)*dist,4.5*S,0,Math.PI*2);g.fill();g.stroke();
      });
    }
    // Phase 2: Vortex portal cairan hijau bergelombang organik (bukan lingkaran kaku)
    WpnFX.add(680,60,function(g,u,age,S){
      let open=u<0.22?WpnFX.ease.outQ(u/0.22):(u<0.74?1:Math.max(0,1-(u-0.74)/0.26));
      if(open<=0.02) return;
      let R=46*S*open, rot=u*Math.PI*3.1, fade=u<0.76?1:1-(u-0.76)/0.24;
      g.save();g.translate(cx,cy);g.scale(1.12,0.72);
      g.globalAlpha=opacity2()*fade;
      // Kontur portal bergelombang harmonis
      let drawWobble=function(rad,wAmp,fill,stroke,sw){
        g.beginPath();
        let pts=28;
        for(let i=0;i<=pts;i++){
          let a=(i/pts)*Math.PI*2;
          let rr=rad*(1+Math.sin(a*5+rot*2)*wAmp+Math.cos(a*3-rot)*wAmp*0.6);
          i?g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr):g.moveTo(Math.cos(a)*rr,Math.sin(a)*rr);
        }
        g.closePath();
        if(fill){g.fillStyle=fill;g.fill();}
        if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke();}
      };
      drawWobble(R,0.08,PG.dark,WFX_INK,2.4);
      drawWobble(R*0.86,0.09,PG.main,null,0);
      drawWobble(R*0.60,0.11,PG.light,null,0);
      // 5 lengan spiral cairan hijau berputar
      g.strokeStyle=PG.dark;g.lineWidth=2.4*S;g.lineCap="round";
      for(let s=0;s<5;s++){
        let a0=rot+s*(Math.PI*2/5);
        g.beginPath();
        for(let step=0;step<=8;step++){
          let f=step/8, a=a0+f*2.1, rr=R*0.14+R*0.68*f;
          step?g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr):g.moveTo(Math.cos(a)*rr,Math.sin(a)*rr);
        }
        g.stroke();
      }
      // Gelembung plasma di tepi portal
      for(let k=0;k<8;k++){
        let ba=rot*0.8+k*(Math.PI*2/8), bd=R*(0.88+0.12*Math.sin(u*14+k));
        g.fillStyle=k%2?PG.light:PG.main;g.strokeStyle=WFX_INK;g.lineWidth=1.1;
        g.beginPath();g.arc(Math.cos(ba)*bd,Math.sin(ba)*bd,3.2*S*open,0,Math.PI*2);g.fill();g.stroke();
      }
      g.fillStyle="#ffffff";g.beginPath();g.arc(0,0,R*0.18,0,Math.PI*2);g.fill();
      g.restore();
    });
    WpnFX.sparks({x:cx,y:cy,n:10,col:PG,delay:80,speed:[55,155],size:[2.5,5],dur:480,kind:"square",grav:40});
  },

  gc_wpn_s1:function(cx,cy){ // Capri (Cyberpunk): kilat kecil runcing merah-hitam menyambar dari karakter Capri menuju titik sentuh + percikan garpu mini
    var sx=(typeof window!=="undefined"?window.innerWidth*0.56:cx), sy=26;
    var capEl=(typeof document!=="undefined")?document.getElementById("capri-companion"):null;
    if(capEl&&typeof capEl.getBoundingClientRect==="function"){
      var cr=capEl.getBoundingClientRect();
      if(cr.width>0){ sx=cr.left+cr.width*0.5; sy=cr.top+cr.height*0.55; }
    }
    if(Math.hypot(cx-sx,cy-sy)<24){ sx=cx-64; sy=Math.max(18,cy-72); }
    var segs=6, dx=(cx-sx)/segs, dy=(cy-sy)/segs, mainAng=Math.atan2(dy,dx);
    var spine=[[sx,sy]], alt=[[sx+1.5,sy-1.5]];
    for(var i=1;i<segs;i++){
      var dir=(i%2===0?1:-1);
      var jx=dir*(6+Math.random()*9), jy=dir*(5+Math.random()*8);
      spine.push([sx+dx*i+jx, sy+dy*i+jy]);
      alt.push([sx+dx*i-jx*0.6, sy+dy*i-jy*0.6]);
    }
    spine.push([cx,cy]); alt.push([cx,cy]);
    var fillTaper=function(ctx,pts,sT,eT,maxW,fill){
      var n=pts.length-1;
      var samp=function(t){
        var f=t*n, idx=Math.min(n-1,Math.floor(f)), a=f-idx;
        return [pts[idx][0]+(pts[idx+1][0]-pts[idx][0])*a, pts[idx][1]+(pts[idx+1][1]-pts[idx][1])*a];
      };
      var sub=[samp(sT)];
      for(var k=1;k<n;k++){ if(k/n>sT&&k/n<eT) sub.push(pts[k]); }
      sub.push(samp(eT));
      if(sub.length<2) return;
      var m=sub.length-1, left=[], right=[];
      for(var j=1;j<m;j++){
        var tx=sub[j+1][0]-sub[j-1][0], ty=sub[j+1][1]-sub[j-1][1], ln=Math.hypot(tx,ty)||1;
        var nx=-ty/ln, ny=tx/ln, hw=maxW*Math.sin(Math.PI*(j/m));
        left.push([sub[j][0]+nx*hw, sub[j][1]+ny*hw]);
        right.push([sub[j][0]-nx*hw, sub[j][1]-ny*hw]);
      }
      var poly=[sub[0]].concat(left,[sub[m]],right.reverse());
      ctx.fillStyle=fill;ctx.beginPath();
      poly.forEach(function(p,k){if(k===0)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1]);});
      ctx.closePath();ctx.fill();
    };
    // 1. Sambaran kilat kecil dari Capri -> titik sentuhan (ease-in -> mid -> ease-out)
    WpnFX.add(290,0,function(ctx,t,age,S){
      var sT=0, eT=1, wScale=1;
      if(t<0.30){ var u=t/0.30; eT=0.14+0.38*(u*u); wScale=0.75+0.25*u; }
      else if(t<0.65){ sT=0; eT=1; wScale=1.0; }
      else { var v=(t-0.65)/0.35, eOut=1-Math.pow(1-v,2); sT=0.86*eOut; eT=1; wScale=Math.max(0.16,1-0.82*eOut); }
      ctx.globalAlpha=opacity2()*(t<0.80?1:1-(t-0.80)/0.20);
      fillTaper(ctx,spine,sT,eT,2.5*S*wScale,"#0b0d10");
      fillTaper(ctx,alt,sT,eT,1.5*S*wScale,"#0b0d10");
      fillTaper(ctx,spine,sT,eT,1.45*S*wScale,"#ff0a4e");
      fillTaper(ctx,alt,sT,eT,0.85*S*wScale,"#e30018");
      if(0.45>=sT&&0.45<=eT){
        var tv=spine[Math.floor(segs/2)], sang=mainAng+0.54, tl=15*S*wScale;
        var tnx=-Math.sin(sang)*1.2*S*wScale, tny=Math.cos(sang)*1.2*S*wScale;
        ctx.fillStyle="#0b0d10";ctx.beginPath();ctx.moveTo(tv[0]+tnx,tv[1]+tny);ctx.lineTo(tv[0]+Math.cos(sang)*tl,tv[1]+Math.sin(sang)*tl);ctx.lineTo(tv[0]-tnx,tv[1]-tny);ctx.closePath();ctx.fill();
        ctx.fillStyle="#ff0a4e";ctx.beginPath();ctx.moveTo(tv[0]+tnx*0.55,tv[1]+tny*0.55);ctx.lineTo(tv[0]+Math.cos(sang)*(tl*0.86),tv[1]+Math.sin(sang)*(tl*0.86));ctx.lineTo(tv[0]-tnx*0.55,tv[1]-tny*0.55);ctx.closePath();ctx.fill();
      }
    });
    // 2. 3 cabang kilat mini (~32-46px) berpendar runcing tepat di titik sentuh
    [-0.95, 0.45, 2.2].forEach(function(ang, idx){
      var fLen=(32+idx*7), fPts=[[cx,cy]];
      for(var k=1;k<=4;k++){
        var perp=(k%2===0?1:-1)*5.5;
        fPts.push([cx+Math.cos(ang)*fLen*(k/4)-Math.sin(ang)*perp, cy+Math.sin(ang)*fLen*(k/4)+Math.cos(ang)*perp]);
      }
      WpnFX.add(210,75+idx*16,function(ctx,t,age,S){
        var eT=t<0.45?WpnFX.ease.outQ(t/0.45):1;
        var sT=t<0.45?0:(t-0.45)/0.55*0.85;
        var fSpine=fPts.map(function(p,pi){return pi===0?p:[cx+(p[0]-cx)*S,cy+(p[1]-cy)*S];});
        ctx.globalAlpha=opacity2()*(t<0.7?1:1-(t-0.7)/0.3);
        fillTaper(ctx,fSpine,sT,eT,2.0*S,"#0b0d10");
        fillTaper(ctx,fSpine,sT,eT,1.15*S,"#ff0a4e");
      });
    });
    WpnFX.sparks({x:cx,y:cy,n:4,col:{main:"#ff0a4e",dark:"#0b0d10",light:"#ff0a4e"},delay:85,speed:[70,150],size:[2.2,3.8],dur:240,kind:"square"});
  },

  gc_wpn_u1:function(cx,cy){ // Akashic Mirror (UNIQUE): octagonal celestial Yata-mirror seal + 3 prismatic rays + orbiting magatama
    let C_PINK={main:"#e0245e",dark:"#7a0e32",light:"#ff94b6"};
    let C_GOLD={main:"#f5c242",dark:"#8c6208",light:"#fff1b0"};
    let C_CYAN={main:"#14a8d8",dark:"#095f7d",light:"#9ae7ff"};
    // 3 prismatic slicing beams
    [-0.55, 0.55, 1.57].forEach(function(ang,i){
      let col=i===0?C_PINK:(i===1?C_CYAN:C_GOLD);
      WpnFX.line({
        from:{x:cx-Math.cos(ang)*105,y:cy-Math.sin(ang)*105},
        to:{x:cx+Math.cos(ang)*105,y:cy+Math.sin(ang)*105},
        col,width:4.0,dur:360,delay:i*35
      });
    });
    // Octagonal rotating celestial mirror seal
    WpnFX.add(760,0,function(g,u,age,S){
      let pop=WpnFX.ease.outQ(Math.min(1,u/0.22));
      let fade=u<0.68?1:1-(u-0.68)/0.32;
      let R=54*S*(0.55+0.55*pop), rot=u*Math.PI*0.75;
      g.save(); g.translate(cx,cy); g.rotate(rot); g.globalAlpha=opacity2()*fade;
      // Outer dashed gold rune ring
      g.strokeStyle=WFX_INK; g.lineWidth=4*S; g.setLineDash([10*S,6*S]);
      g.beginPath(); g.arc(0,0,R*1.16,0,Math.PI*2); g.stroke();
      g.strokeStyle=C_GOLD.main; g.lineWidth=2.2*S;
      g.beginPath(); g.arc(0,0,R*1.16,0,Math.PI*2); g.stroke(); g.setLineDash([]);
      // Octagonal mirror rim
      g.beginPath();
      for(let i=0;i<8;i++){
        let a=(i/8)*Math.PI*2-Math.PI/8;
        let x=Math.cos(a)*R, y=Math.sin(a)*R;
        i?g.lineTo(x,y):g.moveTo(x,y);
      }
      g.closePath();
      g.fillStyle="rgba(20,16,38,0.28)"; g.fill();
      g.strokeStyle=WFX_INK; g.lineWidth=4.5*S; g.stroke();
      g.strokeStyle=C_GOLD.light; g.lineWidth=2.0*S; g.stroke();
      // 4 orbiting elemental magatama
      let mCols=[C_PINK.main,C_GOLD.main,C_CYAN.main,"#1f9e64"];
      for(let k=0;k<4;k++){
        let a=k*Math.PI/2+rot*1.5, mr=R*1.0;
        g.beginPath(); g.arc(Math.cos(a)*mr,Math.sin(a)*mr,5.5*S*pop,0,Math.PI*2);
        g.fillStyle=mCols[k]; g.fill(); g.strokeStyle=WFX_INK; g.lineWidth=1.5*S; g.stroke();
      }
      // Central Kotodama kanji stamp
      g.rotate(-rot);
      g.font="700 "+Math.round(30*S)+"px 'Barlow Condensed',sans-serif";
      g.textAlign="center"; g.textBaseline="middle";
      g.fillStyle=WFX_INK; g.fillText("言",1.5*S,1.5*S);
      g.fillStyle=C_GOLD.light; g.fillText("言",0,0);
      g.restore();
    });
    WpnFX.sparks({x:cx,y:cy,n:14,col:C_PINK,delay:40,speed:[75,205],size:[2.8,5.8],dur:520,kind:"shard",grav:-40});
    WpnFX.sparks({x:cx,y:cy,n:10,col:C_CYAN,delay:90,speed:[60,180],size:[2.4,4.8],dur:480,kind:"shard",grav:20});
  }
};

/* ══════════════════════════════════════════════════════════════
   ANSWER FX — efek jawaban benar, menggantikan highlight hijau pada tombol.
   Berlangsung di sekitar tombol yang ditekan (rect anchor), gaya UI industrial:
   siku-siku ink, tile bersudut, aksen datar. Dipilih lewat shopData.activeEffect.
   ══════════════════════════════════════════════════════════════ */
const WFX_COL2={
  blue:  {main:"#2a62a8",dark:"#16365e",light:"#8fb6e8"},
  teal:  {main:"#0c9c8a",dark:"#065a50",light:"#8be3d6"},
  fire:  {main:"#d4500a",dark:"#7a2a00",light:"#ffb070"},
  jwave: {main:"#1e5fa8",dark:"#0e2d56",light:"#e8f4ff"},
  cosmos:{main:"#6b3fa0",dark:"#160d2e",light:"#ffe078"}
};
const ANSWER_FX_MAP={slash:"slash",beam:"beam",spark:"spark",sakura:"sakura",neon:"neon",fire:"fire",void:"void",
  gc_fx_a1:"jwave",gc_fx_s1:"cosmos",
  explosion:"fire",stars:"spark",lightning:"spark",matrix:"beam",confetti:"sakura",shockwave:"void",ice:"neon",crack:"slash",blackhole:"void",dragon:"fire"};
const ANSWER_FX_COL={slash:WFX_COL.cyan,beam:WFX_COL2.blue,spark:WFX_COL.yellow,sakura:WFX_COL.pink,neon:WFX_COL2.teal,fire:WFX_COL2.fire,void:WFX_COL.purple,jwave:WFX_COL2.jwave,cosmos:WFX_COL2.cosmos};

/* rect anchor: tombol yang ditekan / input; jika tidak ada → kotak kecil di pointer */
function _answerRect(){
  let el=window._fxAnchorEl;
  if(el&&el.isConnected){let b=el.getBoundingClientRect();if(b.width>4)return {x:b.left,y:b.top,w:b.width,h:b.height};}
  let px=(typeof _lastPX!=="undefined"?_lastPX:window.innerWidth/2),py=(typeof _lastPY!=="undefined"?_lastPY:window.innerHeight*0.4);
  return {x:px-90,y:py-28,w:180,h:56};
}

/* siku-siku + centang: penanda "BENAR" universal (pengganti warna hijau) */
function _answerConfirm(r,C){
  let e=WpnFX.ease;
  WpnFX.add(900,0,function(g,u){
    let a=u<0.7?1:1-(u-0.7)/0.3, p=e.outQ(Math.min(1,u/0.22)), off=16*(1-p);
    g.globalAlpha=opacity2()*a;g.lineCap="square";g.lineWidth=2.5;g.strokeStyle=WFX_INK;
    let L=Math.min(18,r.h*0.3),x0=r.x-off,y0=r.y-off,x1=r.x+r.w+off,y1=r.y+r.h+off;
    g.beginPath();
    g.moveTo(x0,y0+L);g.lineTo(x0,y0);g.lineTo(x0+L,y0);
    g.moveTo(x1-L,y1);g.lineTo(x1,y1);g.lineTo(x1,y1-L);
    g.moveTo(x1-L,y0);g.lineTo(x1,y0);g.lineTo(x1,y0+L);   // sudut kanan-atas tetap lurus (clip button hanya 14px)
    g.moveTo(x0,y1-L);g.lineTo(x0,y1);g.lineTo(x0+L,y1);
    g.stroke();
    /* chip centang di kanan tombol */
    let s=Math.min(34,r.h-18), cx=r.x+r.w-s/2-14, cy=r.y+r.h/2, k=e.out(Math.min(1,Math.max(0,(u-0.06)/0.2)));
    g.save();g.translate(cx,cy);g.scale(k,k);
    g.fillStyle=WFX_INK;g.beginPath();g.moveTo(-s/2,-s/2);g.lineTo(s/2-8,-s/2);g.lineTo(s/2,-s/2+8);g.lineTo(s/2,s/2);g.lineTo(-s/2,s/2);g.closePath();g.fill();
    let d=e.outQ(Math.min(1,Math.max(0,(u-0.14)/0.22)));       // centang digambar bertahap
    let pts=[[-0.28,0.02],[-0.07,0.24],[0.30,-0.22]],tot=0.52+0.58,run=d*tot;
    g.lineWidth=Math.max(2.5,s*0.11);g.lineCap="square";g.lineJoin="miter";g.strokeStyle=C.light;g.beginPath();
    g.moveTo(pts[0][0]*s,pts[0][1]*s);
    let seg1=0.52/tot;
    if(d<=seg1){let t=d/seg1;g.lineTo((pts[0][0]+(pts[1][0]-pts[0][0])*t)*s,(pts[0][1]+(pts[1][1]-pts[0][1])*t)*s);}
    else{g.lineTo(pts[1][0]*s,pts[1][1]*s);let t=(d-seg1)/(1-seg1);g.lineTo((pts[1][0]+(pts[2][0]-pts[1][0])*t)*s,(pts[1][1]+(pts[2][1]-pts[1][1])*t)*s);}
    g.stroke();
    g.restore();
  });
}
function opacity2(){let o=(typeof shopData!=="undefined"&&shopData.weaponFxOpacity!=null)?Number(shopData.weaponFxOpacity):1;return isNaN(o)?1:o;}

const ANSWER_FX={
  slash:function(r,C){ // tebasan diagonal menembus tombol (Fruit Ninja)
    let flip=_wpnSlashFlip; _wpnSlashFlip*=-1;
    let a={x:r.x-30,y:r.y+r.h*(flip>0?1.2:-0.2)}, b={x:r.x+r.w+30,y:r.y+r.h*(flip>0?-0.2:1.2)};
    WpnFX.slash({from:a,to:b,ctrl:{x:(a.x+b.x)/2,y:(a.y+b.y)/2+(flip>0?-1:1)*r.h*0.35},col:C,width:Math.max(12,r.h*0.22),head:130,tail:260});
    let cx=r.x+r.w/2,cy=r.y+r.h/2;
    WpnFX.sparks({x:cx,y:cy,n:10,col:C,delay:70,speed:[80,190],size:[2.5,5],dur:480,angle:flip>0?-Math.PI/4:Math.PI/4,spread:2.6,kind:"shard"});
  },
  beam:function(r,C){ // sinar tipis horizontal menembus tombol sampai tepi layar
    let cy=r.y+r.h/2,vw=window.innerWidth;
    WpnFX.line({from:{x:r.x-8,y:cy},to:{x:vw,y:cy},col:C,width:5,dur:420});
    WpnFX.line({from:{x:r.x+r.w+8,y:cy},to:{x:0,y:cy},col:C,width:5,dur:420,delay:30});
    WpnFX.line({from:{x:r.x,y:cy+8},to:{x:r.x+r.w,y:cy+8},col:{main:C.light,dark:C.main,light:"#fff"},width:2,dur:320,delay:40});
    WpnFX.sparks({x:r.x+r.w,y:cy,n:8,col:C,delay:80,speed:[70,160],size:[2,4],dur:420,kind:"streak",angle:0,spread:2.2,grav:0});
  },
  spark:function(r,C){ // petir zig-zag keluar dari tepi tombol
    let cx=r.x+r.w/2,cy=r.y+r.h/2,bolts=[];
    for(let k=0;k<4;k++){
      let ang=[-0.9,-2.2,0.7,2.4][k]+(Math.random()-0.5)*0.4,pts=[{x:cx+(Math.random()-0.5)*r.w*0.5,y:cy}],len=90+Math.random()*80,n=6;
      for(let i=1;i<=n;i++){let p=pts[i-1],st=len/n;pts.push({x:p.x+Math.cos(ang+(Math.random()-0.5)*1.1)*st,y:p.y+Math.sin(ang+(Math.random()-0.5)*1.1)*st});}
      bolts.push(pts);
    }
    WpnFX.add(520,0,function(g,u){
      let grow=WpnFX.ease.outQ(Math.min(1,u/0.25)),a=u<0.5?1:1-(u-0.5)/0.5;
      g.globalAlpha=opacity2()*a;g.lineJoin="miter";g.lineCap="round";
      [[WFX_INK,6],[C.main,3.2],["#fff",1.2]].forEach(function(s){
        g.strokeStyle=s[0];g.lineWidth=s[1];
        bolts.forEach(function(p){g.beginPath();g.moveTo(p[0].x,p[0].y);let m=Math.max(1,Math.round((p.length-1)*grow));for(let i=1;i<=m;i++)g.lineTo(p[i].x,p[i].y);g.stroke();});
      });
    });
    WpnFX.sparks({x:cx,y:cy,n:12,col:C,delay:60,speed:[80,200],size:[2,4],dur:420,kind:"square"});
  },
  sakura:function(r,C){ // kelopak datar berguguran dari tepi atas tombol
    let ps=[];
    for(let i=0;i<16;i++)ps.push({x:r.x+Math.random()*r.w,y:r.y+Math.random()*r.h*0.4,vx:(Math.random()-0.3)*50,vy:20+Math.random()*60,r:Math.random()*6,vr:(Math.random()-0.5)*5,s:5+Math.random()*5,d:Math.random()*0.25});
    WpnFX.add(1250,0,function(g,u,age){
      let t=age/1000;
      ps.forEach(function(p){
        let q=(u-p.d)/(1-p.d);if(q<=0||q>=1)return;
        let x=p.x+p.vx*t+Math.sin(t*5+p.r)*10,y=p.y+p.vy*t+60*t*t;
        g.save();g.globalAlpha=opacity2()*(q<0.75?1:1-(q-0.75)/0.25);g.translate(x,y);g.rotate(p.r+p.vr*t);g.scale(1,0.55+0.45*Math.cos(t*6+p.r));
        g.beginPath();g.moveTo(0,-p.s);g.bezierCurveTo(p.s*0.9,-p.s*0.6,p.s*0.7,p.s*0.7,0,p.s);g.bezierCurveTo(-p.s*0.7,p.s*0.7,-p.s*0.9,-p.s*0.6,0,-p.s);
        g.fillStyle=Math.random()<2?C.light:C.main;g.fill();g.strokeStyle=C.dark;g.lineWidth=1.2;g.stroke();g.restore();
      });
    });
  },
  neon:function(r,C){ // garis terang menelusuri tepi tombol (pengganti highlight outline)
    let c=14,P=[[r.x,r.y],[r.x+r.w-c,r.y],[r.x+r.w,r.y+c],[r.x+r.w,r.y+r.h],[r.x,r.y+r.h],[r.x,r.y]],seg=[],tot=0;
    for(let i=0;i<P.length-1;i++){let l=Math.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]);seg.push(l);tot+=l;}
    function at(d){d=((d%tot)+tot)%tot;for(let i=0;i<seg.length;i++){if(d<=seg[i]){let t=d/seg[i];return [P[i][0]+(P[i+1][0]-P[i][0])*t,P[i][1]+(P[i+1][1]-P[i][1])*t];}d-=seg[i];}return P[0];}
    WpnFX.add(900,0,function(g,u){
      let head=WpnFX.ease.inOut(Math.min(1,u/0.62))*tot*1.0, tail=Math.max(0,head-tot*0.4);
      let a=u<0.75?1:1-(u-0.75)/0.25;
      if(u>0.62){tail=head-tot*0.4*(1-(u-0.62)/0.38);}
      g.globalAlpha=opacity2()*a;g.lineCap="round";g.lineJoin="round";
      [[WFX_INK,7],[C.main,4],["#fff",1.4]].forEach(function(s){
        g.strokeStyle=s[0];g.lineWidth=s[1];g.beginPath();
        let n=24;for(let i=0;i<=n;i++){let p=at(tail+(head-tail)*i/n);i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]);}
        g.stroke();
      });
    });
    WpnFX.sparks({x:r.x+r.w,y:r.y+r.h/2,n:6,col:C,delay:380,speed:[50,120],size:[2,3.5],dur:380,kind:"square",angle:0,spread:2});
  },
  fire:function(r,C){ // lidah api datar naik dari tepi atas + bara
    let tongues=[];
    let n=Math.max(5,Math.round(r.w/46));
    for(let i=0;i<n;i++)tongues.push({x:r.x+(i+0.5)/n*r.w+(Math.random()-0.5)*14,h:34+Math.random()*34,w:12+Math.random()*10,d:Math.random()*0.18});
    WpnFX.add(700,0,function(g,u){
      tongues.forEach(function(t){
        let q=(u-t.d)/(1-t.d);if(q<=0||q>=1)return;
        let up=WpnFX.ease.outQ(Math.min(1,q/0.45)),fade=q<0.55?1:1-(q-0.55)/0.45,h=t.h*up*(1-q*0.35);
        g.globalAlpha=opacity2()*fade;
        g.beginPath();g.moveTo(t.x-t.w/2,r.y+2);g.quadraticCurveTo(t.x-t.w*0.4,r.y-h*0.5,t.x+Math.sin(q*6+t.x)*5,r.y-h);g.quadraticCurveTo(t.x+t.w*0.4,r.y-h*0.5,t.x+t.w/2,r.y+2);g.closePath();
        g.fillStyle=C.main;g.strokeStyle=WFX_INK;g.lineWidth=1.6;g.fill();g.stroke();
        g.beginPath();g.moveTo(t.x-t.w*0.22,r.y+2);g.quadraticCurveTo(t.x,r.y-h*0.5,t.x,r.y-h*0.6);g.quadraticCurveTo(t.x+t.w*0.05,r.y-h*0.3,t.x+t.w*0.22,r.y+2);g.closePath();
        g.fillStyle=C.light;g.fill();
      });
    });
    WpnFX.sparks({x:r.x+r.w/2,y:r.y,n:14,col:C,delay:60,speed:[40,130],size:[2,3.5],dur:700,kind:"shard",grav:-120,angle:-Math.PI/2,spread:2.8});
  },
  void:function(r,C){ // bingkai runtuh ke tengah tombol lalu pecah
    let cx=r.x+r.w/2,cy=r.y+r.h/2;
    [0,1,2].forEach(function(i){
      WpnFX.add(520,i*85,function(g,u){
        let k=1+(1-WpnFX.ease.outQ(u))*(0.9+i*0.35),a=u<0.2?u/0.2:1-(u-0.2)/0.8;
        g.globalAlpha=opacity2()*a;g.translate(cx,cy);g.scale(k,k);g.translate(-cx,-cy);
        let c=14;g.beginPath();g.moveTo(r.x,r.y);g.lineTo(r.x+r.w-c,r.y);g.lineTo(r.x+r.w,r.y+c);g.lineTo(r.x+r.w,r.y+r.h);g.lineTo(r.x,r.y+r.h);g.closePath();
        g.lineWidth=5/k;g.strokeStyle=WFX_INK;g.stroke();g.lineWidth=2.4/k;g.strokeStyle=i%2?C.light:C.main;g.stroke();
      });
    });
    WpnFX.sparks({x:cx,y:cy,n:14,col:C,delay:300,speed:[80,210],size:[3,6],dur:520,kind:"shard",grav:60});
  },
  jwave:function(r,C){ // ombak tradisional Jepang (Ukiyo-e + buih gelombang)
    let e=WpnFX.ease, baseY=r.y+r.h+2, midX=r.x+r.w*0.5;
    let crests=[{ox:-0.32,h:0.95,s:1.0},{ox:0.06,h:1.22,s:1.15},{ox:0.38,h:0.86,s:0.9}];
    WpnFX.add(960,0,function(g,u){
      let surge=e.outQ(Math.min(1,u/0.36)), fade=u<0.66?1:1-(u-0.66)/0.34;
      let shift=(u*34);
      g.globalAlpha=opacity2()*fade; g.lineJoin="round"; g.lineCap="round";
      // Lapisan ombak belakang (Prussian blue gelap) & depan (biru Ukiyo-e + alur seigaiha)
      [{col:C.dark,amp:20,phase:0,yOff:-4},{col:C.main,amp:16,phase:1.1,yOff:2},{col:"#529ae0",amp:11,phase:2.1,yOff:7}].forEach(function(layer){
        g.beginPath();
        let x0=r.x-18, x1=r.x+r.w+18, steps=22;
        g.moveTo(x0,baseY+6);
        for(let i=0;i<=steps;i++){
          let f=i/steps, x=x0+(x1-x0)*f;
          let wy=baseY+layer.yOff-surge*(18+Math.sin(f*Math.PI)*layer.amp+Math.sin(f*10-u*8+layer.phase)*6);
          g.lineTo(x,wy);
        }
        g.lineTo(x1,baseY+6); g.closePath();
        g.fillStyle=layer.col; g.fill();
        g.strokeStyle=WFX_INK; g.lineWidth=1.8; g.stroke();
      });
      // Gulungan puncak ombak bercakar putih (Hokusai seafoam)
      crests.forEach(function(cr,idx){
        let cx=midX+cr.ox*r.w+shift*0.35, h=r.h*0.58*cr.h*surge, cy=baseY-h;
        g.save(); g.translate(cx,cy); g.scale(cr.s,cr.s);
        g.beginPath();
        g.moveTo(-24,h*0.75);
        g.bezierCurveTo(-18,-6,8,-14,18,-2);
        g.bezierCurveTo(22,3,15,10,8,5);
        g.bezierCurveTo(4,2,10,-2,3,-1);
        g.bezierCurveTo(-4,0,-8,14,-6,h*0.75);
        g.closePath();
        g.fillStyle=C.light; g.fill();
        g.strokeStyle=WFX_INK; g.lineWidth=1.8; g.stroke();
        // Ujung cakar buih kecil
        [-10,0,9].forEach(function(fx,fi){
          g.beginPath(); g.arc(fx+8,-5+fi*3.5,2.4,0,Math.PI*2);
          g.fillStyle="#ffffff"; g.fill(); g.strokeStyle=WFX_INK; g.lineWidth=1.1; g.stroke();
        });
        g.restore();
      });
      // Motif seigaiha (lengkung kipas air tradisional di dasar gelombang)
      g.strokeStyle="rgba(232,244,255,0.55)"; g.lineWidth=1.2;
      for(let wx=r.x+16;wx<r.x+r.w-10;wx+=28){
        [6,11].forEach(function(rr){
          g.beginPath(); g.arc(wx+(shift*0.4)%28,baseY-2,rr*surge,Math.PI*1.12,Math.PI*1.88); g.stroke();
        });
      }
    });
    // Percikan mutiara air di atas tombol
    let drops=[];
    for(let i=0;i<16;i++) drops.push({x:r.x+Math.random()*r.w,y:r.y+r.h*0.45,vx:(Math.random()-0.35)*90,vy:-45-Math.random()*95,s:2.2+Math.random()*2.8,d:Math.random()*0.2});
    WpnFX.add(760,60,function(g,u,age){
      let t=age/1000;
      drops.forEach(function(p){
        let q=(u-p.d)/(1-p.d); if(q<=0||q>=1) return;
        let x=p.x+p.vx*t, y=p.y+p.vy*t+220*t*t;
        g.globalAlpha=opacity2()*(q<0.7?1:1-(q-0.7)/0.3);
        g.beginPath(); g.arc(x,y,p.s*(1-q*0.35),0,Math.PI*2);
        g.fillStyle=C.light; g.fill(); g.strokeStyle=WFX_INK; g.lineWidth=1.1; g.stroke();
      });
    });
  },
  cosmos:function(r,C){ // antariksa: orbit galaksi, planet bercincin & bintang jatuh
    let e=WpnFX.ease, cx=r.x+r.w*0.5, cy=r.y+r.h*0.5;
    // Bintang jatuh melintas diagonal di tombol
    [{dx0:-0.48,dy0:0.45,dx1:0.35,dy1:-0.55,d:20},{dx0:-0.15,dy0:0.55,dx1:0.55,dy1:-0.25,d:110}].forEach(function(st){
      WpnFX.line({from:{x:cx+st.dx0*r.w,y:cy+st.dy0*r.h},to:{x:cx+st.dx1*r.w,y:cy+st.dy1*r.h},col:{main:C.light,dark:C.main,light:"#fff"},width:3.2,dur:420,delay:st.d});
      WpnFX.star({x:cx+st.dx1*r.w,y:cy+st.dy1*r.h,col:C,r:14,points:4,dur:280,delay:st.d+110,rot:0.4});
    });
    // Orbit planet + cincin bercahaya + rasi bintang berkedip
    let px=r.x+r.w*0.24, py=r.y+r.h*0.32;
    let stars=[];
    for(let i=0;i<12;i++) stars.push({x:r.x+Math.random()*r.w,y:r.y+(Math.random()-0.1)*r.h*1.1,r:4+Math.random()*6,ph:Math.random()*6.28,col:i%3===0?WFX_COL.cyan:(i%2?C.light:"#ffffff")});
    WpnFX.add(1020,0,function(g,u){
      let pop=e.outQ(Math.min(1,u/0.24)), fade=u<0.68?1:1-(u-0.68)/0.32;
      g.globalAlpha=opacity2()*fade;
      // Garis orbit elips mengelilingi area tombol
      g.save(); g.translate(cx,cy); g.rotate(-0.18);
      g.strokeStyle=WFX_INK; g.lineWidth=3.5; g.beginPath(); g.ellipse(0,0,r.w*0.52*pop,r.h*0.42*pop,0,0,Math.PI*2); g.stroke();
      g.strokeStyle="#14a8d8"; g.lineWidth=1.5; g.setLineDash([7,5]); g.beginPath(); g.ellipse(0,0,r.w*0.52*pop,r.h*0.42*pop,0,0,Math.PI*2); g.stroke();
      g.setLineDash([]);
      // Satelit mengorbit sepanjang elips
      let sa=u*Math.PI*2.2;
      g.beginPath(); g.arc(Math.cos(sa)*r.w*0.52*pop,Math.sin(sa)*r.h*0.42*pop,4.2*pop,0,Math.PI*2);
      g.fillStyle=C.light; g.fill(); g.strokeStyle=WFX_INK; g.lineWidth=1.4; g.stroke();
      g.restore();
      // Planet bercincin (Saturnus antariksa)
      let pr=Math.min(18,r.h*0.3)*pop;
      if(pr>1){
        g.save(); g.translate(px,py); g.rotate(-0.34);
        // Bagian belakang cincin
        g.strokeStyle=WFX_INK; g.lineWidth=5; g.beginPath(); g.ellipse(0,0,pr*1.95,pr*0.58,0,Math.PI,Math.PI*2); g.stroke();
        g.strokeStyle=C.light; g.lineWidth=2.6; g.beginPath(); g.ellipse(0,0,pr*1.95,pr*0.58,0,Math.PI,Math.PI*2); g.stroke();
        // Bola planet kosmik
        let grd=g.createRadialGradient(-pr*0.35,-pr*0.35,pr*0.1,0,0,pr);
        grd.addColorStop(0,"#a87cff"); grd.addColorStop(0.55,C.main); grd.addColorStop(1,C.dark);
        g.beginPath(); g.arc(0,0,pr,0,Math.PI*2); g.fillStyle=grd; g.fill();
        g.strokeStyle=WFX_INK; g.lineWidth=2; g.stroke();
        // Sabuk planet + cincin depan
        g.strokeStyle="#14a8d8"; g.lineWidth=1.4; g.beginPath(); g.moveTo(-pr*0.85,2); g.quadraticCurveTo(0,5,pr*0.85,2); g.stroke();
        g.strokeStyle=WFX_INK; g.lineWidth=5.2; g.beginPath(); g.ellipse(0,0,pr*1.95,pr*0.58,0,0,Math.PI); g.stroke();
        g.strokeStyle=C.light; g.lineWidth=2.6; g.beginPath(); g.ellipse(0,0,pr*1.95,pr*0.58,0,0,Math.PI); g.stroke();
        g.restore();
      }
      // Bintang 4-sudut berkilauan
      stars.forEach(function(st){
        let tw=0.45+0.55*Math.abs(Math.sin(u*9+st.ph));
        let sr=st.r*pop*tw;
        g.save(); g.translate(st.x,st.y); g.beginPath();
        for(let i=0;i<8;i++){ let a=i*Math.PI/4, rr=i%2?sr*0.26:sr; i?g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr):g.moveTo(Math.cos(a)*rr,Math.sin(a)*rr); }
        g.closePath(); g.fillStyle=typeof st.col==="string"?st.col:st.col.light; g.fill();
        g.strokeStyle=WFX_INK; g.lineWidth=1; g.stroke(); g.restore();
      });
    });
    WpnFX.sparks({x:cx,y:cy,n:14,col:C,delay:60,speed:[50,150],size:[2,4.5],dur:760,kind:"shard",grav:-30});
  }
};

function playAnswerFx(effId){
  if(!effId||effId==="highlight"||effId==="none") return;
  let key=ANSWER_FX_MAP[effId]||"slash",C=ANSWER_FX_COL[key]||WFX_COL.cyan,r=_answerRect();
  _answerConfirm(r,C);
  (ANSWER_FX[key]||ANSWER_FX.slash)(r,C);
}
