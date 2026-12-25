/* Поиск, который понимает «адалия», «маст хев», «блэк берн»: сравниваем звучание, а не буквы. Общий для магазина и кассы. */
const Find=(()=>{
  const TR={а:"a",б:"b",в:"v",г:"g",д:"d",е:"e",ж:"zh",з:"z",и:"i",й:"i",к:"k",л:"l",м:"m",н:"n",о:"o",п:"p",р:"r",с:"s",т:"t",у:"u",ф:"f",х:"h",ц:"ts",ч:"ch",ш:"sh",щ:"sh",ъ:"",ы:"i",ь:"",э:"e",ю:"yu",я:"ya",ә:"a",і:"i",ң:"n",ғ:"g",ү:"u",ұ:"u",қ:"k",ө:"o",һ:"h"};
  const lat=s=>String(s||"").toLowerCase().replace(/ё/g,"е").replace(/дж/g,"j").replace(/[а-яәіңғүұқөһ]/g,c=>TR[c]??c);
  const words=s=>lat(s).replace(/[^a-z0-9]+/g," ").trim().split(" ").filter(Boolean);
  /* костяк слова: согласные по звучанию */
  const bone=w=>w.replace(/ph/g,"f").replace(/ck/g,"k").replace(/c(?=[eiy])/g,"s").replace(/c(?!h)/g,"k").replace(/w/g,"v").replace(/x/g,"ks").replace(/z/g,"s").replace(/([aeiouy])h$/,"$1").replace(/[aeiouy]/g,"").replace(/(.)\1+/g,"$1");
  const head=w=>{ const c=bone(w.slice(0,2)+"a")[0]; return /^[aeiouy]/.test(w)?"*":c; };
  const norm=w=>w.replace(/ph/g,"f").replace(/ck/g,"k").replace(/c(?=[eiy])/g,"s").replace(/c(?!h)/g,"k").replace(/w/g,"v").replace(/y/g,"i").replace(/(.)\1+/g,"$1");
  const near=(q,w)=>{ if(w.startsWith(q)||(q.length>=3&&!/\d/.test(q)&&norm(w).startsWith(norm(q)))) return true; if(/\d/.test(q)||/\d/.test(w)) return false; if(head(q)!==head(w)) return false;
    const a=bone(q), b=bone(w); if(!a||!b) return false; if(a.length===1) return q.length<=3&&w.length<=3&&a===b; return q.length>=3&&(a===b||(q.length>=4&&a.length>=3&&b.startsWith(a))); };
  const memo=new Map(), get=t=>{ let r=memo.get(t); if(!r){ const w=words(t); r={s:" "+w.join(" "),w,j:w.join("")}; memo.set(t,r); } return r; };
  /* 2 — слова совпали, 1 — похоже по звучанию, 0 — нет */
  const match=(q,text)=>{ const a=words(q); if(!a.length) return 2; const t=get(text); if(a.every(x=>t.s.includes(" "+x))) return 2; if(a.some(x=>x.length>=3&&/^(.)\1+$/.test(x))) return 0; const j=a.join(""); if(j.length>=5&&t.j.includes(j)) return 2;
    if(a.every(x=>t.w.some(y=>near(x,y)))) return 1; if(j.length>=5&&!/\d/.test(j)){ const b=bone(j); if(b.length>=3&&t.w.some((_,i)=>[1,2,3].some(n=>i+n<=t.w.length&&head(j)===head(t.w[i])&&bone(t.w.slice(i,i+n).join(""))===b))) return 1; } return 0; };
  /* список: сначала точные, а похожие — только когда точных нет */
  const pick=(q,list,text)=>{ const r=list.map(x=>[x,match(q,text(x))]).filter(x=>x[1]); const e=r.filter(x=>x[1]===2); return (e.length?e:r).map(x=>x[0]); };
  return {match,pick,words};
})();
if(typeof module!=="undefined") module.exports=Find;
