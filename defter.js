'use strict';
/* ---- yazı biçimi: "☐ " yapılacak, "☑ " yapıldı, ~~üstü çizili~~. Metin düz kalır, görünüş arkadaki katmandan gelir ---- */
const bicimVar=t=>/^☑ |~~[^~\n]+~~/m.test(t);
function bicim(t,isaret){ // isaret: ~~ işaretleri (yazarken) görünsün mü
  return t.split('\n').flatMap((s,i)=>{
    const p=s.split(/(~~[^~]+~~)/).filter(Boolean).flatMap(x=>/^~~[^~]+~~$/.test(x)?[isaret&&el('span',{class:'im'},'~~'),el('s',{},x.slice(2,-2)),isaret&&el('span',{class:'im'},'~~')]:[x]);
    return [i?'\n':'',s.startsWith('☑ ')?el('span',{class:'yapildi'},p):p];
  });
}
const satirBul=(a,k=a.selectionStart)=>{const b=a.value.lastIndexOf('\n',k-1)+1;let s=a.value.indexOf('\n',k);if(s<0)s=a.value.length;return [b,s];};
function degistir(a,b,s,yeni,im){ // tarayıcının kendi geri alması bozulmasın
  a.focus({preventScroll:true});a.setSelectionRange(b,s);
  if(!(yeni?document.execCommand('insertText',false,yeni):b==s||document.execCommand('delete'))||a.value.slice(b,b+yeni.length)!==yeni){a.setRangeText(yeni,a.selectionStart,a.selectionEnd,'end');a.dispatchEvent(new Event('input'));}
  a.setSelectionRange(im,im);
}
function kutuCevir(a,k){
  const im=a.selectionStart,[b,s]=satirBul(a,k),m=/^[☐☑] /.exec(a.value.slice(b,s))?.[0]||'',y=!m?'☐ ':m=='☐ '?'☑ ':'';
  degistir(a,b,b+m.length,y,Math.max(b,im+y.length-m.length));
}
function ustunuCiz(a){
  let b=a.selectionStart,s=a.selectionEnd;if(b==s){[b,s]=satirBul(a);if(/^[☐☑] /.test(a.value.slice(b,s)))b+=2;}
  let x=a.value.slice(b,s);if(!x.trim())return bildir('Önce bir satıra yaz ya da yazıyı seç.');
  if(a.value.slice(b-2,b)=='~~'&&a.value.slice(s,s+2)=='~~'){b-=2;s+=2;x=a.value.slice(b,s);}
  const y=/~~/.test(x)?x.replace(/~~/g,''):x.split('\n').map(q=>q.trim()?q.replace(/^([☐☑] )?(.*)$/,'$1~~$2~~'):q).join('\n');
  degistir(a,b,s,y,b+y.length);
}
function enter(e,a){ // yapılacak satırından sonra yeni kutu; boş kutuda liste biter
  if(!/^insert(LineBreak|Paragraph)$/.test(e.inputType)||a.selectionStart!=a.selectionEnd||!e.cancelable) return;
  const [b]=satirBul(a),k=a.selectionStart,s=a.value.slice(b,k);if(!/^[☐☑] /.test(s)) return;
  e.preventDefault(); if(s.length==2&&satirBul(a)[1]==k) degistir(a,b,k,'',b); else degistir(a,k,k,'\n☐ ',k+3);
}

/* ---- çizim deposu: çizimler IndexedDB'de, yazılar localStorage'da ---- */
let db=null; const kirliC=new Set(), kanal='BroadcastChannel' in window?new BroadcastChannel('ajanda'):null;
const dbAc=()=>new Promise((t,r)=>{const i=indexedDB.open('ajanda',1);i.onupgradeneeded=()=>i.result.createObjectStore('cizim');i.onsuccess=()=>t(i.result);i.onerror=()=>r(i.error);i.onblocked=()=>r(Error('kilitli'));});
async function cizimleriOku(){
  db=await dbAc();await new Promise((t,r)=>{const q=db.transaction('cizim').objectStore('cizim').openCursor();q.onerror=()=>r(q.error);q.onsuccess=()=>{const c=q.result;if(!c)return t();N[c.key]=c.value;c.continue();};});
}
function cizimleriYaz(){
  if(!kirliC.size) return; const L=[...kirliC];
  const hata=()=>{L.forEach(k=>kirliC.add(k));bildir('Çizim kaydedilemedi: cihazın depolama alanı dolu ya da kapalı. Ayarlardan yedek al.',9000);};
  if(!db) return hata(); kirliC.clear();
  try{const t=db.transaction('cizim','readwrite'),o=t.objectStore('cizim');for(const k of L)o.put(N[k],k);t.onabort=hata;t.oncomplete=()=>kanal?.postMessage(L.map(k=>[k,N[k]]));}catch{hata();}
}
kanal?.addEventListener('message',e=>{const d=[];for(const [k,v] of e.data)if(!N[k]||v.u>N[k].u){N[k]=v;d.push(k);}ekraniTazele(d);});

/* ---- kalem. Çizgi: {i kimlik, r renk, k kalınlık, g kâğıdın çizildiği andaki eni (px), p [x,y, dx,dy, ...]}; sayfa eni 5000 birim.
   Çizim bütün sayfanın üstündedir. Çizimli sayfa ilk çizildiği ende dizilir ve ekrana sığacak kadar küçülür: satırlar kaymaz, iz yerinde kalır ---- */
const EN=5000, RENK=['Siyah','Kırmızı','Mavi'];
let kalem=false, arac={r:0,k:14,silgi:false}, kalemVar=false, cizer=null, ciziyor=false;
const cizgiler=k=>{try{const L=JSON.parse(metin('C'+k)||'[]');return Array.isArray(L)?L.filter(c=>c&&typeof c.i=='string'&&Array.isArray(c.p)&&c.p.length>1&&c.p.every(Number.isFinite)).map(c=>({i:c.i,r:[0,1,2].includes(c.r)?c.r:0,k:Math.min(80,Math.max(4,+c.k||14)),g:Math.min(1400,Math.max(260,+c.g||720)),p:c.p})):[];}catch{return [];}};
const cizimBirlestir=(a,b)=>{const L=JSON.parse(a||'[]'),v=new Set(L.map(c=>c.i));return JSON.stringify([...L,...JSON.parse(b||'[]').filter(c=>!v.has(c.i))]);};
const acikNokta=p=>{const o=[];let x=0,y=0;for(let i=0;i<p.length-1;i+=2){x+=p[i];y+=p[i+1];o.push([x,y]);}return o;};
function yol(o){ // noktaların ortasından geçen yumuşak eğri
  if(o.length<3){const [a,b=a]=o;return `M${a[0]} ${a[1]}L${b[0]+(a==b?.1:0)} ${b[1]}`;}
  let d=`M${o[0][0]} ${o[0][1]}`;for(let i=1;i<o.length-1;i++)d+=`Q${o[i][0]} ${o[i][1]} ${(o[i][0]+o[i+1][0])/2} ${(o[i][1]+o[i+1][1])/2}`;const s=o[o.length-1];return d+`L${s[0]} ${s[1]}`;
}
const NS='http://www.w3.org/2000/svg';
function cizgiEl(c){const e=document.createElementNS(NS,'path');e.setAttribute('d',yol(acikNokta(c.p)));e.setAttribute('class','r'+c.r);e.setAttribute('stroke-width',c.k);e.dataset.i=c.i;return e;}
const altSinir=L=>Math.max(0,...L.map(c=>Math.max(...acikNokta(c.p).map(n=>n[1]))));
function cizimBaski(L,g,h){const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox',`0 0 ${EN} ${h*EN/g}`);s.setAttribute('class','cizim');s.append(...L.map(cizgiEl));return s;}
function kagitBaski(k){ // A4'te 170 × 245 mm alan; çizimli sayfa olduğu gibi küçülür
  const L=cizgiler(k),t=metin(k);if(!L.length)return el('div',{class:'kagit cizgili'},el('pre',{},bicim(t)));
  const g=L[0].g,mm=96/25.4,kg=el('div',{class:'kagit cizgili sabit',style:`width:${g}px;--sol:${g<520?2:3}`},el('div',{class:'arka duz'},bicim(t),'\u200b')),kutu=el('div',{style:'overflow:hidden'},kg);
  document.body.append(kutu);kutu.style.position='absolute';const h=Math.max(kg.offsetHeight,Math.ceil((altSinir(L)*g/EN+24)/24)*24,Math.floor(245/170*g/24)*24),z=Math.min(170*mm/g,245*mm/h);kutu.remove();
  kg.style.height=h+'px';kg.style.transform=`scale(${z})`;kutu.style.cssText=`width:${g*z}px;height:${h*z}px;overflow:hidden`;kg.append(cizimBaski(L,g,h));return kutu;
}
function cizimAlani(k,kg,a){
  let L=cizgiler(k),w=0,su=null,geri=[];const s=document.createElementNS(NS,'svg');s.setAttribute('class','cizim'+(kalem?' acikkalem':''));s.setAttribute('role','img');s.setAttribute('aria-label','Kalem alanı');
  const olc=()=>{ // kâğıdın eni ilk çizgiden gelir; yoksa ekrandaki en
    const dis=kg.parentElement?.clientWidth;if(!dis)return;w=L[0]?.g||dis;const z=Math.min(1.25,dis/w),sabit=Math.abs(z-1)>.002;
    kg.style.width=w+'px';kg.style.setProperty('--sol',w<520?2:3);kg.style.transform=sabit?`scale(${z})`:'';
    a.style.minHeight=Math.max(576,Math.ceil((altSinir(L)*w/EN+(kalem?168:24))/24)*24)+'px';boy(a);
    const h=kg.offsetHeight;kg.parentElement.style.height=h*z+'px';s.setAttribute('viewBox',`0 0 ${EN} ${h*EN/w}`);};
  const ciz=()=>{s.replaceChildren(...L.map(cizgiEl));olc();}, sakla=()=>{yaz('C'+k,L.length?JSON.stringify(L):'');};
  const yer=e=>{const b=s.getBoundingClientRect(),o=EN/b.width;return [Math.round((e.clientX-b.left)*o),Math.round((e.clientY-b.top)*o)];};
  const sil=([x,y])=>{const r=60,v=L.filter(c=>{const o=acikNokta(c.p);return o.some((a,i)=>{const b=o[i+1]||a,dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(a[0]+t*dx-x,a[1]+t*dy-y)<r+c.k/2;});});
    if(v.length){su.silinen.push(...v);L=L.filter(c=>!v.includes(c));for(const c of v)s.querySelector(`[data-i="${CSS.escape(c.i)}"]`)?.remove();}};
  const parmak=new Map();
  const vazgec=()=>{if(!su)return;su.el?.remove();if(su.silinen?.length){L.push(...su.silinen);ciz();}su=null;ciziyor=false;};
  s.addEventListener('pointerdown',e=>{
    if(!kalem||e.button>0&&e.pointerType=='mouse') return;
    if(e.pointerType=='pen') kalemVar=true;
    if(e.pointerType=='touch'){parmak.set(e.pointerId,e.clientY);if(kalemVar||parmak.size>1){if(su?.tur=='touch')vazgec();return;}}
    if(su) return; e.preventDefault();document.activeElement?.blur?.();s.setPointerCapture(e.pointerId);ciziyor=true;const n=yer(e),silgi=arac.silgi||(e.buttons&32)>0;
    su={id:e.pointerId,tur:e.pointerType,o:[n],b:[]};if(silgi){su.silinen=[];sil(n);}else{su.el=cizgiEl({i:'',r:arac.r,k:arac.k,p:n});s.append(su.el);}
  });
  s.addEventListener('pointermove',e=>{
    if(parmak.has(e.pointerId)&&su?.id!=e.pointerId){if(kalemVar||parmak.size>1){const d=parmak.get(e.pointerId)-e.clientY;scrollBy(0,d/parmak.size);}parmak.set(e.pointerId,e.clientY);return;}
    if(su?.id!=e.pointerId) return;
    const G=e.getCoalescedEvents?.()||[];for(const q of G.length?G:[e]){const n=yer(q);if(su.silinen){sil(n);continue;}const a=su.o[su.o.length-1];if(Math.hypot(n[0]-a[0],n[1]-a[1])>=8)su.o.push(n);if(q.pressure&&e.pointerType=='pen')su.b.push(q.pressure);}
    if(su.el){su.el.setAttribute('d',yol(su.o));su.el.setAttribute('stroke-width',kalin());}
  });
  const kalin=()=>su.b.length?Math.round(arac.k*(.65+.7*su.b.reduce((a,b)=>a+b)/su.b.length)):arac.k;
  const bitir=e=>{parmak.delete(e.pointerId);if(su?.id!=e.pointerId)return;if(e.type=='pointercancel')return vazgec();
    if(su.silinen){if(su.silinen.length){geri.push({silinen:su.silinen});sakla();}}
    else{let x=0,y=0;const c={i:Date.now().toString(36)+rasgele().slice(0,6),r:arac.r,k:kalin(),g:Math.round(w),p:su.o.flatMap(n=>{const q=[n[0]-x,n[1]-y];[x,y]=n;return q;})};su.el.remove();L.push(c);s.append(cizgiEl(c));geri.push({eklenen:c.i});sakla();}
    su=null;ciziyor=false;olc();};
  s.addEventListener('pointerup',bitir);s.addEventListener('pointercancel',bitir);
  s.addEventListener('touchmove',e=>{if(kalem)e.preventDefault();},{passive:false});
  s.append(...L.map(cizgiEl));requestAnimationFrame(olc);
  cizer={k,s,olc,yenile(){const y=cizgiler(k);if(su)return;L=y;ciz();},geriAl(){const g=geri.pop();if(!g)return bildir('Geri alınacak çizim yok.');if(g.silinen)L.push(...g.silinen.filter(c=>!L.some(q=>q.i==c.i)));else L=L.filter(c=>c.i!=g.eklenen);sakla();ciz();}};
  return s;
}

/* ---- tam sayfa: araçlar + yazı + çizim ---- */
function yenidenCiz(){const y=scrollY;ciz();scrollTo(0,y);}
function tamSayfa(k,etiket){
  const kg=kagit(k,etiket),a=kg.querySelector('textarea'),cz=kalem||cizgiler(k).length,kap=el('div',{class:'kap'},kg),ay=!!metin('Y'+k);
  if(cz){kg.classList.add('cizimli');if(kalem)a.placeholder='';kg.append(cizimAlani(k,kg,a));a.addEventListener('input',()=>cizer?.olc());}else cizer=null;
  kg.addEventListener('pointerdown',e=>{if(e.pointerType=='pen'&&!kalem){e.preventDefault();kalemVar=kalem=true;yenidenCiz();}},true); // kalem değince kalem açılır
  if(ay)kg.classList.add('ayracli');
  const d=(ic,f,oz={})=>el('button',{onpointerdown:e=>e.preventDefault(),onclick:f,...oz},ic), bas=x=>String(!!x);
  const ayrac=d('Ayraç',()=>{yaz('Y'+k,metin('Y'+k)?'':'1');const v=!!metin('Y'+k);kg.classList.toggle('ayracli',v);ayrac.setAttribute('aria-pressed',bas(v));bildir(v?'Ayraç kondu. Defter sayfasında bulursun.':'Ayraç kaldırıldı.');},{'aria-pressed':bas(ay)});
  const sec=(o)=>{Object.assign(arac,o);renkler();};
  const kutu=el('div',{class:'arac',role:'toolbar','aria-label':'Sayfa araçları'});
  function renkler(){kutu.replaceChildren(...(kalem?[d('Yazı',()=>{kalem=false;yenidenCiz();}),...RENK.map((r,i)=>d(el('i',{class:'boya r'+i}),()=>sec({r:i,silgi:false}),{'aria-label':r+' kalem','aria-pressed':bas(!arac.silgi&&arac.r==i)})),d(arac.k>20?'Kalın':'İnce',()=>sec({k:arac.k>20?14:30,silgi:false}),{'aria-label':'Kalem kalınlığı: '+(arac.k>20?'kalın':'ince')}),d('Silgi',()=>sec({silgi:!arac.silgi}),{'aria-pressed':bas(arac.silgi)}),d('Geri al',()=>cizer?.geriAl())]
    :[d('Kalem',()=>{kalem=true;yenidenCiz();}),d('Kutu',()=>kutuCevir(a)),d('Üstünü çiz',()=>ustunuCiz(a)),ayrac]));}
  renkler(); return [kutu,kap];
}

/* ---- defter: tarihsiz sayfalar. S<kimlik> yazı, BS<kimlik> başlık ---- */
let P=null;
const dolu=k=>!!(metin(k).trim()||metin('C'+k)), sayfaAdi=k=>metin('B'+k).trim()||metin(k).trim().split('\n')[0].replace(/^[☐☑] |~~/g,'').slice(0,60)||'Adsız sayfa';
const sayfalar=()=>[...new Set(Object.keys(N).map(k=>/^[BC]?(S[0-9a-z]+)$/.exec(k)?.[1]).filter(Boolean))].filter(k=>dolu(k)||metin('B'+k).trim()).sort();
const yeniSayfa=()=>git('sayfa','S'+Date.now().toString(36).padStart(9,'0')+rasgele().slice(0,4));
function hedef(k){ // not anahtarı -> [görünüm, yer, ad]
  if(k[0]=='S') return ['sayfa',k,sayfaAdi(k)];
  if(k[0]=='H'){const [y,h]=k.slice(1).split('-').map(Number);return ['hafta',kat(pzt(T(y,0,4)),(h-1)*7),`${y}, ${h}. hafta`];}
  if(k[0]=='A'){const t=coz(k.slice(1)+'-01');return ['ay',t,AYLAR[t.getUTCMonth()]+' '+t.getUTCFullYear()];}
  const t=coz(k);return ['gun',t,ad(t)];
}
const DEFTER={
  defter(){
    const L=sayfalar(),Y=Object.keys(N).filter(k=>k[0]=='Y'&&metin(k)).map(k=>k.slice(1)).sort();
    return acik([bas(null,'Defter','Tarihe bağlı olmayan sayfaların'),el('button',{class:'dugme ana',onclick:yeniSayfa},'Yeni sayfa'),el('h2',{},'İçindekiler'),
      L.length?el('ol',{class:'icindekiler'},L.map((k,i)=>el('li',{},el('button',{onclick:()=>git('sayfa',k)},el('span',{},sayfaAdi(k)),el('i'),el('span',{},i+1))))):el('p',{},'Henüz sayfa yok. Toplantı, alışveriş listesi ya da fikirler için bir sayfa aç, burada sırayla görünür.')],
      [el('h2',{},'Ayraçlar'),Y.length?Y.map(k=>{const [g,t,a]=hedef(k);return el('button',{class:'yakin tek',onclick:()=>git(g,t)},el('b',{},a));}):el('p',{},'Bir sayfada Ayraç düğmesine basınca burada görünür.')]);
  },
  sayfa(){
    const k=P,L=sayfalar(),i=L.indexOf(k),b=el('input',{class:'baslik',value:metin('B'+k),placeholder:'Başlık','aria-label':'Sayfa başlığı',maxlength:120,oninput:()=>yaz('B'+k,b.value)});
    return [el('header',{class:'bas'},el('div',{class:'rakam'},i<0?L.length+1:i+1),b,i>0&&ok(-1,'Önceki sayfa',()=>git('sayfa',L[i-1])),i>=0&&i<L.length-1&&ok(1,'Sonraki sayfa',()=>git('sayfa',L[i+1]))),
      tamSayfa(k,'Defter sayfası'),alt(el('button',{onclick:()=>git('defter')},'İçindekiler'),el('button',{onclick:()=>{if(!confirm('Bu sayfa silinsin mi? Geri alınamaz.'))return;for(const x of [k,'B'+k,'C'+k,'Y'+k])if(metin(x))yaz(x,'');git('defter');}},'Sayfayı sil'),yazdirDugme('Bu sayfayı yazdır',()=>yazdir([k],true)))];
  }
};
