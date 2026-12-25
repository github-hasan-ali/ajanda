'use strict';
const AYLAR=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
const GUN=['Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi','Pazar'], DAY=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'], KISA=['Pt','Sa','Ça','Pe','Cu','Ct','Pz'];
const $=s=>document.querySelector(s), GN=864e5;

/* ---- tarih: bütün hesap UTC gün başında ---- */
const T=(y,m,d)=>new Date(Date.UTC(y,m,d)), kat=(t,n)=>new Date(+t+n*GN), sira=t=>(t.getUTCDay()+6)%7, pzt=t=>kat(t,-sira(t));
const iki=n=>String(n).padStart(2,'0'), anahtar=t=>t.toISOString().slice(0,10), coz=k=>new Date(k+'T00:00:00Z');
const bugun=()=>{const n=new Date();return T(n.getFullYear(),n.getMonth(),n.getDate());};
const hafta=t=>{const p=kat(pzt(t),3),y=p.getUTCFullYear();return {y,n:Math.ceil(((p-T(y,0,1))/GN+1)/7)};};
const yilGunu=t=>(t-T(t.getUTCFullYear(),0,1))/GN+1, ad=t=>`${t.getUTCDate()} ${AYLAR[t.getUTCMonth()]} ${t.getUTCFullYear()} ${GUN[sira(t)]}`;
const ag=t=>(t.getUTCMonth()+1)+'-'+t.getUTCDate(), tam=t=>t.getUTCFullYear()==2027;
const tatil=t=>(tam(t)?TATIL2027:TATILSABIT).includes(ag(t)), yarim=t=>(tam(t)?YARIM2027:YARIMSABIT).includes(ag(t));
const ozel=t=>(tam(t)?OZEL2027:OZELSABIT)[ag(t)]||[];
const kirmiziAd=(t,a)=>(tatil(t)||yarim(t))&&/Bayramı|Yılbaşı$|Dayanışma|Demokrasi/.test(a);
const sinif=t=>tatil(t)?'tatil':yarim(t)?'yarim':sira(t)>4?'hs':'';
function evre(t){ // öğlen (UTC 09.00 = İstanbul 12.00) ay döngüsündeki yer; 0 yeni ay, .5 dolunay
  const d=+t/6e4+540; let i=AYANI.findIndex(a=>a>d); if(i<1) return null;
  return (((AYILK+i-1)%4+(d-AYANI[i-1])/(AYANI[i]-AYANI[i-1]))/4)%1;
}

/* ---- küçük yapıcı: metin her zaman metin olarak eklenir ---- */
function el(etiket,oz={},...ic){
  const e=document.createElement(etiket);
  for(const [k,v] of Object.entries(oz)) if(v!=null&&v!==false) k.startsWith('on')?e.addEventListener(k.slice(2),v):k=='class'?e.className=v:e.setAttribute(k,v===true?'':v);
  e.append(...ic.flat(Infinity).filter(x=>x!=null&&x!==false)); return e;
}
function svg(kutu,yol,oz={}){const n='http://www.w3.org/2000/svg',s=document.createElementNS(n,'svg');s.setAttribute('viewBox',kutu);s.setAttribute('aria-hidden','true');
  for(const y of yol){const e=document.createElementNS(n,y[0]);for(const k in y[1])e.setAttribute(k,y[1][k]);s.append(e);}for(const k in oz)s.setAttribute(k,oz[k]);return s;}
const ok=(yon,etiket,git)=>el('button',{class:'ok','aria-label':etiket,onclick:git},svg('0 0 20 20',[['path',{d:yon<0?'M13 3 6 10l7 7':'M7 3l7 7-7 7',fill:'none',stroke:'currentColor','stroke-width':1.6,'stroke-linecap':'round'}]]));
function aySimgesi(t){const p=evre(t); if(p==null) return null; const R=8,w=p>.5,f=w?1-p:p,rx=Math.abs(Math.cos(2*Math.PI*f))*R;
  return svg('0 0 18 18',[['circle',{cx:9,cy:9,r:R,fill:'none',stroke:'currentColor','stroke-width':.8}],['path',{transform:`translate(9 9) scale(${w?-1:1} 1)`,d:`M0 ${-R}A${R} ${R} 0 0 0 0 ${R}A${rx} ${R} 0 0 ${f<.25?0:1} 0 ${-R}z`,fill:'currentColor'}]],{width:18});}

/* ---- notlar: anahtar -> {t: metin, u: değişme anı}. Gün 2027-01-04, hafta H2027-01, ay A2027-01 ---- */
const oku=(k,y)=>{try{return JSON.parse(localStorage.getItem(k))??y;}catch{return y;}};
let N=oku('ajanda.notlar',{}), kirli=false,  bekle, esitBekle;
const metin=k=>N[k]?.t||'';
function kaydet(){clearTimeout(bekle); cizimleriYaz(); if(!kirli) return; try{localStorage.setItem('ajanda.notlar',JSON.stringify(Object.fromEntries(Object.entries(N).filter(([k])=>k[0]!='C'))));kirli=false;}catch{bildir('Not kaydedilemedi: cihazın depolama alanı dolu ya da kapalı. Ayarlardan yedek al.',9000);}}
const koyN=(k,v)=>{N[k]=v;if(k[0]=='C')kirliC.add(k);else kirli=true;};
function yaz(k,t){koyN(k,{t,u:Math.max(Date.now(),(N[k]?.u||0)+1)});clearTimeout(bekle);bekle=setTimeout(kaydet,250);if(baglanti()){clearTimeout(esitBekle);esitBekle=setTimeout(()=>esitle(),baglanti().tur=='github'?30000:4000);}}
let bZ; function bildir(t,ms=3500){clearTimeout(bZ);$('#bildirim').textContent=t;bZ=setTimeout(()=>$('#bildirim').textContent='',ms);}

/* ---- görünümler ---- */
let G='gun', S=bugun();
function git(g,t=S,gecmis=true){kaydet();G=g;if(typeof t=='string')P=t;else S=t;ciz();scrollTo(0,0);if(gecmis){const h='#'+g+'/'+(g=='sayfa'?P:anahtar(S));if(h!=location.hash)history.pushState(null,'',h);}}
function adresten(){const q=/^#sayfa\/(S[0-9a-z]{6,24})$/.exec(location.hash);if(q)return git('sayfa',q[1],false);const m=/^#(gun|hafta|ay|yil|defter|ara|ayar)\/(\d{4}-\d\d-\d\d)$/.exec(location.hash),t=m&&coz(m[2]);if(m&&!isNaN(t))git(m[1],t,false);else git('gun',bugun(),false);}
const boy=a=>{a.style.height='auto';a.style.height=Math.ceil(a.scrollHeight/24)*24+'px';};
const IOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||navigator.platform=='MacIntel'&&navigator.maxTouchPoints>1;
function kagit(k,etiket,kisa){
  const arka=el('div',{class:'arka'+(IOS?' ios':''),'aria-hidden':'true'}), kg=el('div',{class:'kagit cizgili'+(kisa?' kisa':'')});
  const a=el('textarea',{'data-k':k,'aria-label':etiket,placeholder:kisa?etiket:'Buraya yaz',spellcheck:'false',oninput:()=>{yaz(k,a.value);a.boya();boy(a);},onbeforeinput:e=>enter(e,a),
    onclick:e=>{ // satır başındaki boşluğa ya da kutuya dokununca kutu değişir
      if(a.selectionStart!=a.selectionEnd)return;const [b,s]=satirBul(a),sol=parseFloat(getComputedStyle(a).paddingLeft),x=e.offsetX-sol,st=a.value.slice(b,s);
      if(st.trim()&&(e.offsetX<sol-10||/^[☐☑] /.test(st)&&x<20&&a.selectionStart<=b+2)&&e.offsetY<a.scrollHeight-48)kutuCevir(a);}}); a.value=metin(k);
  a.boya=()=>{const v=bicimVar(a.value);kg.classList.toggle('bicimli',v);arka.replaceChildren(...(v?[...bicim(a.value,true).flat(Infinity).filter(Boolean),'\u200b']:[]));};
  a.boya(); requestAnimationFrame(()=>boy(a)); kg.append(el('div',{class:'yazi'},arka,a)); return kg;
}
const ozelListe=t=>ozel(t).length?el('ul',{class:'ozel'},ozel(t).map(a=>el('li',{class:kirmiziAd(t,a)?'tatil':''},a))):null;
const bas=(rakam,b,s,geri,ileri,sag,cl='')=>el('header',{class:'bas'},rakam!=null&&el('div',{class:'rakam '+cl},rakam),el('div',{class:'ad'},el('b',{},b),el('span',{},s)),sag,geri,ileri);
const alt=(...x)=>el('div',{class:'alt'},...x), bugunDugme=()=>el('button',{onclick:()=>git(G,bugun())},'Bugün'), yazdirDugme=(t,f)=>el('button',{onclick:f},t);
const ayAralik=(a,b,L)=>a.getUTCMonth()==b.getUTCMonth()?`${a.getUTCDate()} – ${b.getUTCDate()} ${L[a.getUTCMonth()]}`:`${a.getUTCDate()} ${L[a.getUTCMonth()]} – ${b.getUTCDate()} ${L[b.getUTCMonth()]}`;
const hAnahtar=t=>{const h=hafta(t);return `H${h.y}-${iki(h.n)}`;}, aAnahtar=t=>'A'+anahtar(t).slice(0,7);
function miniAy(y,m,yilli){
  const b=T(y,m,1),n=T(y,m+1,0).getUTCDate(),bg=+bugun();
  return el('section',{class:'mini'},el('button',{onclick:()=>git('ay',b)},AYLAR[m]+(yilli?' '+y:'')),el('div',{},KISA.map(g=>el('span',{},g)),Array.from({length:sira(b)},()=>el('i')),Array.from({length:n},(_,i)=>{const t=kat(b,i),x=dolu(anahtar(t));
    return el('button',{class:[x&&'var',+t==bg&&'bugun',yilli&&+t==+S&&'secili',!yarim(t)&&sinif(t)].filter(Boolean).join(' '),'aria-label':ad(t)+(x?', notu var':''),onclick:()=>git('gun',t)},yarim(t)?el('span',{class:'yarim',style:'font-size:14px'},i+1):i+1);})));
}
function yaklasan(t){ // sonraki 60 gündeki özel günler; Ramazan'ın her günü tek tek yazılmaz
  const L=[];for(let i=1;i<=60&&L.length<6;i++){const q=kat(t,i);for(const a of ozel(q))if(!/^Ramazan, (?!1\.)/.test(a)&&L.length<6)L.push([q,a]);}
  return L.length?[el('h2',{},'Yaklaşan özel günler'),L.map(([q,a])=>el('button',{class:'yakin',onclick:()=>git('gun',q)},el('b',{},`${q.getUTCDate()} ${AYLAR[q.getUTCMonth()]}`),el('span',{class:kirmiziAd(q,a)?'tatil':''},a)))]:null;
}
const acik=(sol,yan,cl='')=>[el('div',{class:'acik '+cl},el('div',{class:'solsayfa'},sol),el('aside',{class:'yansayfa'},yan))];
const ANDROID=/Android/.test(navigator.userAgent), A={es:false,geri:false,yer:null,kaynak:null}; // ayarlar sayfasında açık olan seçenekler
const bag=(href,t)=>el('a',{href,target:'_blank',rel:'noopener noreferrer'},t);
function ghForm(){
  const depo=el('input',{class:'alan',id:'depo',placeholder:'kullaniciadi/ajanda-notlarim',autocapitalize:'off',autocomplete:'off',spellcheck:'false',value:sahip&&sahip+'/ajanda-notlarim'}),anh=el('input',{class:'alan',id:'anh',type:'password',autocomplete:'off'});
  return el('section',{class:'form'},el('ol',{},el('li',{},bag('https://github.com/new?name=ajanda-notlarim&visibility=private','Özel not deponu aç'),'. Adı ajanda-notlarim, görünürlüğü Private olsun. Daha önce açtıysan onu kullan.'),el('li',{},bag('https://github.com/settings/personal-access-tokens/new?name=Ajanda&contents=write','Erişim anahtarı oluştur'),'. Only select repositories ile yalnızca bu depoyu seç, Contents iznini Read and write yap.'),el('li',{},'Depo adını ve anahtarı buraya yaz.')),
    el('label',{for:'depo'},'Depo'),depo,el('label',{for:'anh'},'Erişim anahtarı'),anh,el('p',{style:'margin-top:10px'},'Anahtar bu cihazın tarayıcısında saklanır. Ortak kullanılan bilgisayarda girme.'),el('button',{class:'dugme ana',onclick:()=>bagla(depo.value,anh.value)},'GitHub’a bağlan'));
}
const KURALLAR="{\n  \"rules\": {\n    \"ajanda\": {\n      \"$kisi\": {\n        \".read\": \"auth != null && auth.uid === $kisi\",\n        \".write\": \"auth != null && auth.uid === $kisi\",\n        \"notlar\": {\n          \"$not\": {\n            \".validate\": \"newData.hasChildren(['t','u']) && newData.child('t').isString() && newData.child('u').isNumber() && (!data.exists() || newData.child('u').val() >= data.child('u').val())\"\n          }\n        }\n      }\n    }\n  }\n}";
function fbForm(){
  const g=(id,oz)=>el('input',{class:'alan',id,autocapitalize:'off',spellcheck:'false',...oz});
  const kod=el('textarea',{class:'kod',id:'fbkod',rows:5,spellcheck:'false',placeholder:'const firebaseConfig = { ... }'}),ps=g('fbposta',{type:'email',autocomplete:'username'}),pr=g('fbparola',{type:'password',autocomplete:'current-password'});
  return el('section',{class:'form'},el('p',{},'Notların kendi Firebase projende saklanır, ücretsiz planda 1 GB yer var. Kurulum bir kez yapılır, öbür cihazlarda yalnızca aşağıdaki üç alanı doldurursun.'),
    el('ol',{},el('li',{},bag('https://console.firebase.google.com/','Firebase konsolunda'),' yeni proje aç.'),el('li',{},'Authentication bölümünde Email/Password girişini aç, Users sekmesinden kendine bir e-posta ve parola ekle.'),el('li',{},'Realtime Database oluştur. Kurallar (Rules) sekmesine şu düğmeyle kopyaladığın metni yapıştırıp yayınla: ',el('button',{class:'dugme',type:'button',onclick:async()=>{try{await navigator.clipboard.writeText(KURALLAR);bildir('Kurallar kopyalandı.');}catch{bildir('Kopyalanamadı. Kurallar uygulama deposundaki firebase-kurallari.json dosyasında.',7000);}}},'Kuralları kopyala')),el('li',{},'Proje ayarlarında bir Web uygulaması ekle, çıkan firebaseConfig kodunu kopyala.')),
    el('label',{for:'fbkod'},'firebaseConfig kodu'),kod,el('label',{for:'fbposta'},'E-posta'),ps,el('label',{for:'fbparola'},'Parola'),pr,el('p',{style:'margin-top:10px'},'Parola saklanmaz. Giriş bu cihazda açık kalır, ortak kullanılan bilgisayarda bağlanma.'),el('button',{class:'dugme ana',onclick:()=>fbBagla(kod.value,ps.value,pr.value)},'Firebase’e bağlan'));
}
const C={...DEFTER,
  gun(){
    const t=S,m=t.getUTCMonth(),i=sira(t),p=pzt(t),h=hafta(t);
    const serit=el('div',{class:'serit'},KISA.map((g,n)=>{const q=kat(p,n);return el('button',{class:dolu(anahtar(q))?'var':'','aria-current':n==i?'date':null,'aria-label':ad(q),onclick:()=>git('gun',q)},el('small',{},g),el('i',{class:sinif(q)},q.getUTCDate()));}));
    return acik([bas(t.getUTCDate(),AYLAR[m]+' '+GUN[i],`${MON[m]} ${DAY[i]}, ${t.getUTCFullYear()}`,ok(-1,'Önceki gün',()=>git('gun',kat(t,-1))),ok(1,'Sonraki gün',()=>git('gun',kat(t,1))),el('div',{class:'sag',title:'Ay evresi ve yılın günü'},aySimgesi(t),yilGunu(t))),
      serit,tamSayfa(anahtar(t),ad(t)+' notu'),ozelListe(t),alt(el('button',{onclick:()=>git('hafta')},h.n+'. hafta'),bugunDugme(),yazdirDugme('Bu günü yazdır',()=>yazdir([t],true)))],[miniAy(t.getUTCFullYear(),m,true),yaklasan(t)],'gun');
  },
  hafta(){
    const p=pzt(S),h=hafta(S),g=[0,1,2,3,4,5,6].map(n=>kat(p,n));
    return acik([bas(h.n,ayAralik(p,g[6],AYLAR),`${h.n}. hafta, ${h.y}`,ok(-1,'Önceki hafta',()=>git('hafta',kat(S,-7))),ok(1,'Sonraki hafta',()=>git('hafta',kat(S,7)))),
      el('div',{class:'gunler'},g.map((t,n)=>el('button',{class:'satir',onclick:()=>git('gun',t),'aria-label':ad(t)},el('span',{class:'r'},el('b',{class:sinif(t)},t.getUTCDate()),el('span',{},GUN[n])),el('span',{class:'y'},metin(anahtar(t)).trim()?el('p',{},bicim(metin(anahtar(t)))):metin('C'+anahtar(t))&&el('p',{class:'hs'},'Çizim'),ozel(t).map(a=>el('small',{class:kirmiziAd(t,a)?'tatil':''},'— '+a))))))],
      [el('h2',{},'Haftanın notları'),kagit(hAnahtar(S),'Bu hafta için not',true),alt(bugunDugme(),yazdirDugme('Bu haftayı yazdır',()=>yazdir(g)))]);
  },
  ay(){
    const y=S.getUTCFullYear(),m=S.getUTCMonth(),b=T(y,m,1),p=pzt(b),son=T(y,m+1,0),n=Math.ceil((sira(b)+son.getUTCDate())/7)*7,bg=+bugun();
    return acik([bas(m+1,`${AYLAR[m]} ${y}`,`${MON[m]} ${y}`,ok(-1,'Önceki ay',()=>git('ay',T(y,m-1,1))),ok(1,'Sonraki ay',()=>git('ay',T(y,m+1,1)))),
      el('div',{class:'ay'},KISA.map(g=>el('div',{class:'g'},g)),Array.from({length:n},(_,i)=>{const t=kat(p,i),x=dolu(anahtar(t)),ilk=metin(anahtar(t)).trim().split('\n')[0].replace(/~~/g,'');return el('button',{class:(t.getUTCMonth()!=m?'dis ':'')+(+t==bg?'bugun':''),'aria-label':[ad(t),...ozel(t),x&&'notu var'].filter(Boolean).join(', '),onclick:()=>git('gun',t)},el('b',{class:sinif(t)},t.getUTCDate()),ozel(t).slice(0,1).map(a=>el('small',{class:kirmiziAd(t,a)?'tatil':''},a)),x&&el('em',{},ilk||'Çizim'));}))],
      [el('h2',{},'Ayın notları'),kagit(aAnahtar(S),'Bu ay için not',true),alt(bugunDugme(),yazdirDugme('Bu ayın notlarını yazdır',()=>yazdir(Array.from({length:son.getUTCDate()},(_,i)=>kat(b,i)))))]);
  },
  yil(){
    const y=S.getUTCFullYear();
    return [bas(null,String(y),'Kırmızı günler resmî tatil. Nokta olan günlerde not var.',ok(-1,'Önceki yıl',()=>git('yil',T(y-1,0,1))),ok(1,'Sonraki yıl',()=>git('yil',T(y+1,0,1)))),
      y!=2027&&el('p',{class:'hs'},'Dinî bayram ve kandiller yalnızca 2027 için işli.'),
      el('div',{class:'yil'},AYLAR.map((_,m)=>miniAy(y,m)))];
  },
  ara(){
    const liste=el('div'),kc=s=>s.toLocaleLowerCase('tr'),q=el('input',{class:'alan',type:'search',placeholder:'Notlarda ara','aria-label':'Notlarda ara',oninput:bul});
    function bul(){const a=kc(q.value.trim()),r=Object.keys(N).filter(k=>/^[\dHAS]/.test(k)&&metin(k).trim()||/^BS/.test(k)&&metin(k).trim()&&!metin(k.slice(1)).trim()).map(k=>k.replace(/^B/,'')).filter(k=>!a||kc(metin(k)+'\n'+metin('B'+k)).includes(a)).sort((x,y)=>(N[y]?.u||0)-(N[x]?.u||0));
      liste.replaceChildren(...(r.length?r.slice(0,200).map(k=>{const s=metin(k),i=a?kc(s).indexOf(a):0,v=i>=0,b=Math.max(0,i-40),[g,t,isim]=hedef(k);
        return el('button',{class:'sonuc',onclick:()=>git(g,t)},el('b',{},isim),el('span',{},(b?'…':'')+s.slice(b,Math.max(0,i)),a&&v&&el('mark',{},s.slice(i,i+a.length)),s.slice(v?i+a.length:0,(v?i+a.length:0)+120)));})
        :[el('p',{style:'padding:20px 0'},a?'Bu sözü içeren not yok.':'Henüz not yok. Yazdıkların burada listelenir.')]));}
    bul(); requestAnimationFrame(()=>q.focus()); return [bas(null,'Ara','Bütün günler, haftalar, aylar ve defter sayfaları. El yazısında arama yapılmaz.'),q,liste];
  },
  ayar(){
    const b=baglanti(),son=oku('ajanda.son',null),dy=oku('ajanda.dosyaYedek',null),tarih=t=>new Date(t).toLocaleString('tr-TR',{dateStyle:'medium',timeStyle:'short'});
    const dg=(t,f,ana)=>el('button',{class:'dugme'+(ana?' ana':''),onclick:f},t), kurulu=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
    const sec=(o)=>()=>{Object.assign(A,o);yenidenCiz();}, secenek=(t,a,acik,f)=>el('button',{class:'secenek','aria-pressed':String(!!acik),onclick:f},el('b',{},t),el('span',{},a));
    const yerler=(yer)=>el('div',{class:'secenekler'},yer=='geri'&&secenek('Dosyadan','Daha önce aldığın yedek dosyası',false,()=>$('#dosya').click()),
      GOOGLE_ISTEMCI&&secenek('Google Drive','Google hesabınla girersin',false,googleGiris),
      secenek('GitHub','Kendi özel depon',A.yer==yer&&A.kaynak=='github',sec({yer,kaynak:'github'})),secenek('Firebase','Kendi Firebase projen',A.yer==yer&&A.kaynak=='firebase',sec({yer,kaynak:'firebase'})));
    const form=yer=>A.yer==yer&&A.kaynak?(A.kaynak=='github'?ghForm():fbForm()):null, es=!!b||A.es;
    return [bas(null,'Ayarlar',b?'Eşitlemeli çalışıyor':'Notların yalnızca bu cihazda'),el('div',{class:'ayar'},
      el('h2',{},'Çalışma şekli'),el('div',{class:'secenekler'},
        secenek('Eşitlemesiz','Notların yalnızca bu cihazda durur',!es,()=>{if(b){if(!confirm('Eşitleme kapansın mı? Notların bu cihazda kalır.'))return;for(const k of ['baglanti','taban','son','depo'])localStorage.removeItem('ajanda.'+k);bildir('Eşitleme kapandı. Notların bu cihazda duruyor.');}Object.assign(A,{es:false,kaynak:null});yenidenCiz();}),
        secenek('Eşitlemeli','Bütün cihazlarında aynı notlar',es,sec({es:true}))),
      b?[el('p',{},(b.tur=='google'?`Google Drive’a bağlı${b.kim?' ('+b.kim+')':''}. `:b.tur=='firebase'?`Firebase’e bağlı (${b.kim}). `:`${b.depo} deposuna bağlı. `)+(son?'Son eşitleme: '+tarih(son)+'.':'Henüz eşitlenmedi.')),dg('Şimdi eşitle',()=>esitle(true),true)]
      :A.es&&[el('p',{},'Notların nerede saklansın? Bu cihazda da durmaya devam ederler.'),yerler('es'),form('es')],
      el('h2',{},'Yedek al'),el('p',{},'Bütün notların tek dosyada, istediğin yere. '+(dy?'Son dosya yedeği: '+tarih(dy)+'.':'Henüz dosya yedeği almadın.')),
      IOS?dg('Dosyalar’a ya da iCloud’a kaydet',()=>yedekle('paylas'),true):ANDROID?[dg('Drive’a ya da başka yere gönder',()=>yedekle('paylas'),true),dg('Bu cihaza indir',()=>yedekle())]:[window.showSaveFilePicker&&dg('Yerini seçip kaydet',()=>yedekle('sec'),true),dg('İndirilenlere kaydet',()=>yedekle())],
      el('h2',{},'Notlarımı geri al'),A.geri?[el('p',{},'Nereden almak istiyorsun? Gelen notlar buradakilere eklenir, hiçbiri silinmez. GitHub ya da Firebase seçersen oradan eşitlemeli devam edersin.'),yerler('geri'),form('geri')]:dg('Geri al',sec({geri:true})),
      el('h2',{},'Uygulamayı kur'),kurulu?el('p',{},'Uygulama bu cihazda kurulu.'):kurIstek?dg('Bu cihaza kur',kur,true):el('p',{},IOS?'Safari’de Paylaş, sonra Ana Ekrana Ekle.':ANDROID?'Tarayıcı menüsünde Uygulamayı yükle ya da Ana ekrana ekle.':'Chrome ve Edge’de adres çubuğundaki yükle simgesi.'),
      dg('Uygulamayı paylaş',paylas),el('p',{},'Paylaşınca yalnızca boş ajanda gider, notların gitmez.'),
      sahip&&[el('h2',{},'Kendi kopyan'),el('p',{},'Ajandayı kendi GitHub’ına alırsan adresi de uygulaması da senin olur. Mecburi değil, buradan da kullanabilirsin.'),el('ol',{},el('li',{},bag(`https://github.com/${sahip}/${uygDepo}/generate`,'Ajandayı kopyala'),'. Adı ajanda, görünürlüğü Public olsun. İçinde notların olmaz.'),el('li',{},'Yeni deponda Settings, Pages bölümünde Branch için main seç, Save de.'),el('li',{},'Birkaç dakika sonra kullaniciadin.github.io/ajanda adresinde açılır.'))])];
  }
};
function ciz(){cizer=null;$('#sayfa').className='g-'+G;for(const d of document.querySelectorAll('#sekme button'))d.dataset.g==(G=='sayfa'?'defter':G)?d.setAttribute('aria-current','page'):d.removeAttribute('aria-current');$('#sayfa').replaceChildren(...C[G]().flat(Infinity).filter(Boolean));serit();document.title=G=='gun'?ad(S):G=='sayfa'?sayfaAdi(P):'Ajanda';}

/* ---- yazdırma: A4, solda delgeç payı ---- */
function yazdir(L,bos){ // öğe: gün ya da defter sayfası anahtarı
  kaydet(); const A=t=>typeof t=='string'?t:anahtar(t); L=L.filter(t=>bos||dolu(A(t))); if(!L.length) return bildir('Burada yazdırılacak günlük not yok.');
  $('#baski').replaceChildren(...L.map(t=>{const k=A(t),s=typeof t=='string';return el('section',{class:'yaprak'},s?bas(null,metin('B'+k)||'Defter',''):bas(t.getUTCDate(),AYLAR[t.getUTCMonth()]+' '+GUN[sira(t)],t.getUTCFullYear()+', '+hafta(t).n+'. hafta'),kagitBaski(k),!s&&ozelListe(t));}));
  print();
}

/* ---- yedek ---- */
const gecerli=o=>o&&typeof o=='object'&&!Array.isArray(o)?Object.fromEntries(Object.entries(o).filter(([k,v])=>/^([CY]?(\d{4}-\d\d-\d\d|[HA]\d{4}-\d\d|S[0-9a-z]{6,24})|BS[0-9a-z]{6,24})$/.test(k)&&v&&typeof v.t=='string'&&Number.isFinite(v.u))):null;
async function yedekle(yol){
  kaydet();const m=JSON.stringify({ajanda:1,notlar:N},null,1),isim=`ajanda-yedek-${anahtar(bugun())}`,tamam=t=>{koy('ajanda.dosyaYedek',Date.now());if(G=='ayar')yenidenCiz();bildir(t);};
  try{
    if(yol=='paylas') for(const [u,tur] of [['.json','application/json'],['.txt','text/plain']]){const files=[new File([m],isim+u,{type:tur})];if(navigator.canShare?.({files})){await navigator.share({files});return tamam('Yedek alındı.');}}
    if(yol=='sec'){const h=await showSaveFilePicker({suggestedName:isim+'.json',types:[{description:'Ajanda yedeği',accept:{'application/json':['.json']}}]}),w=await h.createWritable();await w.write(m);await w.close();return tamam('Yedek kaydedildi: '+h.name);}
  }catch(e){if(e.name=='AbortError')return;}
  const a=el('a',{href:URL.createObjectURL(new Blob([m],{type:'application/json'})),download:isim+'.json'});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1e4);tamam('Yedek indirildi.');
}
$('#dosya').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const j=JSON.parse(await f.text()),o=j.ajanda==1&&gecerli(j.notlar);if(!o)throw 0;let n=0;
  for(const k in o){const b=N[k];if(b?.t===o[k].t)continue;n++;if(!b||!b.t.trim())yaz(k,o[k].t);else if(o[k].t.trim())yaz(k,birlestirK(k,b,o[k]));}
  Object.assign(A,{geri:false,kaynak:null});kaydet();ciz();bildir(n?`${n} kayıt yedekten geri geldi.`:'Yedekteki notlar zaten burada.');}catch{bildir('Bu dosya bir ajanda yedeği değil.');}});
const birlestirK=(k,y,u)=>{if(k[0]=='C')try{return cizimBirlestir(y.t,u.t);}catch{}return 'CBY'.includes(k[0])?(y.u>u.u?y:u).t:birlestir(y.t,u.t);};
const birlestir=(a,b)=>a.includes(b)?a:b.includes(a)?b:a+'\n\n--- öbür cihazdan ---\n'+b;

/* ---- eşitleme. Kaynak: Google Drive (uygulamanın gizli klasörü) ya da özel GitHub deposu ---- */
const baglanti=()=>oku('ajanda.baglanti',null), koy=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const coznot=ham=>{let j;try{j=JSON.parse(ham);}catch{}const n=j?.ajanda==1&&gecerli(j.notlar);if(!n)throw {bozuk:1};return n;};
async function iste(url,jeton,o={}){
  const r=await fetch(url,{cache:'no-store',...o,headers:{...(jeton&&{Authorization:'Bearer '+jeton}),...o.headers}});
  if(!r.ok){const e=Error('ag');e.kod=r.status;throw e;} return r;
}
const gh=(b,yol,o={})=>iste('https://api.github.com/repos/'+b.depo+yol,b.anahtar,{...o,headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...o.headers}});
const tabanAd=k=>k.replace(/^[BCY]/,'');
async function blobSha(m){const u=new TextEncoder().encode(m),h=new TextEncoder().encode(`blob ${u.length}\0`),x=new Uint8Array(h.length+u.length);x.set(h);x.set(u,h.length);return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1',x)),q=>q.toString(16).padStart(2,'0')).join('');}
const DR='https://www.googleapis.com/';
// her kaynak: al() -> {uzak: birleşik notlar, kendi: üstüne yazılacak dosyanın notları, im}, koy(im, metin, kendi)
const KAYNAK={
  github:{ // notlar/<gün>.json; yalnız değişen dosya iner, yalnız değişen dosya gider, hepsi tek kayıtta
    async al(b){
      const d=await(await gh(b,'')).json(); if(d.private!==true) throw {acik:1};
      const dal=d.default_branch,kod=encodeURIComponent(dal); let bas;
      try{bas=(await(await gh(b,'/git/ref/heads/'+kod)).json()).object.sha;}
      catch(e){if(e.kod!=409&&e.kod!=404)throw e; // boş depo: ilk kaydı aç
        await gh(b,'/contents/README.md',{method:'PUT',body:JSON.stringify({message:'Not deposu',content:b64('# Ajanda notlarım\n\nBu dosyaları ajanda uygulaması yazar. Depo özel kalsın.\n')})});
        bas=(await(await gh(b,'/git/ref/heads/'+kod)).json()).object.sha;}
      let on=oku('ajanda.depo',null); if(on?.depo!=b.depo) on={depo:b.depo,y:{}};
      const uzak={},y={},kendi={}; let agac=on.agac;
      const eksik=v=>Object.keys(v.d).some(k=>!N[k]);
      if(bas==on.bas&&!Object.values(on.y).some(eksik)) Object.assign(y,on.y);
      else{
        agac=(await(await gh(b,'/git/commits/'+bas)).json()).tree.sha;
        const A=(await(await gh(b,'/git/trees/'+agac+'?recursive=1')).json()).tree.filter(f=>f.type=='blob'&&/^(notlar\/[\w-]+|notlar)\.json$/.test(f.path)),iste=[];
        for(const f of A){const v=on.y[f.path];if(v&&v.s==f.sha&&!eksik(v))y[f.path]=v;else iste.push(f);}
        for(let i=0;i<iste.length;i+=8) await Promise.all(iste.slice(i,i+8).map(async f=>{
          const n=coznot(await(await gh(b,'/git/blobs/'+f.sha,{headers:{Accept:'application/vnd.github.raw+json'}})).text()),v={s:f.sha,d:{}};
          for(const k in n){v.d[k]=n[k].u;if(!uzak[k]||n[k].u>uzak[k].u)uzak[k]=n[k];} y[f.path]=v;}));
      }
      for(const v of Object.values(y))for(const k in v.d)if(!kendi[k]||v.d[k]>kendi[k].u)kendi[k]={u:v.d[k]};
      return {uzak,kendi,im:{dal,kod,bas,agac,y,depo:b.depo}};
    },
    async koy(b,im,_,kendi){
      const G=new Set(Object.keys(N).filter(k=>kendi[k]?.u!==N[k].u).map(tabanAd)),yeni=[];
      const grup={};for(const k in N){const g=tabanAd(k);if(G.has(g))(grup[g]??={})[k]=N[k];}
      for(const g in grup){const m=JSON.stringify({ajanda:1,notlar:grup[g]},null,1);yeni.push({path:`notlar/${g}.json`,m,d:Object.fromEntries(Object.entries(grup[g]).map(([k,v])=>[k,v.u])),s:await blobSha(m)});}
      for(let i=0;i<yeni.length;i+=8) await Promise.all(yeni.slice(i,i+8).map(f=>gh(b,'/git/blobs',{method:'POST',body:JSON.stringify({content:b64(f.m),encoding:'base64'})})));
      const agac=(await(await gh(b,'/git/trees',{method:'POST',body:JSON.stringify({base_tree:im.agac,tree:yeni.map(f=>({path:f.path,mode:'100644',type:'blob',sha:f.s}))})})).json()).sha;
      const kayit=(await(await gh(b,'/git/commits',{method:'POST',body:JSON.stringify({message:'Notlar güncellendi',tree:agac,parents:[im.bas]})})).json()).sha;
      await gh(b,'/git/refs/heads/'+im.kod,{method:'PATCH',body:JSON.stringify({sha:kayit,force:false})}); // araya başka cihaz girdiyse 422 döner, baştan denenir
      Object.assign(im,{bas:kayit,agac});for(const f of yeni)im.y[f.path]={s:f.s,d:f.d};
    },
    bitti(im){koy('ajanda.depo',{depo:im.depo,bas:im.bas,agac:im.agac,y:im.y});}
  },
  google:{ // her cihaz yalnız kendi dosyasına yazar, hepsini okur; iki cihaz birbirinin dosyasını ezemez
    async al(b){
      const ad='notlar-'+cihaz()+'.json',L=[];let sayfa='';
      do{const j=await(await iste(DR+'drive/v3/files?spaces=appDataFolder&pageSize=100&fields=nextPageToken,files(id,name)'+(sayfa&&'&pageToken='+encodeURIComponent(sayfa)),b.anahtar)).json();L.push(...j.files);sayfa=j.nextPageToken||'';}while(sayfa);
      const uzak={};let kendi={},im=null;
      for(const [f,n] of await Promise.all(L.filter(f=>/^notlar-/.test(f.name)).map(async f=>[f,coznot(await(await iste(DR+'drive/v3/files/'+f.id+'?alt=media',b.anahtar)).text())]))){
        if(f.name==ad){kendi=n;im=f.id;} for(const k in n)if(!uzak[k]||n[k].u>uzak[k].u)uzak[k]=n[k];}
      return {uzak,kendi,im};
    },
    koy(b,id,m){
      if(id) return iste(DR+'upload/drive/v3/files/'+id+'?uploadType=media',b.anahtar,{method:'PATCH',headers:{'Content-Type':'application/json'},body:m});
      const s='ajanda'+cihaz();return iste(DR+'upload/drive/v3/files?uploadType=multipart',b.anahtar,{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+s},
        body:`--${s}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({name:'notlar-'+cihaz()+'.json',parents:['appDataFolder']})}\r\n--${s}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${m}\r\n--${s}--`});
    }
  },
  firebase:{ // Realtime Database: /ajanda/<kişi>/notlar. Yalnız değişen notlar gider; kurallar eski notun yeniyi ezmesine izin vermez
    async al(b){const x=fbYol(b,await fbJeton(b)),j=await(await iste(x)).json(),n=j?gecerli(j):{};if(!n)throw {bozuk:1};return {uzak:n,kendi:n,im:x};},
    async koy(b,x,m,kendi){const f=Object.fromEntries(Object.entries(N).filter(([k,v])=>kendi[k]?.u!==v.u||kendi[k].t!==v.t));
      try{await iste(x,null,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(f)});}catch(e){if(e.kod==401||e.kod==403){const h=Error('kural');h.kod=409;throw h;}throw e;}}
  }
};
/* Firebase girişi: parola saklanmaz, yalnız yenileme anahtarı saklanır */
const fbYol=(b,j)=>`${b.adres}/ajanda/${b.uid}/notlar.json?auth=${encodeURIComponent(j)}`;
async function fbJeton(b){
  if(b.jeton&&Date.now()<b.biter) return b.jeton;
  let j;try{j=await(await iste('https://securetoken.googleapis.com/v1/token?key='+encodeURIComponent(b.api),null,{method:'POST',body:new URLSearchParams({grant_type:'refresh_token',refresh_token:b.yenile})})).json();}catch(e){if(e.kod==400||e.kod==403)e.giris=1;throw e;}
  Object.assign(b,{jeton:j.id_token,yenile:j.refresh_token,biter:Date.now()+(+j.expires_in)*1000-6e4});koy('ajanda.baglanti',b);return b.jeton;
}
async function fbBagla(kod,posta,parola){
  const al=a=>new RegExp(`["']?${a}["']?\\s*:\\s*["']([^"']+)["']`).exec(kod)?.[1], api=al('apiKey'), adres=al('databaseURL')?.replace(/\/+$/,'');
  if(!api) return bildir('Firebase ayar kodunda apiKey bulunamadı. Kodu olduğu gibi yapıştır.',7000);
  if(!/^https:\/\/[\w-]+(\.[\w-]+)?\.(firebaseio\.com|firebasedatabase\.app)$/.test(adres||'')) return bildir('Kodda databaseURL yok. Önce Realtime Database oluştur, sonra ayar kodunu yeniden kopyala.',8000);
  if(!posta.trim()||!parola) return bildir('E-posta ve parolayı gir.');
  try{const j=await(await iste('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key='+encodeURIComponent(api),null,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:posta.trim(),password:parola,returnSecureToken:true})})).json();
    const b={tur:'firebase',api,adres,uid:j.localId,kim:j.email,jeton:j.idToken,yenile:j.refreshToken,biter:Date.now()+(+j.expiresIn)*1000-6e4};
    await KAYNAK.firebase.al(b);koy('ajanda.baglanti',b);localStorage.removeItem('ajanda.taban');ciz();await esitle(true);
  }catch(e){bildir(e.kod==400?'E-posta ya da parola yanlış, ya da Firebase’de E-posta/Parola girişi açık değil.':hataMetni(e,'firebase'),8000);}
}
const rasgele=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>x.toString(16).padStart(2,'0')).join('');
function cihaz(){let c=oku('ajanda.cihaz',null);if(!c)koy('ajanda.cihaz',c=rasgele());return c;}
const hataMetni=(e,g)=>g=='firebase'&&!e.bozuk?(e.giris?'Firebase girişi geçersiz olmuş. Bağlantıyı kesip yeniden bağlan.':[401,403,409].includes(e.kod)?'Firebase izin vermedi. Realtime Database kurallarını kontrol et.':e.kod==404?'Firebase veritabanı bulunamadı.':'Firebase’e ulaşılamadı. Notların bu cihazda duruyor.'):e.acik?'Bu depo herkese açık. Notların görünmesin diye özel bir depo kullan.':e.bozuk?'Saklanan not dosyası okunamadı, üstüne yazmadım.':g=='google'?(e.kod==403?'Google Drive izin vermedi. Bağlantıyı kesip yeniden bağlan ve izin kutusunu işaretle.':'Google Drive’a ulaşılamadı. Notların bu cihazda duruyor.'):e.kod==401?'Erişim anahtarı geçersiz ya da süresi dolmuş.':e.kod==403?'Anahtarın bu depoya yazma izni yok ya da GitHub kısa süreliğine sınırladı.':e.kod==404?'Depo bulunamadı ya da anahtar bu depoyu görmüyor.':'GitHub’a ulaşılamadı. Notların bu cihazda duruyor.';
async function bagla(depo,anh){
  depo=depo.trim().replace(/^https:\/\/github\.com\//,'').replace(/(\.git)?\/?$/,'');anh=anh.trim();
  if(!/^[\w-]+\/[\w.-]+$/.test(depo)||!anh) return bildir('Depoyu kullaniciadi/depo biçiminde yaz ve anahtarı gir.');
  try{const b={tur:'github',depo,anahtar:anh};if((await(await gh(b,'')).json()).private!==true)throw {acik:1};koy('ajanda.baglanti',b);localStorage.removeItem('ajanda.taban');localStorage.removeItem('ajanda.depo');ciz();await esitle(true);}catch(e){bildir(hataMetni(e),7000);}
}
/* Google girişi: sayfa Google'a gider, geçici izinle geri döner (yaklaşık 1 saat geçerli) */
const adresim=()=>location.origin+location.pathname.replace(/index\.html$/,'');
function googleGiris(){
  kaydet();const d=rasgele();koy('ajanda.giris',{d,h:location.hash});const b=baglanti();
  location.assign('https://accounts.google.com/o/oauth2/v2/auth?'+new URLSearchParams({client_id:GOOGLE_ISTEMCI,redirect_uri:adresim(),response_type:'token',scope:'https://www.googleapis.com/auth/drive.appdata',state:d,...(b?.tur=='google'&&b.kim&&{login_hint:b.kim})}));
}
async function googleDonus(){ // adreste izin varsa hemen temizler
  const q=new URLSearchParams(location.hash.slice(1));if(!q.has('state'))return;const g=oku('ajanda.giris',null);localStorage.removeItem('ajanda.giris');
  history.replaceState(null,'',g?.h||location.pathname);adresten();
  if(!g||q.get('state')!==g.d||!q.get('access_token'))return bildir('Google bağlantısı tamamlanmadı.');
  if(!(q.get('scope')||'').includes('drive.appdata'))return bildir('Drive izni verilmedi. Yeniden bağlanıp izin kutusunu işaretle.',7000);
  const e=baglanti(),b={tur:'google',anahtar:q.get('access_token'),biter:Date.now()+(+q.get('expires_in')||3600)*1000-6e4};
  try{b.kim=(await(await iste(DR+'drive/v3/about?fields=user(emailAddress)',b.anahtar)).json()).user.emailAddress;}catch{}
  if(e?.tur!='google'||e.kim!==b.kim)localStorage.removeItem('ajanda.taban');
  koy('ajanda.baglanti',b);await esitle(true);
}
const suresiDoldu=b=>b?.tur=='google'&&Date.now()>b.biter;
function serit(){const b=baglanti();$('#yenile').hidden=!suresiDoldu(b)||!navigator.onLine;}
const b64=s=>{const u=new TextEncoder().encode(s);let r='';for(let i=0;i<u.length;i+=32768)r+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(r);};
let suruyor=null;
function esitle(goster){return suruyor??=esitleIc(goster).finally(()=>{suruyor=null;serit();});}
async function esitleIc(goster){
  const b=baglanti(); if(b&&!KAYNAK[b.tur]){localStorage.removeItem('ajanda.baglanti');return;} if(!b||!navigator.onLine){if(goster)bildir('İnternet yok. Bağlanınca eşitlenecek.');return;} kaydet();
  if(suresiDoldu(b)){if(goster)googleGiris();return;}
  try{for(let dene=0;;dene++){
    const {uzak,kendi,im}=await KAYNAK[b.tur].al(b), taban=oku('ajanda.taban',{}), degisen=[];
    for(const k in uzak){const y=N[k],u=uzak[k],tb=taban[k]||0;
      if(!y){koyN(k,u);degisen.push(k);}
      else if(y.t===u.t){if(u.u>y.u)koyN(k,u);else continue;}
      else if(u.u<=tb) continue;                       // uzaktaki eski
      else if(y.u<=tb||!y.t.trim()){koyN(k,y.u<=tb?u:{t:u.t,u:Math.max(u.u,y.u+1)});degisen.push(k);} // yalnız uzaktaki değişmiş
      else if(!u.t.trim()) koyN(k,{t:y.t,u:Math.max(y.u,u.u+1)});
      else {koyN(k,{t:birlestirK(k,y,u),u:Math.max(Date.now(),y.u+1,u.u+1)});degisen.push(k);}}
    const kopya=JSON.stringify({ajanda:1,notlar:N},null,1), damga=Object.fromEntries(Object.entries(N).map(([k,v])=>[k,v.u]));
    const gonder=Object.keys(N).some(k=>kendi[k]?.u!==N[k].u||kendi[k].t!=null&&kendi[k].t!==N[k].t);
    kaydet(); ekraniTazele(degisen);
    if(gonder) try{await KAYNAK[b.tur].koy(b,im,kopya,kendi);}catch(e){if((e.kod==409||e.kod==422)&&dene<4)continue;throw e;}
    KAYNAK[b.tur].bitti?.(im);koy('ajanda.taban',damga);koy('ajanda.son',Date.now());break;}
    if(goster)bildir('Notların eşitlendi.');if(G=='ayar'&&goster)ciz();
  }catch(e){
    if(b.tur=='google'&&e.kod==401){koy('ajanda.baglanti',{...b,biter:0});if(goster)bildir('Google bağlantısının süresi doldu. Yenile’ye bas.');return;}
    if(goster||e.kod||e.acik||e.bozuk)bildir(hataMetni(e,b.tur),7000);}
}
function ekraniTazele(d){
  if(!d.length||ciziyor)return;const a=document.activeElement;
  if(cizer&&d.includes('C'+cizer.k))cizer.yenile();
  if(a?.matches?.('textarea[data-k]')){if(d.includes(a.dataset.k)){const p=a.selectionStart;a.value=metin(a.dataset.k);a.setSelectionRange(p,p);a.boya();boy(a);}}
  else if(!['ayar','ara'].includes(G)&&!a?.matches?.('.baslik'))yenidenCiz();
}

/* ---- sayfa kimin GitHub'ında: ad.github.io/depo ---- */
const sahip=/^([\w-]+)\.github\.io$/.exec(location.hostname)?.[1]||'', uygDepo=sahip&&(location.pathname.split('/')[1]||sahip+'.github.io');

/* ---- kurma, paylaşma, olaylar ---- */
let kurIstek=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();kurIstek=e;if(G=='ayar')ciz();});
addEventListener('appinstalled',()=>{kurIstek=null;bildir('Ajanda kuruldu.');if(G=='ayar')ciz();});
async function kur(){const k=kurIstek;kurIstek=null;await k.prompt();ciz();}
async function paylas(){const url=location.href.split('#')[0];try{if(navigator.share)return await navigator.share({title:'Ajanda',text:'Kareli not ajandası, telefona ve bilgisayara kurulabiliyor.',url});await navigator.clipboard.writeText(url);bildir('Adres kopyalandı.');}catch(e){if(e.name!='AbortError')bildir('Adres: '+url,9000);}}
$('#sekme').addEventListener('click',e=>{const g=e.target.closest('button')?.dataset.g;if(g)git(g);});
addEventListener('popstate',adresten);
addEventListener('pagehide',kaydet);
document.addEventListener('visibilitychange',()=>{if(document.hidden){kaydet();if(baglanti())esitle();}else if(baglanti())esitle();});
addEventListener('online',()=>esitle());addEventListener('offline',serit);
$('#yenile button').addEventListener('click',googleGiris);
addEventListener('storage',e=>{if(e.key=='ajanda.notlar'&&e.newValue){const y=oku('ajanda.notlar',{}),d=Object.keys(y).filter(k=>!N[k]||y[k].u>N[k].u);for(const k of d)N[k]=y[k];ekraniTazele(d);}});
const adim=n=>({gun:()=>kat(S,n),hafta:()=>kat(S,7*n),ay:()=>T(S.getUTCFullYear(),S.getUTCMonth()+n,1),yil:()=>T(S.getUTCFullYear()+n,0,1),sayfa:()=>{const L=sayfalar();return L[L.indexOf(P)+n];}})[G]?.();
addEventListener('keydown',e=>{if(e.target.matches('textarea,input')||e.metaKey||e.ctrlKey||e.altKey)return;const n=e.key=='ArrowLeft'?-1:e.key=='ArrowRight'?1:0,t=n&&adim(n);if(t){e.preventDefault();git(G,t);}});
let dk=null;$('#sayfa').addEventListener('touchstart',e=>{dk=e.touches.length==1&&!(kalem&&e.target.closest('.cizim'))?[e.touches[0].clientX,e.touches[0].clientY]:null;},{passive:true});
$('#sayfa').addEventListener('touchend',e=>{if(!dk)return;const x=e.changedTouches[0].clientX-dk[0],y=e.changedTouches[0].clientY-dk[1];dk=null;if(Math.abs(x)>70&&Math.abs(x)>2.5*Math.abs(y)&&!String(getSelection())){const t=adim(x<0?1:-1);if(t)git(G,t);}},{passive:true});
let en=innerWidth;addEventListener('resize',()=>{if(innerWidth!=en){en=innerWidth;document.querySelectorAll('textarea[data-k]').forEach(boy);cizer?.olc();}});
navigator.storage?.persist?.();
if('serviceWorker' in navigator&&location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js');
cizimleriOku().catch(()=>bildir('Bu tarayıcıda çizimler saklanamıyor. Yazılar kaydolur.',6000)).then(()=>{if(new URLSearchParams(location.hash.slice(1)).has('state'))googleDonus();else{adresten();esitle();}});
document.fonts?.ready.then(()=>document.querySelectorAll('textarea[data-k]').forEach(boy));
