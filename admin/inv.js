/* Накладная по фото: читаем текст прямо в телефоне, сами ищем товар, вкус и количество. Человек проверяет перед внесением. */
const InvRead=(()=>{
  const TR={а:"a",б:"b",в:"v",г:"g",д:"d",е:"e",ж:"zh",з:"z",и:"i",й:"i",к:"k",л:"l",м:"m",н:"n",о:"o",п:"p",р:"r",с:"s",т:"t",у:"u",ф:"f",х:"h",ц:"c",ч:"ch",ш:"sh",щ:"sh",ъ:"",ы:"i",ь:"",э:"e",ю:"yu",я:"ya",ә:"a",і:"i",ң:"n",ғ:"g",ү:"u",ұ:"u",қ:"k",ө:"o",һ:"h"};
  const lat=s=>String(s||"").toLowerCase().replace(/ё/g,"е").replace(/[а-яәіңғүұқөһ]/g,c=>TR[c]??c);
  const words=s=>lat(s).replace(/[^a-z0-9]+/g," ").trim().split(" ").filter(Boolean);
  const grams=w=>{ const r=[]; for(let i=0;i<w.length-1;i++) r.push(w.slice(i,i+2)); return r; };
  const sim=(a,b)=>{ if(a===b) return 1; if(a.length<3||b.length<3||/^\d+$/.test(a)||/^\d+$/.test(b)) return 0; const x=grams(a), y=grams(b), n=x.length+y.length; let k=0; for(const g of x){ const i=y.indexOf(g); if(i>=0){ k++; y.splice(i,1); } } return 2*k/n; };
  /* «Блэк Берн» и «Black Burn» сходятся по согласным */
  const bone=w=>w.replace(/ph/g,"f").replace(/ck/g,"k").replace(/c(?!h)/g,"k").replace(/w/g,"v").replace(/x/g,"ks").replace(/[aeiouy]/g,"").replace(/(.)\1+/g,"$1");
  /* доля слов названия, которые нашлись в строке */
  const has=(name,line)=>{ const n=words(name).filter(w=>w.length>1); if(!n.length) return 0; let s=0,l=0; for(const w of n){ let b=0; for(const x of line) { b=Math.max(b,sim(w,x)); if(b<.86&&w.length>3&&x.length>3&&w[0].replace("c","k")===x[0].replace("c","k")&&bone(w).length>1&&bone(w)===bone(x)) b=.86; } if(b<.5) b=0; s+=b*w.length; l+=w.length; } return s/l; };
  /* варианты названия вкуса: целиком, до скобок, в скобках */
  const fvar=f=>{ const t=String(f||""), m=/^(.*?)\s*\((.+)\)\s*$/.exec(t); return (m?[t,m[1],m[2]]:[t]).filter(x=>x.trim()); };
  /* все слова вкуса a есть во вкусе b */
  const inside=(a,b)=>{ const B=new Set(words(b)); return words(a).filter(w=>w.length>1).every(w=>B.has(w)); };
  const WRE=/(\d+(?:[.,]\d+)?)\s*(кг|kg|гр|г|g|gr)(?![a-zа-я])/gi;
  const wt=s=>{ const m=[...String(s||"").matchAll(WRE)]; if(!m.length) return null; const x=m[m.length-1]; return Math.round(+x[1].replace(",",".")*(/^к|^k/i.test(x[2])?1000:1)); };
  /* количество × цена = сумма: перебираем, где в «1 550 15 500» кончается одно число и начинается другое */
  function money(s){
    const g=[...s.replace(WRE," ; ").matchAll(/\d+(?:[.,]\d{1,2}(?!\d))?/g)].map(m=>m[0].replace(",",".")).slice(-9);
    const from=i=>{ const r=[]; let v=g[i]; if(v==null) return r; r.push([+v,i+1]); let j=i+1; if(/^\d{1,3}$/.test(v)) while(g[j]&&/^\d{3}(\.\d+)?$/.test(g[j])){ v+=g[j]; j++; r.push([+v,j]); if(v.includes(".")) break; } return r; };
    let best=null;
    for(let i=0;i<g.length;i++) for(const [q,a] of from(i)) if(Number.isInteger(q)&&q>0&&q<10000) for(const [p,b] of from(a)) if(p>=10) for(const [t,c] of from(b)) if(Math.abs(q*p-t)<=1){ const sc=c*10+(q>1?5:0)+String(t).length; if(!best||sc>best.sc) best={q,p,t,sc}; }
    return best;
  }
  const lastNum=s=>{ const m=/(\d{1,3}(?:[ \u00a0.,]\d{3})+|\d+)(?:[.,]\d{1,2})?\D*$/.exec(s); return m?+m[1].replace(/\D/g,""):0; };
  /* cat: [{pid,idx,name,label,flavors:[…]}] */
  function parse(text,cat){
    const out={items:[],unmatched:[],total:0,supplier:""};
    for(const raw of String(text||"").split("\n")){
      const s=raw.replace(/[|_\[\]{}«»"]+/g," ").replace(/\s+/g," ").trim(); if(s.length<4) continue;
      if(!out.supplier){ const m=/(?:поставщик|отправитель|продавец)\s*:?\s*(.{3,60})/i.exec(s); if(m) out.supplier=m[1].trim(); }
      if(/итого|всего|к оплате|барлығы/i.test(s)){ const n=lastNum(s); if(n>out.total) out.total=n; continue; }
      if(!/[a-zа-я]{3}/i.test(s)) continue;
      const line=words(s), w=wt(s), m=money(s); let b=null;
      for(const c of cat){ const e=has(c.name,line); let k=e; if(k<.7) continue; const cw=wt(c.label); const ok=!cw||cw===w; if(w&&cw) k+=w===cw?.3:-.5; else if(cw&&!w) k-=.05; k+=Math.min(.15,words(c.name).join("").length/150); if(!b||k>b.k) b={k,c,e:ok?e:0}; }
      if(!b||b.k<.72){ if(m&&!/инн|бин|иин|тел|счет|счёт|накладн/i.test(s)) out.unmatched.push({raw:s,qty:m.q,sum:m.t}); continue; }
      /* вкус: сверяем и всё название, и часть до скобок, и перевод в скобках — «Red Orange (Красный апельсин)» найдётся по «Red Orange» */
      let fl="", fk=.74, fr=0; const fc=[]; for(const f of b.c.flavors||[]){ let r=0,k=0; for(const v of fvar(f)){ const h=has(v,line); r=Math.max(r,h); k=Math.max(k,h+Math.min(.1,v.length/300)); } fc.push({f,r}); if(k>fk){ fk=k; fl=f; fr=r; } }
      /* уверены, только если другой вкус не подходит так же хорошо (кроме вкуса, который весь входит в найденный: «Kiwi» внутри «Strawberry Kiwi») */
      const fsure=!!fl&&fr>=.95&&!fc.some(x=>x.f!==fl&&x.r>=.9&&!inside(x.f,fl));
      let q=m?m.q:0; if(!m){ const u=/(\d{1,4})\s*(?:шт|уп|пач|бл)/i.exec(s.replace(WRE," ")); if(u) q=+u[1]; }
      out.items.push({pid:b.c.pid,idx:b.c.idx,fl,qty:q,sum:m?m.t:0,cost:m?Math.round(m.p):0,raw:s,sure:!!m&&b.e>=.95&&!(b.c.flavors&&b.c.flavors.length&&!fsure)});
    }
    return out;
  }
  let lib=null;
  const load=()=>lib||=new Promise((ok,no)=>{ const s=document.createElement("script"); s.src="https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js"; s.onload=ok; s.onerror=()=>{ lib=null; no(new Error("Не загрузился модуль чтения. Проверьте интернет.")); }; document.head.appendChild(s); });
  async function canvas(blob){
    const u=URL.createObjectURL(blob); try{ const im=new Image(); await new Promise((ok,no)=>{ im.onload=ok; im.onerror=()=>no(new Error("Не удалось открыть фото")); im.src=u; });
      const k=Math.min(2.5,2400/Math.max(im.width,im.height)), c=document.createElement("canvas"); c.width=Math.round(im.width*k); c.height=Math.round(im.height*k); const x=c.getContext("2d"); x.drawImage(im,0,0,c.width,c.height);
      const d=x.getImageData(0,0,c.width,c.height), a=d.data; for(let i=0;i<a.length;i+=4){ const g=a[i]*.3+a[i+1]*.59+a[i+2]*.11; a[i]=a[i+1]=a[i+2]=g; } x.putImageData(d,0,0); return c;
    }finally{ URL.revokeObjectURL(u); } }
  async function read(blob,cat,say){
    say("Загружаю модуль чтения…"); await load(); const c=await canvas(blob);
    const w=await Tesseract.createWorker(["rus","eng"],1,{logger:m=>{ if(m.status==="recognizing text") say("Читаю накладную: "+Math.round(m.progress*100)+"%"); else say(/traineddata/.test(m.status)&&m.progress<1?"Первый раз скачиваю словари, около 6 МБ. При медленном интернете это несколько минут, не закрывайте страницу. Потом будет быстро.":"Готовлю чтение…"); }});
    try{ await w.setParameters({tessedit_pageseg_mode:"6",preserve_interword_spaces:"1"}); const r=await w.recognize(c); return parse(r.data.text,cat); }finally{ w.terminate(); }
  }
  return {parse,read,money};
})();
if(typeof module!=="undefined") module.exports=InvRead;
