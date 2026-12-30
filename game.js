
(function(){
"use strict";
const $=id=>document.getElementById(id),board=$('board'),modal=$('modal'),suit=c=>Math.floor(c/13),rank=c=>c%13,top=a=>a[a.length-1],icon=s=>'<svg><use href="#s'+s+'"/></svg>',key='vegtelenKlondike1'
let p,initial,historyList,seconds,selected,drag,hintIndex=0,timeout
let lost=false,checkTimer
let archive=[],updated=Date.now()
function shuffleDeal(sorted=0,random=Math.random){
 const deck=Array.from({length:52},(_,i)=>i)
 for(let i=51;i;i--){let j=Math.floor(random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 const state=Array.from({length:13},()=>[])
 for(let i=6;i<13;i++){
  const column=deck.splice(- (i-5))
  if(i>=13-sorted)column.sort((a,b)=>rank(b)-rank(a))
  state[i]=column.map((c,j)=>j===column.length-1?c:~c)
 }
 state[0]=deck
 return state
}
const LEVELS=Number.MAX_SAFE_INTEGER,levelKey='vegtelenKlondikeLevels'
let level=0,progress=0,ticket=null
try{const n=Number(localStorage.getItem(levelKey));if(Number.isSafeInteger(n)&&n>=0&&n<LEVELS)progress=n}catch{}
const unlocked=()=>progress+1
function validTicket(t,n){
 return t?.n===n&&Number.isInteger(t.seed)&&t.seed>=0&&t.seed<4294967296&&Number.isInteger(t.sorted)&&t.sorted>=0&&t.sorted<=4&&Number.isInteger(t.par)&&t.par>=52&&t.par<=260&&Number.isInteger(t.effort)&&t.effort>=0&&t.effort<=105
}
const levelData=n=>ticket?.n===n?ticket:{par:150,effort:0}
function levelDeal(n){
 if(!validTicket(ticket,n))throw Error('Hiányzó leosztás')
 return shuffleDeal(ticket.sorted,seeded(ticket.seed))
}
const types10=['Könnyű','Normál','Nehéz','Különösen nehéz']
const event10=n=>[100,50,25,20,15,10].find(d=>n>0&&n%d===0)||0
const titles10={100:'♛ Nagymester',50:'Arany · 2× pont',25:'Dupla XP',20:'♛ Boss',15:'Segítők nélkül',10:'Lépéskeret'}
function difficulty10(n,t=ticket){
 if(!n)return 1
 if(event10(n)===100)return 3
 const w=t?.n===n?t.rate:null
 if(Number.isFinite(w))return w<=.2?3:w<=.3?2:w>=.6?0:1
 return n%10===7?2:n%10===1?0:1
}
function adapt10(s){
 if(s.first.length<20)return 0
 const v=s.first.reduce((a,b)=>a+b,0)*5
 return v<20?2:v<35?1:v<=55?0:v<70?-1:-2
}
function target10(n,s){
 const base=event10(n)===100?.24:n%10===1?.60:event10(n)===20?.47:hardStage(n)?.265:.42
 return Math.max(.12,Math.min(.78,base+adapt10(s)*.09))
}
function data10(o={}){
 const safe=v=>Number.isSafeInteger(v)&&v>0?v:0
 const bits=(a,n)=>Array.isArray(a)?a.filter(x=>x===1||x===0).slice(-n):[]
 const r={first:bits(o?.first,20),last:bits(o?.last,50),use:{},by:types10.map((_,i)=>[safe(o?.by?.[i]?.[0]),safe(o?.by?.[i]?.[1])])}
 for(const k of ['done','success','losses','guided','rescued','clean','best'])r[k]=safe(o?.[k])
 for(const k of ['undo','hint','free','ice'])r.use[k]=safe(o?.use?.[k])
 return r
}
function closeDeal10(win){
 const s=stats.s10,first=Number(win&&fx.first&&!stats.failures[level]&&!stats.defeats6[level])
 s.first=[...s.first,first].slice(-20)
 s.done++;s.success+=first;s.losses+=penalty6(level).losses
}
function result10(win){
 const s=stats.s10,idx=fx.easy?0:difficulty10(level)
 fx.prev10={last:s.last,clean:s.clean,idx}
 s.last=[...s.last,Number(win)].slice(-50)
 s.by[idx][1]++;s.by[idx][0]+=Number(win)
 s.clean=win&&!fx.used&&!fx.undone?s.clean+1:0
 s.best=Math.max(s.best,s.clean)
 if(win&&fx.guided10)s.rescued++
 fx.guided10=false
}
function use10(k){if(level)stats.s10.use[k]++}
function chart10(pct,avg,list){
 const s=stats.s10,m=s.last.length,played=s.last.reduce((a,b)=>a+b,0)
 const k=Object.keys(s.use).sort((a,b)=>s.use[b]-s.use[a])[0]
 const cols=s.last.map((v,i)=>'<rect x="'+(i*6+1)+'" y="'+(v?3:25)+'" width="4" height="'+(v?30:8)+'" rx="2" fill="'+(v?'#17664f':'#bd5743')+'"/>').join('')
 const chart=m?'<svg viewBox="0 0 300 36" role="img" aria-label="'+played+' győzelem és '+(m-played)+' vereség">'+cols+'</svg><div class="key10"><span>Győzelem · '+played+'</span><span>Vereség · '+(m-played)+'</span></div>':'<small>Az első játszma után megjelenik a grafikon.</small>'
 const labels=['Jelentős nehezítés','Enyhe nehezítés','Változatlan','Enyhe könnyítés','Jelentős könnyítés']
 return '<h3>Legutóbbi játszmák · '+m+'/50</h3>'+chart+list([
 ['Elsőre nyert leosztások',pct(s.success,s.done)],
 ['Elsőre nyert · utolsó 20',pct(s.first.reduce((a,b)=>a+b,0),s.first.length)],
 ['Nehézség a következő osztásnál',s.first.length<20?s.first.length+'/20 leosztás':labels[adapt10(s)+2]],
 ['Vereség leosztásonként',avg(s.losses,s.done)],
 ['Leggyakoribb segítő',s.use[k]?items[k][0]+' · '+s.use[k]+'×':'—'],
 ['Győzelem irányított folytatásból',pct(s.rescued,s.guided)],
 ['Legjobb sorozat segítők nélkül',s.best]
 ])+'<h3>Győzelmi arány nehézség szerint</h3>'+list(s.by.map(([w,n],i)=>[types10[i],n?w+'/'+n+' · '+pct(w,n):'—']))+'<small>A v10 óta mért adatok. Az első próbálkozás és a vereségátlag a lezárt leosztásokat veszi figyelembe.</small>'
}
function nextRank10(h){
 const next=titles5.find(([n])=>n>h.rank)
 if(!next)return 'Legenda · Legmagasabb rang'
 let left=-h.points
 for(let n=h.rank;n<next[0];n++)left+=xpNeed(n)
 return next[1]+' rangig még '+left.toLocaleString('hu-HU')+' XP'
}
function newTicket(n,player=stats){
 const goal=target10(n,player.s10)
 let best=null,margin=Infinity,tested=0
 function consider(seed,sorted){
  if(seed===ticket?.seed)return
  const state=shuffleDeal(sorted,seeded(seed)),line=plan(state,5,Infinity,260)
  if(!verified89(state,line,5,260))return
  const par=line.length,effort=timed(n)?extraTime(state,line):0
  const candidate={n,seed,sorted,par,effort}
  const before=ticket
  ticket=candidate
  let diff
  try{candidate.rate=rate(state,n,20)/20;diff=Math.abs(candidate.rate-goal)}finally{ticket=before}
  if(diff<margin){margin=diff;best=candidate}
  tested++
 }
 for(let i=0;i<32&&margin>.035&&tested<6;i++)consider(Math.floor(Math.random()*4294967296),Math.floor(Math.random()*4))
 if(!best){
  const pool=[[126925, 0], [165468, 3], [216788, 2], [156198, 3], [234658, 0], [69320, 0], [91080, 0], [102117, 2], [105610, 0], [69804, 4], [111920, 0], [261948, 3], [74192, 2], [73950, 0], [154448, 3], [99055, 0], [14325, 0], [142920, 0], [221259, 1], [150773, 3], [110294, 4], [106393, 3], [124195, 0], [111975, 0], [31792, 0], [218790, 0], [174132, 2], [123467, 2], [71883, 3], [215519, 3], [30343, 0], [90983, 3]],start=Math.floor(Math.random()*pool.length)
  for(let i=0;i<pool.length&&!best;i++)consider(...pool[(start+i)%pool.length])
 }
 if(!best)throw Error('Nem található megoldható leosztás')
 return best
}

function seeded(seed){
 return ()=>{
  seed=seed+0x6D2B79F5|0
  let t=Math.imul(seed^seed>>>15,1|seed)
  t=t+Math.imul(t^t>>>7,61|t)^t
  return((t^t>>>14)>>>0)/4294967296
 }
}
function trial(init,n,rng,style){
 const s=init.map(c=>c.slice()),max=moveCap(n),loops=passCap(n),secs=timed(n)?limit(n):Infinity
 let cycle=0,stale=0,spent=0
 const risk=rng(),avoid=new Set()
 for(let step=0;step<Math.min(330,max);step++){
  if(s[2].length+s[3].length+s[4].length+s[5].length===52)return 1
  let best=-999,M=null,actions=0
  const offer=(a,j,b,priority)=>{
   actions++
   const weight=priority+rng()*[45,33,23,16][style]
   if(weight>best){best=weight;M=[a,j,b]}
  }
  for(let a=1;a<13;a++){
   if(a>=2&&a<6)continue
   const col=s[a],j=col.length-1
   if(j<0)continue
   const c=col[j],r=rank(c),suit0=suit(c)
   if(r===s[2+suit0].length){
    const safe=r<=1||Math.min(s[2+1-suit0%2].length,s[4+1-suit0%2].length)>=r
    offer(a,j,2+suit0,safe?105:risk*46+23+(col[j-1]<0?24:0))
   }
   for(let k=j;k>=0&&col[k]>=0;k--){
    const v=col[k],rv=rank(v),prev=col[k-1],flip=prev<0
    if(a!==1&&!flip&&k===0&&rv===12)break
    if(a!==1&&k&&!flip&&rank(prev)!==s[2+suit(prev)].length)continue
    for(let b=6;b<13;b++){
     if(b===a)continue
     const dest=top(s[b])
     if(dest==null?rv!==12:rank(dest)!==rv+1||suit(dest)%2===suit(v)%2)continue
     if(avoid.has(v*14+b))continue
     offer(a,k,b,a===1?38+rng()*12:flip?54+k*style*1.6:k?26:44)
    }
    if(a===1)break
   }
  }
  spent+=actions>1?3.5:actions?2.3:1.05
  if(spent>secs)return 0
  if(M){
   const [a,k,b]=M,src=s[a]
   if(a!==1&&b>=6&&k&&src[k-1]>=0)avoid.add(src[k]*14+a)
   else avoid.clear()
   s[b].push(...src.splice(k))
   if(top(src)<0)src.push(~src.pop())
   stale=0
  }else{
   if(++stale>s[0].length+s[1].length+2)return 0
   if(s[0].length)s[1].push(s[0].pop())
   else if(s[1].length&&cycle++<loops)s[0]=s[1].splice(0).reverse()
   else return 0
  }
 }
 return +won(s)
}
function rate(s,n,k=64){
 const rng=seeded(901734+n);let wins=0
 for(let i=0;i<k;i++)wins+=trial(s,n,rng,i%4)
 return wins
}

function extraTime(p,line){
 let forks=0,cycles=0,last=0,shifts=0
 for(const [i,m] of line.entries()){
  if(p.slice(6).every(col=>!col.length||col[0]>=0))break
  last=i+1
  if(!m[0]){if(!p[0].length)cycles++}
  else{
   if(m[2]>=6&&m[0]>=6&&!(p[m[0]][m[1]-1]<0))shifts++
   let choices=0
   for(let a=1;a<13&&choices<3;a++){
    if(a>=2&&a<6)continue
    for(let j=p[a].length-1;j>=0&&p[a][j]>=0;j--){
     if([...Array(11)].some((_,k)=>legal(a,j,k+2,p)&&!(k>=4&&a>=6&&!j&&!p[k+2].length)))choices++
     if(a===1)break
    }
   }
   if(choices>=2)forks++
  }
  p=reviewStep(p,m)
 }
 const extra=Math.min(105,Math.round((forks*1.35+cycles*5+shifts*2+Math.max(0,last-85)*.45)/15)*15)
 return extra
}
const starText=n=>'★'.repeat(n)+'☆'.repeat(3-n)
// A level is scored out of 1000: up to 600 for moves and 400 for time.
// Par is the length of the computer's own solution, with 2.5 seconds per move.
const scoreKey='vegtelenKlondikeScores'
let scores={best:0,total:0,stars:0,triples:0}
try{const old=JSON.parse(localStorage.getItem(scoreKey));for(const k in scores)if(Number.isSafeInteger(old?.[k])&&old[k]>=0)scores[k]=old[k]}catch{}
const bagKey='vegtelenKlondikeBag',PRICE=750
const items={
 undo:['Visszavonás','Gyakori',27,'Egy lépéssel visszalépsz.','M20 18Q20 10 12 10H4m6-6-6 6 6 6'],
 hint:['Tipp','Gyakori',27,'Egy lehetséges lépést mutat.','M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9zM10 21h4'],
 ice:['Időfagyasztás','Ritka',12,'30 másodpercig áll az óra.','M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4M20 14l-4 1 1 4M4 14l4 1-1 4M20 10l-4-1 1-4'],
 free:['Ingyen lépések','Ritka',12,'A következő 10 lépés nem számít bele a pontszámba.','M7 5h14v16H7zM3 17V2h13M10 13h8m-4-4 4 4-4 4'],
}
const kinds=Object.keys(items)
const glyph=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+items[k][4]+'"/></svg>'
let bag={spins:0,credit:0,...Object.fromEntries(kinds.map(k=>[k,0]))}
const capped=k=>k==='ice'
function migrateItems(target,source){
 const count=k=>Number.isSafeInteger(source[k])&&source[k]>0&&source[k]<=1000000?source[k]:0
 target.undo+=count('buoy')+count('second')
 target.hint+=count('vision')+count('solve')
 const total=target.ice+count('stop')+count('plus')
 target.ice=Math.min(3,total)
 target.free+=count('extra')+Math.max(0,total-3)
}
const full=k=>capped(k)&&bag[k]>=3
try{
 const stored=JSON.parse(localStorage.getItem(bagKey))||{}
 for(const k in bag)bag[k]=Number.isSafeInteger(stored[k])?Math.max(0,stored[k]):0
 migrateItems(bag,stored)
 // Older versions only stored a count. Zero denotes a legacy standard spin.
 bag.queue=Array.isArray(stored.queue)?stored.queue.map(n=>Number.isInteger(n)&&n>0&&n<=LEVELS?n:0):Array(Math.min(bag.spins,10000)).fill(0)
}catch{bag.queue=[]}
Object.defineProperty(bag,'spins',{get:()=>bag.queue.length,enumerable:true})
const copyKey='vegtelenKlondikeProgressCopy',previousKey=copyKey+'BeforeImport'
const titles5=[
 [1,'Újonc','#ebd29c','#16574a'],
 [10,'Bronz','#ffbc85','#73341f','Borostyán'],
 [25,'Ezüst','#e2f1ff','#374c63','Holdfény'],
 [50,'Arany','#ffdf73','#67430d','Napkorong'],
 [100,'Platina','#d9fff6','#18585c','Sarki fény'],
 [200,'Gyémánt','#8de9ff','#123571','Kristály'],
 [350,'Mester','#e6b6ff','#432264','Ametiszt'],
 [500,'Nagymester','#ffd089','#72152c','Rubinkorona'],
 [1000,'Legenda','#ffe389','#151522','Csillagköd']
]
const rank5=n=>titles5.reduce((i,r,k)=>r[0]<=n?k:i,0)
const boost5=n=>n>=15?20:n>=10?15:n>=5?10:n>=3?5:0
function badge5(i){
 const [,name,ink,bg]=titles5[i]
 const rays=Array.from({length:i+1},(_,k)=>'<path transform="rotate('+((k-i/2)*14)+' 50 50)" d="M50 4l3 5-3 5-3-5Z"/>').join('')
 return '<svg class="badge5" role="img" aria-label="'+name+'" viewBox="0 0 100 100" fill="'+ink+'"><circle cx="50" cy="50" r="48" fill="'+bg+'" stroke="'+ink+'"/><circle cx="50" cy="50" r="33" fill="none" stroke="'+ink+'"/>'+rays+'<path d="M50 26C43 36 29 42 29 54C29 66 42 69 48 60Q48 68 42 73H58Q52 68 52 60C58 69 71 66 71 54C71 42 57 36 50 26Z"/><path d="M35 88Q50 96 65 88" stroke="'+ink+'" fill="none"/></svg>'
}
function back5(i){
 const [,,ink,bg]=titles5[i],k=5+i
 const paths=['','M0 -43L12 -16L0 0L-12 -16Z','M0 -40Q27 -19 0 0Q-27 -19 0 -40Z','M0 -45L6 -11L0 -16L-6 -11Z','M0 -41C-40 -20 20 -15 0 0','M0 -44L12 -28L0 -6L-12 -28ZM0 -44V-6','M0 -44Q-28 -27 0 -9Q28 -27 0 -44Z','M0 -43L10 -20H-10ZM0 -33V-5','M0 -46L10 -10L-7 -26L0 -46Z']
 const petals=Array.from({length:k},(_,j)=>'<path transform="rotate('+360*j/k+')" d="'+paths[i]+'"/>').join('')
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="120" height="168" viewBox="0 0 120 168"><defs><pattern id="a" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M0 9L9 0L18 9L9 18Z" stroke="'+ink+'" fill="none" stroke-width=".55"/><circle cx="9" cy="9" r="1" fill="'+ink+'"/></pattern></defs><rect width="120" height="168" fill="'+bg+'"/><rect width="120" height="168" fill="url(#a)" opacity=".42"/><g stroke="'+ink+'" fill="none"><rect x="4" y="4" width="112" height="160" rx="6" stroke-width="2"/><rect x="8" y="8" width="104" height="152" rx="4"/><path d="M10 10L60 32L110 10M10 158L60 136L110 158"/><g transform="translate(60 84)"><circle r="48" fill="'+bg+'"/>'+petals+'<circle r="9" fill="'+ink+'"/><path d="M0 -6L4 0L0 6L-4 0Z" fill="'+bg+'"/></g></g></svg>'
 return 'url(data:image/svg+xml;base64,'+btoa(svg)+')'
}
const motifs7=[
 ['Rézlevél','#123f36','#ffbc80','M0 29V-24M0 23Q-32 10 -24 -20Q-2 -18 0 10Q-2 -14 22 -29Q34 6 0 23ZM-20 -13L0 15L19 -20M0 -3L11 -15'],
 ['Homokóra','#522815','#ffda92','M-22 -31H22M-22 31H22M-17 -26H17C17 -7 -12 7 -17 26H17C14 9 -17 -7 -17 -26ZM-12 -17H12L0 -4ZM-13 22L0 12L13 22ZM0 1V9'],
 ['Félhold','#17234d','#d5e8ff','M13 -29A31 31 0 1 0 26 17A26 26 0 0 1 13 -29ZM14 -15L17 -6L26 -3L17 0L14 10L11 0L2 -3L11 -6Z'],
 ['Hópehely','#304952','#dffaff','M0 -32V32M-28 -16L28 16M28 -16L-28 16M-10 -25L0 -16L10 -25M-10 25L0 16L10 25M-26 4L-14 8L-16 21M26 -4L14 -8L16 -21M-26 -4L-14 -8L-16 -21M26 4L14 8L16 21M0 -10L9 -5V5L0 10L-9 5V-5Z'],
 ['Királypikk','#211d17','#ffd575','M0 -30C-5 -19 -27 -9 -27 5C-27 21 -10 24 -3 13Q-3 23 -10 28H10Q3 23 3 13C10 24 27 21 27 5C27 -9 5 -19 0 -30ZM0 -16L10 0L0 12L-10 0Z'],
 ['Mézkas','#642c15','#ffdb79','M0 -30L26 -15V15L0 30L-26 15V-15ZM0 -14L12 -7V7L0 14L-12 7V-7ZM0 -14V-30M0 14V30M12 -7L26 -15M12 7L26 15M-12 -7L-26 -15M-12 7L-26 15'],
 ['Hullám','#06394b','#a9ffed','M-30 7Q-8 -32 18 -15Q4 -17 2 0Q2 12 28 3M-28 15Q-10 -5 0 9T30 10M-22 22Q-12 13 0 19T22 20M-16 -17A7 7 0 1 0 -16 -18Z'],
 ['Lótusz','#11423b','#fff5c3','M0 21Q-24 -6 0 -30Q24 -6 0 21ZM0 21Q-30 21 -27 -15Q-3 -8 0 21Q3 -8 27 -15Q30 21 0 21ZM-30 5Q-4 5 0 21Q-23 27 -30 5ZM30 5Q4 5 0 21Q23 27 30 5ZM-16 28H16'],
 ['Zafír','#14205c','#9be9ff','M-30 -9L-17 -24H17L30 -9L0 26ZM-30 -9H30M-17 -24L-12 -9L0 -24L12 -9L17 -24M-12 -9L0 26L12 -9'],
 ['Jégcsúcs','#143844','#cffaff','M-31 16L-8 -23L15 16ZM3 -3L14 -17L31 16H15M-20 -3L-12 -8L-7 -2L-2 -9L3 -5M-23 23H23M-11 29H11M15 -29V-21M11 -25H19'],
 ['Írisz','#471943','#ffbeed','M0 30V-30M0 -30Q17 -19 0 5Q-17 -19 0 -30ZM0 10Q-23 3 -26 -18Q-1 -16 0 10Q23 3 26 -18Q1 -16 0 10ZM0 10Q-16 -2 -23 20Q-9 24 0 10Q16 -2 23 20Q9 24 0 10Z'],
 ['Misztikum','#281347','#e5c4ff','M-31 0Q0 -35 31 0Q0 35 -31 0ZM-11 0A11 11 0 1 0 11 0A11 11 0 1 0 -11 0M0 -7L4 0L0 7L-4 0ZM0 -31V-23M0 31V23M-19 -23L-14 -18M19 -23L14 -18M-19 23L-14 18M19 23L14 18'],
 ['Korona','#52152b','#ffdd8a','M-29 -17L-13 -4L0 -26L13 -4L29 -17L21 15H-21ZM-21 21H21M-18 27H18M0 -9L6 2L0 10L-6 2ZM-17 1L-14 6M17 1L14 6'],
 ['Bástya','#3d0e18','#ffd7a3','M-22 -27H-12V-18H-5V-27H5V-18H12V-27H22V-9L14 -3V13L22 22V27H-22V22L-14 13V-3L-22 -9ZM-21 -9H21M-14 -3H14M-14 13H14M-22 22H22M0 2V8'],
 ['Sarkcsillag','#0a1937','#ffefb0','M0 -34L6 -7L29 0L6 7L0 34L-6 7L-29 0L-6 -7ZM0 -34V34M-29 0H29M-7 -11L-22 -22L-11 -7M7 -11L22 -22L11 -7M-7 11L-22 22L-11 7M7 11L22 22L11 7'],
 ['Végtelen','#16151b','#ffd16b','M0 0C-40 -58 -40 58 0 0S40 58 0 0ZM0 -32L6 -23L0 -14L-6 -23ZM0 32L6 23L0 14L-6 23ZM-22 -22L-13 -26M22 -22L13 -26M-22 22L-13 26M22 22L13 26']
]
motifs7.push(
 ['Iránytű','#163651','#ffd699','M0 -34L6 -6L31 0L6 6L0 34L-6 6L-31 0L-6 -6ZM-19 -19L19 19M19 -19L-19 19M-22 0A22 22 0 1 0 22 0A22 22 0 1 0 -22 0'],
 ['Horgony','#093d45','#d8eefa','M0 -15V29M-22 -8H22M-26 5Q-25 23 0 29Q25 23 26 5M-31 14L-26 5L-17 11M17 11L26 5L31 14M-7 -22A7 7 0 1 0 7 -22A7 7 0 1 0 -7 -22'],
 ['Fenyves','#103420','#d0edac','M0 -32L-17 -9H-10L-23 8H-14L-29 22H29L14 8H23L10 -9H17ZM0 22V31M-7 31H7M-9 -3L0 -12L9 -3M-12 12L0 3L12 12'],
 ['Főnix','#581e15','#ffb04f','M0 32Q-6 12 -23 0L-30 -22L-7 -6L0 6L7 -6L30 -22L23 0Q6 12 0 32ZM0 6V-20L9 -26H-3L-9 -16M-24 -10L0 15L24 -10'],
 ['Korall','#622539','#ffc9ab','M0 29V-27M0 14L-21 -3V-19M-21 -3L-30 -10M0 5L21 -6V-22M21 -6L30 -15M0 21L18 10H26M0 -8L-11 -18V-24M-18 29H18'],
 ['Szélrózsa','#332054','#e0c3ff','M0 -30Q28 -15 0 0Q-28 15 0 30Q28 15 0 0Q-28 -15 0 -30ZM-30 0Q-15 -28 0 0Q15 28 30 0Q15 -28 0 0Q-15 28 -30 0Z'],
 ['Lépcső','#1e282f','#f4bd6c','M-30 20H-20V10H-10V0H0V-10H10V-20H20V-30M-20 30H-10V20H0V10H10V0H20V-10H30M-22 -20L-12 -30L-2 -20L-12 -10Z'],
 ['Láng','#49170d','#ffcb69','M0 -34Q6 -15 -14 -2L-19 -14Q-39 21 0 30Q35 21 19 -13L13 -1Q13 -21 0 -34ZM0 26Q-13 13 1 -3Q15 16 0 26Z'],
 ['Harang','#20203c','#ffddb1','M-27 17Q-17 9 -17 -5A17 17 0 0 1 17 -5Q17 9 27 17ZM-8 17Q0 36 8 17M0 -22V-30M-24 -17L-31 -23M24 -17L31 -23M-19 10H19'],
 ['Kapu','#38243c','#edabd0','M-26 27V-3Q-26 -21 0 -31Q26 -21 26 -3V27ZM-17 27V-2Q-17 -16 0 -21Q17 -16 17 -2V27M0 -21V27M-8 6V12M8 6V12'],
 ['Kettős kör','#073d39','#7cffe1','M-29 0A19 19 0 1 0 9 0A19 19 0 1 0 -29 0M-9 0A19 19 0 1 0 29 0A19 19 0 1 0 -9 0M0 -29V29M-29 0H29'],
 ['Világfa','#191322','#ffe7a7','M0 -31V29M-21 27Q0 16 21 27M0 14Q-23 8 -28 -9L-12 -3L-17 -22L0 -10L17 -22L12 -3L28 -9Q23 8 0 14ZM-20 -2L0 7L20 -2M-6 -27L0 -34L6 -27']
)

function art7(i){
 if(i<=8)return back5(i)
 const [,bg,ink,path]=motifs7[i-9],round=i%2
 const frame=round?'<circle r="39"/><circle r="43" stroke-dasharray="2 3"/>':'<path d="M-38 -18L-18 -38H18L38 -18V18L18 38H-18L-38 18ZM-42 -20L-20 -42H20L42 -20V20L20 42H-20L-42 20Z"/>'
 const ends='<path d="M-48 -72L0 -48L48 -72M-48 -64L-18 -49M48 -64L18 -49M-20 -72L0 -62L20 -72M0 -78L5 -73L0 -68L-5 -73Z"/>'
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="120" height="168"><defs><pattern id="b" width="12" height="12" patternUnits="userSpaceOnUse"><path d="'+(round?'M0 12L12 0M0 0L12 12':'M0 6H12M6 0V12')+'" stroke="'+ink+'" stroke-width=".6"/><circle cx="6" cy="6" r="1" fill="'+ink+'"/></pattern></defs><rect width="120" height="168" fill="'+bg+'"/><rect width="120" height="168" fill="url(#b)" opacity=".32"/><g stroke="'+ink+'" fill="none" stroke-linejoin="round"><rect x="4" y="4" width="112" height="160" rx="6" stroke-width="2"/><rect x="8" y="8" width="104" height="152" rx="4"/><g transform="translate(60 84)">'+ends+'<g transform="rotate(180)">'+ends+'</g><g fill="'+bg+'">'+frame+'</g><path d="'+path+'" stroke-width="2.1" stroke-linecap="round"/></g></g></svg>'
 return 'url(data:image/svg+xml;base64,'+btoa(svg)+')'
}
const order8=titles5.slice(1).flatMap((_,j)=>[j+1,9+j*2,10+j*2]).concat(Array.from({length:12},(_,i)=>25+i))
const threshold8=i=>(order8.indexOf(i)+1)*10
function levelReward5(before,after){
 const notes=[]
 for(let n=before+1;n<=after;n++){
  bag.queue.push(level)
  notes.push('+1 pörgetés')
  if(n%10===0){bag.undo++;bag.hint++;notes.push('+1 Tipp és +1 Visszavonás')}
  for(const [k,group] of Object.entries(unlock10))for(const [id,min] of Object.entries(group))if(n===min)notes.push(labels11[k]+' · '+groups11[k][id][0]+' · '+n+'. szint')
  const i=rank5(n)
  if(i&&titles5[i][0]===n)notes.push(titles5[i][1]+' rang')
  if(n%10===0&&n<=order8.length*10)notes.push('Új hátlap · '+backs['elite'+order8[n/10-1]][0]+' · '+n+'. szint')
 }
 return notes
}
function prize5(receipt){
 if(!receipt?.up||!Array.isArray(receipt.notes))return ''
 const i=rank5(hero().rank)
 return '<div class="prize5'+(look.anim?' lit5':'')+'">'+frame11(i)+'<div>'+receipt.notes.map(s=>String(s).replace(/[<>]/g,'')).join('<br>')+'</div></div>'
}
function skip5(){
 if(!level||!lost||bag.spins||stats.failures[level]<3||!stats.failures[level])return
 const n=level
 modal.innerHTML='<h2>Kihagyod a leosztást?</h2><p>Új leosztást kapsz. A kihagyásért nem jár pont, XP vagy pörgetés. Az eddig megszerzett XP megmarad.</p><section><button id="no5">Mégse</button><button class="primary" id="yes5">Kihagyás</button></section>'
 $('no5').onclick=()=>lossChoice88(fx.loss)
 $('yes5').onclick=()=>{
  if(!lost||n!==level||bag.spins)return
  modal.oncancel=null;modal.close()
  closeDeal10(false);stats.skips++;progress=n;hero().flips.fill(0);hero().bases.fill(0)
  playLevel(unlocked())
 }
}

function readStats(x={}){
 const safe=n=>Number.isSafeInteger(n)&&n>=0?n:0
 const errors89=Array.isArray(x?.errors89)?x.errors89.filter(e=>Array.isArray(e)&&typeof e[0]==='string'&&e[0].length<=500&&Number.isSafeInteger(e[1])&&e[1]>0).slice(0,64):[]
 const patterns90=Array.isArray(x?.patterns90)?x.patterns90.filter(e=>Array.isArray(e)&&typeof e[0]==='string'&&e[0].length<80&&safe(e[1])&&e[1]<=LEVELS).slice(0,60):[]
 const r={s10:data10(x?.s10),patterns90,chain90:Math.min(2,safe(x?.chain90)),attempts:{},errors89,restarts:{},tried:{},failures:{},defeats6:{},guided6:{},gifts:{},medals:{}}
 r.recent=Array.isArray(x?.recent)?x.recent.filter(v=>v===0||v===1).slice(-20):[]
 r.errors5=Object.fromEntries(Object.entries(x?.errors5||{}).filter(([k,v])=>/^[a-zA-ZÁÉÍÓÖŐÚÜŰáéíóöőúüű ]{1,78}$/.test(k)&&safe(v)).slice(0,20))
 for(const k of ['skips','totalXP','games5','wins5','clean5','factor5','flipped5','run5','wins','losses','streak','best','elapsed','winTime','steps','first','levelWins'])r[k]=safe(x?.[k])
 for(const k of ['restarts','tried','failures','defeats6','guided6','gifts','medals','attempts'])for(const [n,v] of Object.entries(x?.[k]||{}))
  if(/^[1-9]\d*$/.test(n)&&+n<=LEVELS&&safe(v))r[k][n]=v
 return r
}
const xpNeed=n=>600+Math.min(18,n-1)*50
function readXP(raw,completed){
 const rank=Number.isSafeInteger(raw?.rank)&&raw.rank>0?raw.rank:completed+1
 const safe=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max?n:0
 return {rank,points:safe(raw?.points,xpNeed(rank)-1),flips:Array.from({length:7},(_,i)=>safe(raw?.flips?.[i],i)),bases:Array.from({length:4},(_,i)=>safe(raw?.bases?.[i],13))}
}
const hero=()=>stats.xp??=readXP(null,progress)
function xpFactor(moves,elapsed,par,target){
 return 1+Number(moves<=par)*.5+Number(elapsed<=target)*.5
}
function awardXP(win,factor=1){
 const x=hero(),before=x.rank
 let flips=x.flips.slice(),bases=x.bases.slice()
 for(const state of [...historyList,p]){
  for(let i=0;i<7;i++)flips[i]=Math.max(flips[i],i-state[i+6].filter(c=>c<0).length)
  for(let i=0;i<4;i++)bases[i]=Math.max(bases[i],state[i+2].length)
 }
 const reveal=flips.reduce((v,n,i)=>v+5*(n-x.flips[i]),0),foundation=bases.reduce((v,n,i)=>v+2*(n-x.bases[i]),0)
 const baseXP=reveal+foundation
 // Already credited milestones stay credited once, even after a retry.
 const paid=win?x.flips.reduce((a,b)=>a+5*b,0)+x.bases.reduce((a,b)=>a+2*b,0):0
 const boost=win?boost5(stats.run5):0
 const gross=Math.round((baseXP+paid)*factor*(100+boost)/100),total=gross-paid
 stats.totalXP+=total
 if(win){stats.factor5+=Math.round(factor*(100+boost));stats.wins5++;if(!fx.used&&!fx.undone)stats.clean5++}
 x.points+=total
 while(x.points>=xpNeed(x.rank)){x.points-=xpNeed(x.rank);x.rank++}
 x.flips=win?Array(7).fill(0):flips;x.bases=win?[0,0,0,0]:bases
 return {total,reveal,foundation,factor,paid,gross,boost,notes:levelReward5(before,x.rank),up:x.rank>before}
}
function xpPanel(receipt){
 const x=hero(),need=xpNeed(x.rank)
 const parts=receipt?.paid?Number(receipt.paid)+' XP már jóváírva':''
 return '<div class="xpBox"><div><b>'+(receipt?.up?'Szintlépés! · ':'')+x.rank+'. szint</b><strong>'+(receipt?'+'+Number(receipt.total)+' XP':(need-x.points)+' XP a szintlépésig')+'</strong></div><progress aria-label="Tapasztalati pontok" max="'+need+'" value="'+x.points+'"></progress><small>'+x.points+' / '+need+' XP'+(parts?' · '+parts:'')+'</small></div>'+prize5(receipt)
}

let stats=readStats()
function finishStats(win){
 if(fx.closed)return
 fx.previous=stats.streak
 fx.closed=win?'win':'loss'
 stats.elapsed+=seconds;stats.steps+=effective()
 if(level){
  result10(win)
  stats.tried[level]=1
  fx.prev5={recent:stats.recent.slice(),run:stats.run5}
  stats.games5++;stats.recent=[...stats.recent,Number(win)].slice(-20)
  stats.run5=win?stats.run5+1:0
 }
 if(win){
  stats.winTime+=seconds;stats.wins++;stats.streak++;stats.best=Math.max(stats.best,stats.streak)
  if(level){stats.levelWins++;if(fx.first)stats.first++}
 }else{stats.losses++;stats.streak=0;if(level)stats.chain90=0}
}
function reopen(){
 if(fx.closed!=='loss')return
 if(level&&fx.prev10){
  const v=fx.prev10,s=stats.s10
  s.last=v.last;s.clean=v.clean;s.by[v.idx][1]=Math.max(0,s.by[v.idx][1]-1)
  delete fx.prev10
 }
 if(level&&fx.prev5){
  stats.recent=fx.prev5.recent;stats.run5=fx.prev5.run
  stats.games5=Math.max(0,stats.games5-1);delete fx.prev5
 }
 delete fx.error5;delete fx.lossXP;stats.losses=Math.max(0,stats.losses-1);stats.streak=fx.previous||0
 stats.elapsed=Math.max(0,stats.elapsed-seconds);stats.steps=Math.max(0,stats.steps-effective())
 fx.closed='';fx.first=false
}
function statsPage(){
 const n=stats.wins+stats.losses
 const pct=(a,b)=>b?(a*100/b).toLocaleString('hu-HU',{maximumFractionDigits:1})+'%':'—'
 const duration=t=>Math.floor(t/3600)+' ó '+Math.floor(t%3600/60)+' p '+t%60+' mp'
 const peak=Object.entries(stats.restarts).sort((a,b)=>b[1]-a[1])[0]
 const common=Object.entries(stats.errors5).sort((a,b)=>b[1]-a[1])[0]
 const avg=(sum,count)=>count?(sum/count).toLocaleString('hu-HU',{maximumFractionDigits:2}):'—'
 const extra=[
 ['Összes megszerzett XP',stats.totalXP.toLocaleString('hu-HU')],
 ['Átlagos XP játszmánként',avg(stats.totalXP,stats.games5)],
 ['Leggyakoribb stratégiai hiba',common?common[0]+' · '+common[1]+'×':'—'],
 ['Segítők nélküli győzelmek',pct(stats.clean5,stats.wins5)],
 ['Utolsó 20 játszma győzelmi aránya',pct(stats.recent.reduce((a,b)=>a+b,0),stats.recent.length)],
 ['Átlagos XP-szorzó',stats.wins5?avg(stats.factor5/100,stats.wins5)+'×':'—'],
 ['Összes felfedett lap',stats.flipped5.toLocaleString('hu-HU')]]
 const rows=[
 ['Győzelmi arány',pct(stats.wins,n)],['Győzelem / vereség',stats.wins+' / '+stats.losses],
 ['Leghosszabb győzelmi sorozat',stats.best],['Átlagos teljesítési idő',stats.wins?fmt(Math.round(stats.winTime/stats.wins)):'—'],
 ['Átlagos lépésszám',n?(stats.steps/n).toLocaleString('hu-HU',{maximumFractionDigits:1}):'—'],
 ['Elsőre nyert leosztások',stats.first],['Háromcsillagos pályák',pct(scores.triples,progress-stats.skips)],
 ['Összes játékidő',duration(stats.elapsed+(fx.closed?0:seconds))],
 ['Legtöbbször újrakezdve',peak?peak[0]+'. leosztás · '+peak[1]+'×':'—']]
 const list=arr=>'<div class="statList">'+arr.map(([k,v])=>'<div><span>'+k+'</span><b>'+v+'</b></div>').join('')+'</div>'
 return chart10(pct,avg,list)+'<h3>Végtelen játék · v5 óta</h3>'+list(extra)+'<small>A hibák az elemzett, igazolt esetekből, a szorzók a győzelmekből számítódnak.</small><h3>Összesített eredmények</h3>'+list(rows)
}
let storageIssue=false
function snapshot(){
 hero()
 return {format:'vegtelen-1',date:Date.now(),ticket:ticket?.n===unlocked()?ticket:null,progress,scores,bag,stats}
}
function verifyBackup(x){
 const integer=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max
 const object=o=>o&&typeof o==='object'&&!Array.isArray(o)
 if(!object(x)||x.format!=='vegtelen-1'||!integer(x.date,8640000000000000)||
    !integer(x.progress,LEVELS-1)||x.ticket!=null&&!validTicket(x.ticket,x.progress+1)||
    !object(x.scores)||!object(x.bag))throw Error()
 const b=x.bag,cleanScores={}
 for(const k of ['best','total','stars','triples']){
  if(!integer(x.scores[k],LEVELS))throw Error()
  cleanScores[k]=x.scores[k]
 }
 if(!integer(b.credit,PRICE-1)||!Array.isArray(b.queue)||b.queue.length>10000||
    b.spins!==b.queue.length||!b.queue.every(n=>integer(n,x.progress+1))||
    !kinds.every(k=>integer(b[k],1000000)))throw Error()
 const cleanBag={credit:b.credit,queue:b.queue.slice(),spins:b.queue.length}
 for(const k of kinds)cleanBag[k]=b[k]
 migrateItems(cleanBag,b)
 return {format:x.format,date:x.date,ticket:x.ticket,progress:x.progress,scores:cleanScores,bag:cleanBag,stats:{...readStats(x.stats),xp:readXP(x.stats?.xp,x.progress)}}
}
function convert93(x){
 if(x?.format!=='pasziansz-1'||typeof x.progress!=='string'||x.progress.length>5000||/[^123]/.test(x.progress)||!x.scores||typeof x.scores!=='object'||Array.isArray(x.scores))throw Error()
 const n=x.progress.length, scores={best:0,total:0,stars:0,triples:0}
 for(const c of x.progress){scores.stars+=Number(c);if(c==='3')scores.triples++}
 for(const [id,value] of Object.entries(x.scores)){
  if(!/^[1-9]\d*$/.test(id)||+id>n||!Number.isInteger(value)||value<0||value>1250)throw Error()
  scores.best=Math.max(scores.best,value);scores.total+=value
 }
 if(!Array.isArray(x.bag?.queue)||x.bag.queue.some(v=>v>n))throw Error()
 const legacy=readStats(x.stats)
 const clean=readStats()
 for(const k of ['wins','losses','streak','best','elapsed','winTime','steps','first','levelWins','chain90','patterns90','restarts'])clean[k]=legacy[k]
 for(const id in clean.restarts)if(+id>n)delete clean.restarts[id]
 clean.xp=readXP(null,n)
 return verifyBackup({format:'vegtelen-1',date:x.date,progress:n,ticket:null,scores,stats:clean,bag:x.bag})
}
function local93(){
 try{return convert93(JSON.parse(localStorage.getItem('fernKlondikeProgressCopy')))}catch{return null}
}

function localCopy(id){
 try{return verifyBackup(JSON.parse(localStorage.getItem(id)))}catch{return null}
}
function saveBag(){
 try{
  let copied=true
  try{localStorage.setItem(copyKey,JSON.stringify(snapshot()))}catch{copied=false}
  localStorage.setItem(bagKey,JSON.stringify(bag))
  localStorage.setItem(levelKey,progress)
  localStorage.setItem(scoreKey,JSON.stringify(scores))
  storageIssue=!copied
 }catch{storageIssue=true}
}
const copy=localCopy(copyKey)
let recovered=false
if(copy&&copy.progress>=progress){
 recovered=copy.progress!==progress
 ticket=copy.ticket;progress=copy.progress;scores=copy.scores;stats=copy.stats
 for(const k of [...kinds,'credit','queue'])bag[k]=copy.bag[k]
 if(recovered)saveBag()
}else if(progress)saveBag()

function installBackup(x){
 const next=verifyBackup(x)
 if(!x.stats)next.stats=stats
 const start=next.progress+1
 if(!next.ticket){
  const was=level
  try{level=start;next.ticket=newTicket(start,next.stats)}finally{level=was}
 }
 const deal=shuffleDeal(next.ticket.sorted,seeded(next.ticket.seed))
 const boardState={ticket:next.ticket,p:deal,initial:deal,historyList:[],seconds:0,archive,updated:Date.now(),level:start,fx:{...newEffects(),first:fresh90(start,next.stats,next.progress)}}
 const changes=[[previousKey,JSON.stringify(snapshot())],[levelKey,next.progress],
  [scoreKey,JSON.stringify(next.scores)],[bagKey,JSON.stringify(next.bag)],
  [key,JSON.stringify(boardState)],[copyKey,JSON.stringify(next)]]
 const old=changes.map(([id])=>[id,localStorage.getItem(id)])
 let i=0
 try{for(;i<changes.length;i++)localStorage.setItem(...changes[i])}
 catch(e){
  while(i>0){
   const [id,value]=old[--i]
   if(value===null)localStorage.removeItem(id)
   else localStorage.setItem(id,value)
  }
  throw e
 }
}
function summaryOf(x){
 return x.stats.xp.rank+'. karakterszint · '+x.stats.xp.points+' XP · '+x.scores.stars+' ★ · '+x.scores.total+' pont'
}
function backupMenu(){
 const prior=localCopy(previousKey),old93=local93()
 modal.innerHTML='<div class="heading"><h2>Haladás mentése</h2><button id="leaveSave" aria-label="Bezárás">×</button></div>'+
 '<div class="backups"><b>'+summaryOf(snapshot())+'</b>'+
 '<p>'+(storageIssue?'A helyi mentés nem sikerült. Mentsd fájlba a haladásodat!':'A játék automatikusan ment ezen az eszközön. Telefoncseréhez vagy a böngészőadatok törlése előtt készíts másolatot a Fájlokba vagy az iCloud Drive-ra.')+'</p>'+
 '<small>A végtelen játék mentése ugyanazt a leosztást indítja újra. A v93 mentéséből a szinted és a készleted új, véletlen leosztással vihető át.</small>'+
 '<button class="primary" id="exportSave">Mentés fájlba</button><button id="importSave">Betöltés fájlból · Végtelen / v93</button>'+
 (old93?'<button id="local93">v93 átvétele erről az eszközről · '+old93.stats.xp.rank+'. szint</button>':'')+
 '<input hidden type="file" id="pickSave" accept=".json,application/json">'+
 (prior?'<button id="recoverSave">Betöltés előtti mentés</button>':'')+'<small role="status" id="fileStatus"></small></div>'
 if(old93)$('local93').onclick=()=>preview(old93,true)
 $('leaveSave').onclick=()=>modal.close()
 $('exportSave').onclick=()=>{
  const text=JSON.stringify(snapshot()),link=document.createElement('a')
  link.download='Pasziansz-Vegtelen-'+hero().rank+'-szint-'+new Date().toISOString().slice(0,19).replace(/:/g,'-')+'.json'
  link.href=URL.createObjectURL(new Blob([text],{type:'application/json'}))
  modal.appendChild(link);link.click();link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
  $('fileStatus').textContent='Ellenőrizd, hogy a fájl megjelent-e a letöltések között.'
 }
 const picker=$('pickSave')
 $('importSave').onclick=()=>{picker.value='';picker.click()}
 picker.onchange=async()=>{
  const file=picker.files[0]
  if(!file)return
  try{
   if(file.size>3000000)throw Error()
   const raw=JSON.parse(await file.text()),legacy=raw?.format==='pasziansz-1'
   const x=legacy?convert93(raw):verifyBackup(raw)
   if(modal.open&&picker.isConnected)preview(x,legacy)
  }catch{if(picker.isConnected)$('fileStatus').textContent='Hibás vagy nem támogatott mentés. A haladásod változatlan.'}
 }
 if(prior)$('recoverSave').onclick=()=>preview(prior)
 function preview(x,legacy=false){
  modal.innerHTML='<h2>'+(legacy?'Átvétel a v93-ból':'Mentés visszaállítása')+'</h2><div class="backups"><small>Jelenleg</small><b>'+summaryOf(snapshot())+'</b>'+
  '<small>Mentés · '+new Date(x.date).toLocaleString('hu-HU')+'</small><b>'+summaryOf(x)+'</b>'+
  (legacy?'<small>'+x.progress+' teljesített pálya · '+x.bag.spins+' pörgetés · '+x.bag.credit+' / 750 pont</small><small>'+kinds.map(k=>items[k][0]+' ×'+x.bag[k]).join(' · ')+'</small><p>Új, véletlen leosztást kapsz. A v93 mentése megmarad. Az átvett adatok felváltják a végtelen játék haladását és készletét. A korábbi haladást a Mentés menüből visszaállíthatod.</p>':
  '<p>'+(x.progress<progress?'Korábbi leosztáshoz térsz vissza. ':'')+'A mentés felülírja a haladást és a készletet. A jelenlegi játszma véget ér, a '+Math.min(LEVELS,x.progress+1)+'. leosztás az elejéről indul.</p>')+
  '<button class="primary" id="applySave">'+(legacy?'Átvétel':'Visszaállítás')+'</button><button id="cancelSave">Mégse</button><small id="restoreError" role="status"></small></div>'
  $('cancelSave').onclick=backupMenu
  $('applySave').onclick=()=>{
   try{installBackup(x)}catch{$('restoreError').textContent='Sikertelen visszaállítás. Ellenőrizd a szabad tárhelyet.';return}
   location.reload()
  }
 }
 if(!modal.open)modal.showModal()
}

// Extra search for a verified guide
const newEffects=()=>({attempt90:false,seen90:[],auto:[],cycles:[],extra:0,used:false,undone:false,first:false,freeze:0,free:0,excluded:[],guide:[],bonus:0,loss:'',started:false})
let fx=newEffects()
const timed=n=>n>0&&(n%20===8||boss(n))
const challengePar=n=>levelData(n).par
const timePercent=n=>n<=500?125:n<=2000?140:n<=4000?150:160
const timeLabel=n=>(timePercent(n)/100).toLocaleString('hu-HU')+'×'
const baseLimit=n=>Math.max(210,Math.ceil(challengePar(n)*2.1/15)*15)
const limit=n=>Math.ceil(baseLimit(n)*timePercent(n)/1500)*15+levelData(n).effort
const scoreTarget=(n,par)=>Math.round(par*1.9*(timed(n)?timePercent(n)/100:1)+levelData(n).effort*.8)
const fmt=n=>[Math.floor(n/60),n%60].map(v=>String(v).padStart(2,'0')).join(':')
const effective=()=>historyList.length-fx.excluded.length-fx.auto.length
const multiple=(n,k)=>n>0&&n%k===0
const boss=n=>[20,100].includes(event10(n)),solo=n=>[15,100].includes(event10(n))
const moveCap=n=>[10,20,100].includes(event10(n))?Math.ceil(levelData(n).par*(event10(n)===100?1.12:boss(n)?1.45:1.24))+8:Infinity
const passCap=n=>boss(n)?5:Infinity
const currentPass92=()=>passCap(level),currentMove92=()=>moveCap(level),currentTime92=()=>limit(level)
const blocked=()=>solo(level)&&!fx.legacy
const movesLeft=()=>fx.legacy?Infinity:maxMoves()-effective()
const passesLeft=()=>fx.legacy?Infinity:singlePass()?0:currentPass92()+fx.extra-fx.cycles.length
const canRecycle=()=>passesLeft()>0
function modeName(n){
 const e=event10(n)
 return [e!==10?titles10[e]:'',timed(n)?ticket?.n===n?'◷ '+fmt(limit(n)):'Időre':'',Number.isFinite(moveCap(n))?ticket?.n===n?moveCap(n)+' lépés':'Lépéskeret':'',boss(n)?'5 visszaforgatás':'',e===100?'Segítők nélkül':''].filter(Boolean).join(' · ')
}
function analyse(){
 if(!historyList.length&&!level&&mode()!=='classic'){
  const solution=plan(p,singlePass()?0:6,Infinity,350)
  if(solution&&solution.length<=movesLeft())return solution
 }
 if(!historyList.length&&level&&fx.easy){
  const path=plan(p,0,Infinity,350)
  if(path&&path.length<=movesLeft())return path
 }
 if(!historyList.length&&level&&!fx.legacy&&!fx.easy){
  const path=plan(p,fx.previous92&&!fx.from92&&boss(level)?2:5,Infinity,260)
  if(path)return path
 }
 return plan(p,passesLeft(),movesLeft()+fx.free,4200)
}
function rollbackCount(n){
 let i=historyList.length
 while(i&&n>0){i--;if(!fx.auto.includes(i))n--}
 return historyList.length-i
}
function doubleMove(a,j){
 const c=p[a][j]
 if(!(c>=0))return
 const b=2+suit(c)
 if(legal(a,j,b)&&safeMoveForCard(c)){move(a,j,b);return}
 const options=[]
 for(let k=6;k<13;k++)if(legal(a,j,k)&&!(a>=6&&!j&&!p[k].length)){
  const next=afterMove(a,j,k)
  if(a>=6&&j&&p[a][j-1]>=0&&!legal(a,j-1,2+suit(p[a][j-1]),next)&&!next.some((col,t)=>t>=6&&t!==k&&legal(a,j-1,t,next)))continue
  options.push(k)
 }
 if(options.length)move(a,j,options[0])
 else if(legal(a,j,b))move(a,j,b)
}
function safeMoveForCard(c){
 const o=3-suit(c)%2
 return rank(c)<2||Math.min(p[o].length,p[o+2].length)>=rank(c)
}
function easyBoard(n){
 const choices=modeSeeds.once.filter(row=>row[1]<=Math.min(110,challengePar(n)))
 return specialBoard('once',choices[n%choices.length][0])
}
function restartLevel(easy){
 if(!level)return reset()
 initial=easy?easyBoard(level):levelDeal(level)
 fx.easy=easy;fx.legacy=false;delete fx.previous92;delete fx.from92
 reset()
}
function canEase(n){return n>0&&(stats.failures[n]||0)>=5}
const defeatCost=200,guideCost=150
function penalty6(n){
 const losses=stats.defeats6[n]??stats.failures[n]??0
 const guides=stats.guided6[n]||0
 return {losses,guides,cost:losses*defeatCost+guides*guideCost}
}
function score6(gross,n){
 const {losses,guides,cost}=penalty6(n)
 const easy=fx.easy?250:0
 const score=Math.max(100,gross-cost-easy)
 return {score,penalty:{losses,guides,easy,amount:gross-score,capped:cost+easy>gross-score}}
}
function penaltyText6(v){
 if(!v?.amount)return ''
 const reasons=[v.losses?Number(v.losses)+' vereség':'',v.easy?'Könnyítés':'',v.guides?Number(v.guides)+' irányított folytatás':''].filter(Boolean).join(' · ')
 return '<div class="debit6">'+reasons+' <b>−'+Number(v.amount)+' pont</b>'+(v.capped?'<br>Elérted a 100 pontos minimumot.':'')+'</div>'
}
function failure(){
 if(!level||fx.closed||fx.counted)return
 fx.counted=true
 stats.defeats6[level]=penalty6(level).losses+1
 const n=stats.failures[level]=(stats.failures[level]||0)+1
 const prior=stats.gifts[level]||0
 if(n>prior&&n===3){bag.hint++;fx.gift='Ajándék · +1 Tipp'}
 if(n>prior&&n===4){bag.undo++;fx.gift='Ajándék · +1 Visszavonás'}
 stats.gifts[level]=Math.max(prior,n)
}
function retryChoice(){
 if(canEase(level)){
  modal.innerHTML='<h2>Újrakezdés</h2><p>A szabályok mindkét leosztásnál azonosak.</p><div class="variants"><button id="original">Eredeti leosztás</button><button id="easier">Könnyebb leosztás</button></div><section><button id="cancel">Mégse</button></section>'
  $('original').onclick=()=>{modal.close();restartLevel(false)}
  $('easier').onclick=()=>{modal.close();restartLevel(true)}
  $('cancel').onclick=()=>modal.close()
  modal.showModal()
 }else popup('Újrakezded a játékot?','Ugyanezt a leosztást kapod vissza az első lépés előtti állapotban.','Újrakezdés',()=>reset())
}
function preview(n){
 if(!n||n>LEVELS)return ''
 const rules=[modeName(n),ticket?.n===n?types10[difficulty10(n)]:hardStage(n)?'Nehéz leosztás':''].filter(Boolean).join(' · ')
 return '<div class="preview"><b>'+n+'. leosztás</b> · '+(rules||'Klasszikus, idő- és lépéskorlát nélkül')+'</div>'
}
function scoreReveal(r){
 const el=modal.querySelector('.score')
 if(!el)return
 if(r.stars===3)el.classList.add('goldWin')
 if(!look.anim||matchMedia('(prefers-reduced-motion:reduce)').matches)return
 const begin=performance.now()
 function step(now){
  if(!el.isConnected)return
  const t=Math.min(1,Math.max(0,(now-begin)/780))
  el.textContent=Math.round(r.score*(1-(1-t)**3))+' pont'
  if(t<1)requestAnimationFrame(step)
 }
 step(begin)
}
let audio85
function sound(type){
 if(!look.sound||fx.autoAt!=null)return
 try{
  const ctx=audio85??=new (window.AudioContext||window.webkitAudioContext)()
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.075),ctx.sampleRate)
  const data=buffer.getChannelData(0)
  let prev=0
  for(let i=0;i<data.length;i++){
   const t=i/ctx.sampleRate,x=Math.random()*2-1
   data[i]=(x-prev*.8)*.047*Math.exp(-t*58)+(type==='place'?.06*Math.sin(t*1120)*Math.exp(-t*90):0)
   prev=x
  }
  const node=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
  filter.type='lowpass';filter.frequency.value=type==='place'?1800:3800
  node.buffer=buffer;node.connect(filter);filter.connect(ctx.destination);node.start()
 }catch{}
}
function showTargets(d){
 if(drag===d&&!d.g&&d.a===0){
  d.held=true;selected=null;clear()
  $('msg').textContent=p[0].length?'A pakliban még '+p[0].length+' lap van.':'A pakli üres.'
  timeout=setTimeout(clear,2300);return
 }
 if(drag!==d||d.g||d.a<1||!(p[d.a][d.j]>=0))return
 d.held=true;selected=[d.a,d.j];mark(d.a,d.j,'picked')
 let hits=0
 for(let b=2;b<13;b++)if(legal(d.a,d.j,b)){
  $('p'+b).lastElementChild.classList.add('destination');hits++
 }
 $('msg').textContent=hits?'Válassz a kiemelt helyek közül!':'Nincs szabályos célhely.'
}
board.oncontextmenu=e=>e.preventDefault()

function earn(delta){
 bag.credit+=delta
 const spins=Math.floor(bag.credit/PRICE)
 bag.credit%=PRICE;for(let i=0;i<spins;i++)bag.queue.push(level||0);saveBag()
 return spins
}
const equal89=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function verified89(s,line,passes=passesLeft(),budget=movesLeft()+fx.free){
 if(!Array.isArray(line)||!line.length||line.length>500||line.length>budget)return false
 for(const m of line){
  if(!Array.isArray(m)||!m.every(Number.isInteger))return false
  if(m[0]===0){
   if(m.length!==1||!s[0].length&&(!s[1].length||--passes<0))return false
  }else if(m.length!==3||m[0]<1||m[0]>12||m[2]>12||!legal(...m,s))return false
  s=reviewStep(s,m)
 }
 return won(s)
}
function* branches89(hit){
 const s=historyList[hit.i],{passes,moves}=reviewBudget(hit.i)
 const root=positionKey(s),lines=[hit.line],seen=new Set([root,positionKey(reviewStep(s,hit.line[0]))])
 const opts=[]
 for(let a=1;a<13;a++){
  for(let j=s[a].length-1;j>=0&&s[a][j]>=0;j--){
   for(let b=2;b<13;b++)if(legal(a,j,b,s)&&!(a>=6&&!j&&b>=6&&!s[b].length)){
    opts.push([a,j,b])
   }
   if(a<6)break
  }
 }
 opts.sort(([a,j,b],[x,y,z])=>weight(x,y,z)-weight(a,j,b))
 function weight(a,j,b){return (a>=2&&a<6?-10:0)+(s[a][j-1]<0?5:0)+(b<6?2:0)+(a===1?1:0)}
 if(s[0].length||s[1].length&&passes>0)opts.push([0])
 const start=performance.now()
 for(const m of opts){
  if(lines.length===3||performance.now()-start>550)break
  if(equal89(m,hit.played)||equal89(m,hit.line[0]))continue
  const next=reviewStep(s,m),id=positionKey(next)
  if(seen.has(id))continue
  seen.add(id)
  const rest=won(next)?[]:plan(next,passes-Number(!m[0]&&!s[0].length),moves-1,520)
  if(rest&&verified89(s,[m,...rest],passes,moves)){
   let st=next,loop=false
   for(const [k,action] of rest.entries()){
    if(k<6&&m[0]&&action[0]===m[2]&&action[2]===m[0]&&st[action[0]][action[1]]===s[m[0]][m[1]]){loop=true;break}
    st=reviewStep(st,action);if(positionKey(st)===root){loop=true;break}
   }
   if(!loop)lines.push([m,...rest])
  }
  yield
 }
 return lines
}
function why89(hit,good,p){
 const [a,j,b]=hit.played,[x,y,z]=good,label=c=>ranks[rank(c)]+'♠♥♣♦'[suit(c)]
 const c=a?p[a][j]:null,d=x?p[x][y]:null
 const name=v=>([0,4].includes(rank(v))?'az ':'a ')+label(v)
 const cap=v=>name(v).replace(/^a/,'A')
 const after=reviewStep(p,hit.played)
 const missing=52-countBase(after),left=reviewBudget(hit.i).moves-1
 if(hit.proven&&left<missing)return 'Ezután '+Math.max(0,left)+' lépés maradt volna, de még '+missing+' lapot kell alapra tenni.'
 if(hit.timedOut&&!hit.proven)return 'Az idő fogyott el. A kártyák sorrendjére van megoldás, az időre figyelj.'
 if(a&&j===p[a].length-1){
  const line=hit.lines?.find(line=>equal89(line[0],good))||[good]
  let st=p
  for(const step of line.slice(0,6)){
   const [from,k,to]=step
   if(from===a||to===a&&a<6)break
   if(to===a&&from&&a>=6){
    const src=st[from][k]
    return cap(c)+' elmozdításával '+name(src)+' elveszíti a helyét.'+(from>=6&&!k?' Ha előbb ráteszed, felszabadul '+([6,10].includes(from)?'az ':'a ')+(from-5)+'. oszlop.':' Hagyd a helyén, amíg rá nem kerül '+name(src)+'.')
   }
   st=reviewStep(st,step)
  }
 }
 if(a&&x&&b===z&&a!==x)return cap(c)+' elfoglalja azt a helyet, ahová '+name(d)+' kerülhet.'
 if(!a&&!p[0].length&&passesLeft()===1)return 'Ez az utolsó visszaforgatásod. Előbb használd ki a látható lapokat.'
 if(!a&&x===1)return 'A húzás elfedi a dobópakli tetején lévő '+label(d)+' lapot, amit most felhasználhatsz.'
 if(x>=6&&p[x][y-1]<0)return cap(d)+' elmozdításával egy lefordított lapot is felfedsz '+([6,10].includes(x)?'az ':'a ')+(x-5)+'. oszlopban.'
 if(x>=6&&y===0)return cap(d)+' elmozdítása helyet nyit egy királynak.'
 if(!x)return p[0].length?'A következő húzással '+name(top(p[0]))+' válik elérhetővé.':'A visszaforgatással a dobópakli alján lévő laphoz juthatsz.'
 if(z<6)return cap(d)+' alapra helyezésével '+(rank(d)===12?'befejezed ezt a színt.':name(d+1)+' is alapra kerülhet, ha hozzáférsz.')
 return hit.proven?'A piros lépés után nincs nyerő folytatás. A zöld lépéssel mind az 52 lap kirakható.':'A zöld lépéstől a teljes kirakást ellenőriztem.'
}
function mistake89(hit,p){
 if(!hit.proven)return 0
 const key=JSON.stringify([level,p,hit.played])
 const log=stats.errors89||[]
 let prior=log.find(e=>e[0]===key)?.[1]||0
 if(!prior)for(const item of archive){
  if(item.level!==level||item.outcome!=='Lost'||!equal89(item.deal89,initial))continue
  let st=initial
  for(const [a,b,c,n] of item.moves){
   if(!Number.isInteger(a)||a<0||a>12||!Number.isInteger(b)||b<0||b>12||!Number.isInteger(n)||n<1||n>st[a].length)break
   const j=st[a].length-n
   if(st[a][j]!==c)break
   const step=a&&b?[a,j,b]:[0]
   if(step[0]?!legal(...step,st):a!==Number(!st[0].length)||b!==1-a)break
   if(equal89(step,hit.played)&&equal89(st,p)){prior++;break}
   st=reviewStep(st,step)
  }
 }
 const count=prior+1
 stats.errors89=[[key,count],...log.filter(e=>e[0]!==key)].slice(0,64)
 return count
}
function progress89(){
 board.classList.toggle('boss89',boss(level))
}
let preview89=null,hold89=null,skipClick89=false
function undoPreview89(){
 if($('undo').disabled||drag||modal.open||lost||!historyList.length||blocked()||level&&!bag.undo)return
 const count=rollbackCount(1),index=historyList.length-count
 preview89=historyList[index];selected=null;clear();render()
 modal.classList.add('compare88','undo89')
 modal.innerHTML='<div><strong>Visszavonás előnézete</strong><br>'+describeAction(preview89,previousAction(preview89,historyList[index+1]||p))+'</div><section><button id="leave89">Mégse</button><button class="primary" id="apply89">Visszavonás</button></section>'
 const close=use=>{
  preview89=null;modal.oncancel=null;modal.classList.remove('compare88','undo89');modal.close()
  if(use)undo();else render()
 }
 modal.oncancel=e=>{e.preventDefault();close(false)}
 $('leave89').onclick=()=>close(false)
 $('apply89').onclick=()=>close(true)
 modal.showModal()
}
function holdUndo89(){
 const btn=$('undo')
 const cancel=()=>{clearTimeout(hold89);hold89=null}
 btn.onpointerdown=e=>{
  cancel();skipClick89=false
  if(e.button!==0||btn.disabled)return
  const x=e.clientX,y=e.clientY
  btn.onpointermove=ev=>{if(Math.hypot(ev.clientX-x,ev.clientY-y)>10)cancel()}
  hold89=setTimeout(()=>{skipClick89=true;undoPreview89()},470)
 }
 btn.onpointerup=btn.onpointercancel=btn.onpointerleave=cancel
 btn.oncontextmenu=e=>e.preventDefault()
 btn.onclick=e=>{if(!skipClick89||!e?.detail)undo();skipClick89=false}
 btn.onkeydown=e=>{if(e.key==='ArrowUp'){e.preventDefault();undoPreview89()}}
 btn.title='Hosszan nyomva előnézet'
}

function fresh90(n,s,done){
 return !!n&&done<n&&!s.tried[n]&&!s.failures[n]&&!s.restarts[n]&&!s.attempts?.[n]
}
function attempts90(n){
 return stats.attempts?.[n]??Math.max(stats.failures[n]||0,stats.restarts[n]||0,stats.tried[n]||0,(progress>=n)?1:0)
}
function attempt90(){
 if(!level||fx.attempt90)return
 const before=attempts90(level)
 stats.attempts??={}
 stats.attempts[level]=before+1
 fx.attempt90=true
 saveBag()
}
function run90(){
 stats.chain90=fx.first?(stats.chain90||0)+1:0
 if(stats.chain90<3)return false
 stats.chain90=0
 bag.queue.push(level)
 return true
}
function strategy90(hit,p){
 if(!hit.proven)return ''
 const [a,j,b]=hit.played,[x,y,z]=hit.line[0]
 let kind=''
 if(a&&b<6&&a>=6)kind='Korai alaprakás'
 else if(a&&x&&b===z&&a!==x)kind='Ugyanannak a célhelynek az elfoglalása'
 else if(!a&&!p[0].length)kind='Korai pakli-visszaforgatás'
 else if(!a&&x===1)kind='A dobópakli használható lapjának elfedése'
 else if(a>=2&&a<6)kind='Lap visszavétele az alapról'
 else if(x>=6&&p[x][y-1]<0&&!(a>=6&&p[a][j-1]<0))kind='Lefordított lap későbbi felfedése'
 if(!kind)return ''
 if(!fx.error5){stats.errors5[kind]=(stats.errors5[kind]||0)+1;fx.error5=true;save()}
 stats.patterns90??=[]
 const previous=stats.patterns90.find(e=>e[0]===kind&&e[1]!==level)
 stats.patterns90=[[kind,level],...stats.patterns90.filter(e=>e[0]!==kind||e[1]!==level)].slice(0,60)
 return previous?'Visszatérő helyzet · '+kind+' ('+previous[1]+'. pálya)':''
}
function hintKey90(){return JSON.stringify(p)}
function shown90(){return !!fx.seen90?.includes(hintKey90())}
function freeHint90(){return level===1||!!fx.gift90||shown90()||!!fx.guide.length}
function reroute90(){
 if(!fx.search90||lost||won()||ready())return
 const game=fx,boardState=p,index=historyList.length
 setTimeout(function seek90(){
  if(game!==fx||boardState!==p||index!==historyList.length||!fx.search90||lost||won()||ready())return
  const path=plan(p,passesLeft(),movesLeft()+fx.free,1100)
  if(verified89(p,path)){fx.routes89=[path];fx.search90=false;save()}
 },65)
}
function updateTools(){
 progress89()
 for(const k of ['undo','hint']){
  const button=$(k),badge=button.querySelector('.badge'),locked=level&&!bag[k]&&!(k==='hint'&&freeHint90())
  const bonus=k==='hint'&&level>1&&!blocked()&&(fx.gift90||shown90())
  button.classList.toggle('bonusHint90',!!bonus)
  badge.hidden=!level;badge.textContent=(level===1||fx.guide.length)&&k==='hint'?'∞':bonus?(shown90()?'↻':'+1'):bag[k]||'0'
  button.disabled=blocked()||lost||won()||k==='hint'&&ready()||!!locked||k==='undo'&&!historyList.length
  button.title=bonus?(shown90()?'A korábbi tipp ismétlése ingyenes':'Ingyenes tipp a második esélyhez'):level===1&&k==='hint'?'Ingyenes tipp az első leosztásnál':locked?'Pörgetéssel szerezhető':''
 }
 for(const k of ['free','ice']){
  const btn=$(k),active=k==='free'?fx.free:fx.freeze
  const reason=toolReason(k)
  btn.disabled=!!reason
  const visible=active&&!lost&&!won()
  btn.querySelector('.badge').textContent=visible?active:bag[k]
  if(k==='ice')$('ring89').setAttribute('stroke-dashoffset',100-Math.min(100,active*100/30))
  btn.classList.toggle('running',!!active&&!lost&&!won())
  btn.title=visible?active+(k==='ice'?' másodperc van hátra':' ingyen lépés van hátra'):reason||items[k][3]
  btn.setAttribute('aria-label',items[k][0]+', '+bag[k]+' darab. '+btn.title)
 }
}
function clock(){
 const left=timed12()?Math.max(0,deadline12()+fx.bonus-seconds):seconds
 $('time').textContent=fmt(left)
 $('time').className=fx.freeze?'icy':timed12()?left<=30?'urgent':'timed':''
 $('head90').classList.toggle('frozen90',!!fx.freeze&&!lost&&!won())
 $('time').classList.toggle('last90',timed12()&&!fx.freeze&&left<=10&&left>0&&!lost&&!won())
 $('time').title=timed12()?'Hátralévő idő':'Eltelt idő'
 const notes=[]
 if(locked(p))notes.push('7. oszlop zárva · '+countBase(p)+'/5')
 const rule12={space:'Üres helyre bármely lap',rainbow:'Színtől független sorrend',pair:'Húzás · 2 lap',triple:'Húzás · 3 lap',single:'Csak egy lap mozgatható',balance:'Alapok közti különbség ≤ 2',rescue:'Új alaplap · +5 mp',sprint:'5 perc',century:'100 lépés'}
 if(!level&&rule12[mode()])notes.push(rule12[mode()])
 if(singlePass())notes.push('Egyetlen kör')
 const event=event10(level)
 if(event&&event!==15)notes.push(titles10[event])
 

 if(level&&Number.isFinite(passesLeft()))notes.push('↻ '+passesLeft())
 if(blocked())notes.push('Segítők nélkül')
 if(fx.easy)notes.push('Könnyített')

 if(!notes.length&&level&&timed12()&&!fx.started&&!fx.guide.length&&!fx.freeze&&!fx.free)notes.push('Időkeret '+timeLabel(level)+' · Az első lépéssel indul')
 if(level&&fx.autoAt==null&&historyList.length){
  let streak=0,base=countBase(p)
  for(let i=historyList.length-1;i>=0&&countBase(historyList[i])===base-1;i--){streak++;base--}
  if(streak>=2)notes.push('Kombó ×'+streak)
 }
 if(fx.freeze)notes.push('Óra áll')
 
 if(fx.guide.length)notes.push('Nyerő út · '+fx.guide.length+' lépés')
 $('effect').textContent=lost||won()?'':notes.join('  ·  ')
}
function remember(action,automatic=false){
 attempt90()
 if(fx.routes89?.length){
  const paths=fx.routes89.filter(line=>equal89(line[0],action))
  fx.search90=!paths.length
  fx.routes89=paths.filter(line=>line.length>1).map(line=>line.slice(1))
 }
 if(timed(level)){fx.timeline??=[];fx.timeline[historyList.length]=seconds}
 if(automatic)fx.auto.push(historyList.length)
 if(!action[0]&&!p[0].length)fx.cycles.push(historyList.length)
 fx.started=true
 if(!automatic&&fx.free>0){fx.excluded.push(historyList.length);fx.free--}
 if(!automatic&&fx.guide.length){
  if(JSON.stringify(action)===JSON.stringify(fx.guide[0]))fx.guide.shift()
  else fx.guide=[]
 }
 historyList.push(p.map(col=>col.slice()))
}
function rewind(count,guide=[]){
 fx.search90=!!(fx.search90||fx.routes89?.length);fx.routes89=[];fx.undone=true;delete fx.autoAt
 const index=Math.max(0,historyList.length-count)
 fx.auto=fx.auto.filter(i=>i<index);fx.cycles=fx.cycles.filter(i=>i<index)
 p=historyList[index];historyList.length=index
 fx.free+=fx.excluded.filter(x=>x>=index).length
 fx.excluded=fx.excluded.filter(x=>x<index)
 if(!index)fx.started=false
 if(fx.timeline)fx.timeline.length=index
 fx.guide=guide.slice();fx.loss=''
 changed()
}
function showGuide(m=fx.guide[0]){
 if(!m||lost||won())return
 const c=m[0]?p[m[0]][m[1]]:null
 $('msg').textContent=!m[0]?(p[0].length?'Húzz egy lapot!':'Fordítsd vissza a paklit!'):ranks[rank(c)]+'♠♥♣♦'[suit(c)]+' → '+pileName(m[2])
 if(!m[0])mark(0,0,'suggest')
 else{mark(m[0],m[1],'suggest');mark(m[2],p[m[2]].length-1,'suggest')}
}
function toolReason(k){
 if(!level)return 'Csak végtelen játékban használható.'
 if(blocked())return 'Ezen a pályán nem használhatsz segítőt.'
 if(lost||won()||ready())return 'A játszma véget ért.'
 if(k==='ice'&&!timed(level))return 'Csak időzített pályán használható.'
 if(k==='ice'?fx.freeze:fx.free)return 'Már aktív.'
 if(!bag[k])return 'Pörgetéssel szerezhető.'
 return ''
}
for(const k of ['ice','free'])$(k).onclick=()=>{
 if(drag||modal.open||$('levels').open||$('journal').open||toolReason(k))return
 if(k==='free')fx.free=10
 else fx.freeze=30
 use10(k);fx.used=true;bag[k]--;selected=null;clear();saveBag();save();render()
}
// Each spin retains the level that completed its 750 points.
function timeDrops(n){
 return timed(n)||(n>0&&n<LEVELS&&timed(n+1))
}
function weight(k,n){
 if(!kinds.includes(k)||full(k)||k==='ice'&&!timeDrops(n))return 0
 return timeDrops(n)?items[k][2]:({undo:35,hint:35,free:15})[k]
}
function totalWeight(n){return kinds.reduce((sum,k)=>sum+weight(k,n),0)}
function odds(k,n){return 100*weight(k,n)/totalWeight(n)}
function choosePrize(n){
 let r=Math.random()*totalWeight(n)
 for(const k of kinds){r-=weight(k,n);if(r<0)return k}
 return 'hint'
}
function spinInfo(){
 if(!bag.spins)return 'Minden 750 pontért új pörgetés jár.'
 const n=bag.queue[0]
 const label=n?n+'. leosztás':'Korábbi pörgetés'
 return 'Következő · '+label+' · '+(!timeDrops(n)?'Idősegítők nélkül':full('ice')?'Időfagyasztás megtelt':'Időfagyasztás is nyerhető')
}
function redeem(){
 if(!bag.spins)return
 const k=choosePrize(bag.queue.shift())
 bag[k]++
 saveBag()
 return k
}
const tile=k=>'<span class="cell" data-symbol="'+k+'" data-rarity="'+items[k][1]+'">'+glyph(k)+'</span>'
function slotMachine(n,afterLoss=false){
 const required=!!n
 const onMap=$('levels').open
 const nextPool=()=>kinds.filter(k=>weight(k,bag.queue[0]||0)>0)
 let pool=nextPool()
 const at=i=>pool[(i+pool.length)%pool.length]
 const meter=()=>bag.credit+' / '+PRICE+' pont · '+bag.spins+' pörgetés'
 modal.innerHTML='<div class="slotGame"><div class="heading"><h2>Pörgetés</h2><button id="slotClose" aria-label="Bezárás">×</button></div><div id="meter">'+meter()+'</div><progress id="credit" max="750" value="'+bag.credit+'"></progress><small id="spinInfo">'+spinInfo()+'</small><div class="machine"><div class="drums" aria-hidden="true">'+[0,2,4].map(i=>'<div class="drum"><div class="track">'+[at(i),at(i+1),at(i+2)].map(tile).join('')+'</div></div>').join('')+'</div><button id="lever" aria-label="Kar meghúzása" '+(!bag.spins?'disabled':'')+'><span class="axle"></span><span class="rod"></span><span class="knob"></span><span class="arrows">⌄</span></button></div><div id="prize" role="status">'+(bag.spins?'Húzd le a kart a jobb oldalon!<small>Egy pörgetésért egy segítőt kapsz.</small>':'Még '+(PRICE-bag.credit)+' pont kell a pörgetéshez.<small>Győzelemmel szerezhetsz pontot.</small>')+'</div><section id="exitSlots"><button id="stay">'+(afterLoss?'Vissza a játszmához':onMap||required?'Karakter':'Vissza')+'</button>'+(!afterLoss&&n&&n<LEVELS?'<button id="ok" class="primary">Új leosztás</button>':'')+'</section></div>'
 function syncSlot(){
  if(!required)return
  $('slotClose').hidden=true
  $('slotClose').disabled=true
  $('exitSlots').style.display=bag.spins?'none':''
  $('spinInfo').textContent=bag.spins?spinInfo():'Minden pörgetést felhasználtál.'
  if(bag.spins&&!$('prize').querySelector('b'))$('prize').querySelector('small').textContent='Továbblépés előtt használd fel az összes pörgetést.'
 }
 const lever=$('lever'),strips=[...modal.querySelectorAll('.track')]
 let held=null,busy=false
 function close(next=false){
  if(busy||(required&&bag.spins))return
  modal.oncancel=null;modal.close()
  if(afterLoss)endLoss(fx.loss);else if(required)advance(n,next)
  else if(onMap)levelMap(mapPage)
 }
 $('slotClose').onclick=$('stay').onclick=()=>close()
 if($('ok'))$('ok').onclick=()=>close(true)
 modal.oncancel=e=>{e.preventDefault();close()}
 function spin(){
  if(!bag.spins||busy)return
  busy=true
  pool=nextPool()
  const k=redeem()
  updateTools()
  $('spinInfo').textContent='Pörgetés folyamatban'
  $('meter').textContent=meter()
  $('prize').textContent='Pörög…'
  const quick=matchMedia('(prefers-reduced-motion:reduce)').matches
  modal.querySelectorAll('button').forEach(b=>b.disabled=true)
  strips.forEach((strip,i)=>{
   const turns=14+i*5,size=strip.parentNode.clientHeight/2
   const seq=[...strip.children].slice(-3).map((el,j)=>pool.includes(el.dataset.symbol)?el.dataset.symbol:at(i+j))
   while(seq.length<turns)seq.push(at(seq.length+3*i))
   const stop=pool.indexOf(k)
   seq.push(at(stop-1-i),k,at(stop+1+i))
   strip.style.transition='none';strip.style.transform='translateY(-'+size/2+'px)'
   strip.innerHTML=seq.map(tile).join('')
   strip.offsetHeight
   strip.style.transition='transform '+(quick?0:1200+i*450)+'ms cubic-bezier(.16,.66,.29,1.04)'
   strip.style.transform='translateY(-'+(turns+.5)*size+'px)'
  })
  setTimeout(()=>{
   if(!lever.isConnected)return
   busy=false
   $('spinInfo').textContent=spinInfo()
   strips.forEach(strip=>{
    strip.style.transition='none';strip.style.transform=''
    strip.innerHTML=[...strip.children].slice(-3).map(el=>el.outerHTML).join('')
   })
   $('prize').innerHTML='<div data-rarity="'+items[k][1]+'"><b>+1 '+items[k][0]+'</b><small><span class="rarity">'+items[k][1]+'</span> · Készleten '+bag[k]+' db'+(bag.spins?' · Újra húzhatsz':'')+'</small></div>'
   modal.querySelectorAll('button').forEach(b=>b.disabled=false)
   lever.disabled=!bag.spins
   syncSlot()
  },quick?60:2300)
 }
 function release(){
  held=null;lever.classList.remove('held');lever.style.setProperty('--pull','0')
 }
 lever.onpointerdown=e=>{
  if(held||busy||!bag.spins||e.button!==0)return
  e.preventDefault();held={id:e.pointerId,y:e.clientY};lever.setPointerCapture(e.pointerId);lever.classList.add('held')
 }
 lever.onpointermove=e=>{
  if(held?.id!==e.pointerId)return
  const distance=Math.max(0,e.clientY-held.y)
  lever.style.setProperty('--pull',Math.min(1,distance/80))
  if(distance>=60){release();spin()}
 }
 lever.onpointerup=lever.onpointercancel=lever.onlostpointercapture=release
 lever.onclick=e=>{if(e.detail===0)spin()}
 syncSlot()
 modal.scrollTop=0
 if(!modal.open)modal.showModal()
}
function safeMove(s){
 for(let a=12;a>0;a--){
  if(a<6&&a!==1||a===12&&locked(s))continue
  const j=s[a].length-1,c=s[a][j]
  if(!(c>=0))continue
  const b=2+suit(c),r=rank(c),opp=3-suit(c)%2
  if(s[b].length===r&&legal(a,j,b,s)&&(r<2||Math.min(s[opp].length,s[opp+2].length)>=r))return [a,j,b]
 }
}
function plan(start,passes=Infinity,budget=Infinity,cap=600){
 const seen=new Map(),line=[]
 let nodes=0
 function visit(s,left,remaining,first){
  if(won(s))return true
  if(++nodes>cap||line.length>440)return false
  const forced=!first&&safeMove(s)
  if(forced){
   if(remaining<=0)return false
   line.push(forced)
   if(visit(afterMove(...forced,s),left,remaining-1,false))return true
   line.pop();return false
  }
  if(remaining<=0)return false
  const id=positionKey(s)+'/'+left
  if(seen.has(id)&&seen.get(id)>=remaining)return false
  seen.set(id,remaining)
  const opts=[]
  function choices(st,a,j,draws,recycles){
   const col=st[a],c=col[j],r=rank(c),hidden=col[j-1]<0
   let empty=false
   for(let b=2;b<13;b++){
    if(!legal(a,j,b,st))continue
    if(b>=6&&!st[b].length){
     if(empty||a>=6&&!j)continue
     empty=true
    }
    const priority=b<6?(r<2?150:75)+(hidden?20:0):a===1?52+r:a<6?2:hidden?110+j:!j?66:rank(col[j-1])===st[2+suit(col[j-1])].length?74:13
    opts.push([priority-draws*.8,st,[a,j,b],draws,recycles])
   }
  }
  for(let a=12;a>=1;a--){
   for(let j=s[a].length-1;j>=0&&s[a][j]>=0;j--){
    choices(s,a,j,0,0)
    if(a<6)break
   }
  }
  let st=s,recycle=0
  for(let d=1;d<=s[0].length+s[1].length&&d<=remaining;d++){
   if(!st[0].length&&++recycle>left)break
   st=st.slice();st[0]=st[0].slice();st[1]=st[1].slice();drawOne(st)
   if(safeMove(st)){opts.push([84-d*.8,st,null,d,recycle]);break}
   if(st[1].length)choices(st,1,st[1].length-1,d,recycle)
  }
  opts.sort((a,b)=>b[0]-a[0])
  for(const [,state,m,d,cycles] of opts){
   if(nodes>=cap)break
   const cost=d+Number(!!m),len=line.length
   if(cost>remaining)continue
   for(let i=0;i<d;i++)line.push([0])
   if(m)line.push(m)
   if(visit(m?afterMove(...m,state):state,left-cycles,remaining-cost,false))return true
   line.length=len
  }
  return false
 }
 return visit(start,passes,budget,true)?line:null
}

function solutionFor(state,n){return plan(state,passCap(n),moveCap(n),2200)}

function finishLevel(){
 const par=fx.easy?(plan(initial,0,Infinity,350)?.length||120):challengePar(level)
 const target=scoreTarget(level,par)
 const factor=xpFactor(effective(),seconds,par,target)
 const stars=1+Math.round((factor-1)*2)
 const goals=[effective()<=par,seconds<=target,!fx.used&&!fx.undone,!fx.cycles.length]
 const {score:net,penalty}=score6(1000+100*goals.filter(Boolean).length,level)
 const score=event10(level)===50?net*2:net
 closeDeal10(true)
 const previous=scores.best,delta=score,record=Math.max(score,previous)
 scores.best=record;scores.total+=score;scores.stars+=stars
 if(stars===3)scores.triples++
 const xp=awardXP(true,factor*(event10(level)===25?2:1))
 progress=level
 delete stats.failures[level]
 const bonusSpin=run90()
 const spins=earn(delta)+Number(bonusSpin)+Number(xp.up)
 return {xp,penalty,bonusSpin,chain:stats.chain90,newRecord:previous>0&&score>previous,par,target,delta,spins,score,stars,best:record}
}
function advance(n,next){
 if(bag.spins||!won()||level!==n)return
 playLevel(unlocked())
 if(!next)levelMap()
}
function showResult(r){
 const n=level,time=v=>[Math.floor(v/60),v%60].map(x=>String(x).padStart(2,'0')).join(':')
 const row=(name,value,goal,met)=>'<div class="goal3'+(met?' met3':'')+'"><span>'+name+'</span><b>'+value+' / '+goal+'</b><span>'+(met?'✓':'–')+'</span></div>'
 const factor=r.xp?.factor
 const total=r.score+(r.rewards?.total||0)
 stopCascade();render()
 modal.innerHTML='<h2 class="center">Győzelem!</h2><p class="stars">'+[...starText(r.stars)].map(c=>'<span>'+c+'</span>').join('')+'</p><p class="score">'+total+' pont</p>'
  +penaltyText6(r.penalty)
  +([25,50,100].includes(event10(n))?'<div class="boost5">'+titles10[event10(n)]+'</div>':'')
  +(r.newRecord?'<div class="best89">Új egyéni rekord</div>':'')
  +(factor?'<div class="result goals3">'+row('Lépés',effective(),r.par,effective()<=r.par)+row('Idő',time(seconds),time(r.target),seconds<=r.target)+'<div class="factor3">XP-szorzó <b>'+Number(factor).toLocaleString('hu-HU')+'×</b></div></div>':'')
  +(r.xp?.boost?'<div class="boost5">'+stats.run5+' győzelem zsinórban · +'+Number(r.xp.boost)+'% XP</div>':'')
  +xpPanel(r.xp)
  +(r.bonusSpin?'<div class="bonus90">Három elsőre megnyert leosztás · +1 pörgetés</div>':'')
  +'<section>'
  +(bag.spins?'<button class="primary" id="spin" autofocus>Pörgetés ('+bag.spins+')</button>'
   :'<button id="stay">Karakter</button>'+(n<LEVELS?'<button class="primary" id="ok" autofocus>Új leosztás</button>':''))
  +'</section>'
 const dismiss=()=>{modal.oncancel=null;modal.close()}
 const onward=next=>{dismiss();advance(n,next)}
 modal.oncancel=e=>{e.preventDefault();if(!bag.spins)onward(false)}
 if(bag.spins){
  $('spin').onclick=()=>slotMachine(n)
 }else{

  $('stay').onclick=()=>onward(false)
  if($('ok'))$('ok').onclick=()=>onward(true)
 }
 modal.classList.toggle('animate89',!!look.anim)
 modal.showModal();scoreReveal({...r,score:total})
}
function playLevel(n,easy=false){
 archiveGame('Left early')
 level=n
 const peak=Object.entries(stats.restarts).sort((a,b)=>b[1]-a[1])[0]
 stats.restarts=peak?Object.fromEntries([peak]):{}
 if(!validTicket(ticket,n))ticket=newTicket(n)
 for(const k of ['tried','failures','defeats6','guided6','gifts','medals','attempts'])for(const id in stats[k])if(+id!==n)delete stats[k][id]
 saveBag()
 initial=easy?easyBoard(n):levelDeal(n)
 reset(false,easy)

}
let mapPage=0,walking=false
function levelMap(){
 const map=$('levels'),n=unlocked(),fail=stats.failures[n]||0
 const h=hero(),i=rank5(h.rank),rank=titles5[i][1]
 map.innerHTML=`<article class="heroInf"><button id="closeMap" aria-label="Bezárás">×</button>
 ${frame11(i)}<small>VÉGTELEN JÁTÉK</small>
 <h2>${rank}</h2><small>Rangfeloldás · ${titles5[i][0]}. szint</small>${xpPanel()}<p class="run5">${nextRank10(h)}</p>
 <p class="run5">${stats.run5} győzelem zsinórban${boost5(stats.run5)?' · +'+boost5(stats.run5)+'% XP':''}</p>
 <div class="figInf"><div><b>${progress-stats.skips}</b>Győzelem</div><div><b>★ ${scores.stars}</b>Csillag</div><div><b>${scores.total.toLocaleString('hu-HU')}</b>Pont</div></div>
 <div class="rulesInf">${preview(n)}<p>${fail?fail+'. vereség · '+(fail>=2?'A hibaelemzés elérhető.':'A következő vereségnél megnézheted a hibát.'):'Győzelem után új leosztást kapsz.'}</p>
 <progress max="750" value="${bag.credit}"></progress><p>${PRICE-bag.credit} pont a következő pörgetésig</p></div>
 <div class="actionsInf"><button id="viewStats">Statisztikák</button><button id="backups">Mentés</button><button id="freePlay">Szabad játék</button><button class="primary" id="resumeInf">${level?(lost?'Újrakezdés':'Folytatás'):'Végtelen játék'}</button></div></article>`
 $('closeMap').onclick=()=>map.close()
 $('resumeInf').onclick=()=>{
  const back=()=>{map.close();playLevel(unlocked())}
  if(!level&&historyList.length&&!lost&&!won())popup('Visszatérsz a karakteredhez?','A szabad játék véget ér.','Visszatérés',back)
  else if(!level)back()
  else{map.close();if(lost)reset()}
 }
 $('viewStats').onclick=()=>{$('numbers').innerHTML=statsPage();$('journal').showModal()}
 $('backups').onclick=backupMenu
 $('freePlay').onclick=freeChoice
 if(!map.open)map.showModal()
}

function drawOne(state){
 if(state[0].length){for(let i=drawCount12();i>0&&state[0].length;i--)state[1].push(state[0].pop())}
 else state[0]=state[1].splice(0).reverse()
}
// Only accept a shuffle after actually playing it through with the game's rules.
// This solver may reject a winnable deal. It never accepts a partial solution.
function winningLine(start,foundationsOnly=false){
 let state=start.map(col=>col.slice()),passes=0
 const line=[]
 while(!won(state)){
  let best=null,priority=-1
  for(let a=12;a>=1;a--){
   if(a>=2&&a<6)continue
   const col=state[a],j=col.length-1,c=col[j]
   if(!col.length)continue
   const target=2+suit(c)
   if(legal(a,j,target,state)){
    best=[a,j,target]
    break
   }
   if(foundationsOnly)continue
   let first=j
   if(a>=6)while(first>0&&col[first-1]>=0)first--
   const score=a===1?1:first===0?2:3+first
   if(score<=priority)continue
   for(let b=6;b<13;b++){
    if(a>=6&&!first&&!state[b].length)continue
    if(legal(a,first,b,state)){
     best=[a,first,b]
     priority=score
     break
    }
   }
  }
  if(best){
   state=afterMove(...best,state)
   line.push(best)
   passes=0
  }else{
   if(passes++>=state[0].length+state[1].length)return null
   drawOne(state)
   line.push([0])
  }
 }
 return line
}
function verifiedDeal(){
 for(let i=0;i<32;i++){
  const candidate=shuffleDeal()
  if(!winningLine(candidate)&&plan(candidate,Infinity,Infinity,220))return candidate
 }
 return specialBoard('once',modeSeeds.once[0][0])
}
const modes={
 space:['Szabad oszlop','Üres oszlopra bármelyik lapot vagy rendezett sort átteheted.'],
 rainbow:['Színjáték','Csak az érték számít. Azonos színű lapokat is egymásra tehetsz csökkenő sorrendben.'],
 pair:['Kettes húzás','Két lapot húzol egyszerre. Csak a felsőt használhatod.'],
 sprint:['Villámjáték','Öt perced van. Az óra az első lépéssel indul.'],
 rescue:['Időrabló','90 másodpercről indulsz. Minden először alapra tett lap 5 másodpercet ér.'],
 century:['Száz lépés','Legfeljebb 100 lépésed van. A húzás és a visszaforgatás is számít.'],
 single:['Egyesével','Csak a szabadon fekvő legfelső lap mozgatható. Egész sort nem vihetsz át.'],
 balance:['Egyensúly','A legmagasabb és a legalacsonyabb alap között legfeljebb két lap lehet a különbség.'],
 classic:['Klasszikus','Egyesével húzol, a pakli többször átfordítható.'],
 lock:['Zárolt oszlop','A 7. oszlop 5 alapra rakott lapnál nyílik meg.'],
 triple:['Háromlapos húzás','Hármasával húzol. Csak a dobópakli legfelső lapját használhatod.'],
 open:['Nyílt játék','Látod a lapokat. Szűk lépéskeret, azonos színű vagy hibás sorrendű sor nem mozgatható együtt.'],
 once:['Egyetlen kör','Nem forgathatod vissza a paklit.'],
 master:['Nagymester','Zárolt 7. oszlop, egyetlen kör és lépéskeret.']
}
const mode=()=>level||!Object.hasOwn(modes,fx.mode)?'classic':fx.mode
const countBase=s=>s[2].length+s[3].length+s[4].length+s[5].length
const locked=s=>['lock','master'].includes(mode())&&countBase(s)<5&&!fx.opened
const maxMoves=()=>level?currentMove92():fx.cap||Infinity
const singlePass=()=>['once','master'].includes(mode())
const hardStage=n=>n>10&&!boss(n)&&n%10===7
const packs12={space:'lock',rainbow:'lock',pair:'triple',sprint:'once',rescue:'once',century:'once',single:'once',balance:'once'}
const drawCount12=()=>mode()==='pair'?2:mode()==='triple'?3:1
const timed12=()=>timed(level)||['sprint','rescue'].includes(mode())
const deadline12=()=>level?currentTime92():mode()==='sprint'?300:90+5*(fx.high12||[]).reduce((a,b)=>a+b,0)
const modeSeeds={"master":[[30004,85],[30005,83],[30006,116],[30007,110],[30008,126],[30009,91],[30010,97],[30021,91],[30025,121],[30028,104],[30033,87],[30045,133],[30051,115],[30052,118],[30054,85],[30062,87],[30063,125],[30064,129],[30070,99],[30071,126],[30074,89],[30076,101],[30079,94],[30081,90],[30082,87],[30085,108],[30090,86],[30091,93],[30092,97],[30093,95],[30099,109],[30105,105],[30107,111],[30108,92],[30109,123],[30111,100],[30118,86],[30120,118],[30123,108],[30124,86],[30143,85],[30155,83],[30156,96],[30157,86],[30158,118],[30163,111],[30169,91],[30177,158],[30181,91],[30187,99],[30189,84],[30192,111],[30195,99],[30208,92],[30214,117],[30217,111],[30221,143],[30226,90],[30227,107],[30228,88],[30231,92],[30235,144],[30237,113],[30239,84],[30240,97],[30241,118],[30242,204],[30244,153],[30245,85],[30247,146],[30248,84],[30251,82],[30253,201],[30258,88],[30264,112],[30267,161],[30269,95],[30270,139],[30274,102],[30278,96]],"once":[[60001,93],[60002,85],[60008,116],[60015,113],[60017,91],[60021,92],[60022,103],[60033,87],[60040,196],[60054,87],[60061,89],[60070,84],[60076,107],[60078,85],[60082,91],[60088,91],[60095,98],[60096,131],[60102,97],[60103,92],[60105,115],[60108,91],[60112,89],[60118,128],[60119,103],[60134,96],[60135,122],[60145,125],[60153,105],[60156,86],[60158,91],[60165,111],[60168,127],[60169,92],[60173,99],[60177,86],[60180,88],[60182,120],[60188,88],[60194,85],[60196,146],[60197,134],[60201,89],[60202,83],[60203,89],[60208,142],[60210,95],[60211,88],[60213,99],[60214,125],[60215,96],[60217,101],[60218,101],[60219,114],[60224,88],[60226,95],[60229,113],[60231,85],[60235,116],[60237,90],[60238,89],[60245,113],[60246,91],[60261,88],[60267,87],[60270,107],[60271,85],[60275,125],[60286,109],[60301,143],[60303,95],[60305,99],[60306,166],[60307,90],[60309,87],[60310,109],[60312,125],[60313,94],[60316,97],[60317,98]],"open":[[90001,165],[90002,179],[90005,189],[90008,167],[90010,171],[90012,202],[90014,175],[90015,140],[90020,167],[90021,150],[90024,188],[90026,167],[90027,182],[90029,147],[90032,172],[90034,205],[90038,150],[90039,191],[90043,150],[90053,173],[90054,167],[90055,164],[90057,166],[90060,167],[90065,168],[90069,152],[90070,183],[90074,146],[90077,165],[90079,160],[90081,171],[90084,178],[90089,190],[90092,204],[90093,177],[90098,185],[90100,175],[90103,197],[90104,169],[90106,190],[90110,154],[90111,178],[90112,158],[90117,161],[90118,201],[90119,180],[90120,153],[90121,161],[90123,139],[90128,179],[90130,168],[90131,183],[90136,139],[90141,157],[90142,178],[90148,171],[90149,154],[90151,153],[90152,184],[90155,166],[90159,180],[90161,164],[90164,172],[90165,181],[90166,199],[90169,184],[90171,165],[90172,186],[90177,172],[90178,193],[90180,187],[90184,183],[90187,171],[90188,196],[90190,149],[90192,168],[90193,193],[90194,141],[90200,187],[90202,189]],"triple":[[120006,116],[120012,153],[120013,146],[120023,130],[120026,122],[120028,121],[120030,119],[120035,143],[120038,184],[120042,126],[120046,143],[120050,120],[120056,127],[120060,131],[120061,116],[120064,117],[120078,129],[120082,131],[120085,131],[120086,135],[120097,135],[120104,136],[120106,163],[120109,142],[120111,155],[120120,114],[120126,108],[120127,122],[120128,114],[120129,125],[120131,99],[120132,135],[120133,137],[120143,115],[120144,173],[120147,146],[120158,128],[120163,122],[120172,121],[120174,128],[120175,123],[120178,135],[120179,166],[120183,107],[120189,111],[120199,134],[120204,129],[120206,123],[120208,142],[120210,142],[120213,118],[120215,115],[120218,133],[120222,131],[120223,130],[120225,132],[120231,126],[120239,128],[120244,128],[120246,155],[120249,147],[120253,136],[120256,118],[120259,122],[120267,140],[120268,125],[120280,113],[120287,131],[120288,127],[120295,118],[120296,129],[120298,156],[120299,137],[120300,143],[120305,134],[120314,111],[120318,121],[120319,140],[120321,148],[120327,123]],"lock":[[150001,163],[150002,196],[150005,173],[150012,166],[150019,163],[150020,176],[150026,172],[150028,163],[150031,171],[150032,164],[150033,156],[150035,144],[150036,197],[150038,203],[150039,161],[150041,163],[150044,191],[150047,192],[150050,147],[150051,200],[150052,133],[150054,178],[150059,180],[150060,177],[150064,155],[150066,165],[150067,148],[150071,168],[150072,185],[150075,197],[150082,182],[150088,183],[150089,191],[150091,159],[150092,190],[150095,158],[150096,157],[150101,148],[150102,184],[150105,155],[150107,164],[150108,188],[150109,149],[150111,198],[150112,167],[150115,160],[150118,151],[150119,183],[150120,171],[150130,193],[150137,180],[150138,185],[150139,203],[150140,191],[150142,187],[150143,172],[150146,134],[150149,170],[150153,184],[150154,194],[150160,188],[150161,187],[150162,165],[150163,152],[150165,179],[150167,156],[150170,147],[150171,124],[150172,142],[150174,186],[150175,164],[150178,189],[150179,185],[150180,168],[150181,161],[150183,151],[150184,174],[150192,189],[150194,148],[150195,180]]}
Object.assign(modeSeeds,{"space":[[500000,175],[500001,164],[500002,179],[500003,172],[500004,179],[500005,176],[500008,180],[500011,169],[500012,172],[500013,169],[500016,174],[500017,158],[500018,178],[500019,149],[500023,169],[500024,159],[500025,165],[500028,170],[500030,159],[500032,180],[500033,154],[500034,172],[500036,160],[500038,163],[500039,163],[500040,173],[500042,160],[500044,159],[500046,180],[500049,163],[500050,170],[500052,172],[500055,144],[500056,168],[500062,171],[500063,146],[500064,169],[500065,156],[500066,170],[500067,172],[500068,169],[500069,150],[500070,147],[500072,160],[500073,166],[500074,150],[500075,176],[500076,159],[500077,164],[500078,166],[500080,165],[500081,172],[500085,165],[500086,180],[500087,141],[500088,179],[500089,140],[500093,156],[500095,160],[500098,177],[500099,160],[500100,163],[500101,180],[500104,161]],"rainbow":[[505001,175],[505002,176],[505003,155],[505004,154],[505005,148],[505006,170],[505007,154],[505008,175],[505009,165],[505010,136],[505011,170],[505012,173],[505013,162],[505015,162],[505018,166],[505020,172],[505021,173],[505022,158],[505023,161],[505024,153],[505025,157],[505026,162],[505027,160],[505028,167],[505029,156],[505030,162],[505031,179],[505032,155],[505033,155],[505034,142],[505037,176],[505038,178],[505039,163],[505040,159],[505041,158],[505042,171],[505044,168],[505045,166],[505046,154],[505047,167],[505048,172],[505049,154],[505050,163],[505052,165],[505053,169],[505054,172],[505057,171],[505058,166],[505059,171],[505060,154],[505062,165],[505063,153],[505065,150],[505066,173],[505067,167],[505069,172],[505070,158],[505071,153],[505072,151],[505073,160],[505074,156],[505075,174],[505076,161],[505077,166]],"pair":[[510007,127],[510012,135],[510013,123],[510014,143],[510023,158],[510024,128],[510025,146],[510027,124],[510029,120],[510030,147],[510036,147],[510037,164],[510042,159],[510045,129],[510048,135],[510051,131],[510053,120],[510055,126],[510060,145],[510062,144],[510063,140],[510067,144],[510069,124],[510070,144],[510071,146],[510073,141],[510074,137],[510085,129],[510087,137],[510088,133],[510089,145],[510092,112],[510095,128],[510099,150],[510102,128],[510104,144],[510108,133],[510111,118],[510113,156],[510114,145],[510121,130],[510128,138],[510130,144],[510132,128],[510133,126],[510134,138],[510136,128],[510139,136],[510143,154],[510146,157],[510148,123],[510149,137],[510157,154],[510159,144],[510162,150],[510163,175],[510164,138],[510167,165],[510172,145],[510175,136],[510176,143],[510179,153],[510180,133],[510181,141]],"sprint":[[515000,123],[515001,118],[515002,118],[515003,136],[515004,127],[515005,122],[515006,119],[515007,124],[515009,135],[515010,96],[515011,138],[515012,121],[515013,112],[515014,118],[515015,140],[515016,111],[515017,122],[515018,125],[515019,109],[515020,114],[515021,117],[515022,142],[515023,129],[515024,109],[515025,121],[515026,86],[515027,136],[515028,130],[515029,116],[515030,128],[515031,129],[515032,122],[515033,131],[515034,127],[515035,171],[515036,101],[515037,121],[515038,125],[515039,130],[515040,105],[515042,114],[515043,88],[515044,116],[515045,105],[515046,112],[515047,124],[515048,113],[515049,107],[515050,153],[515051,167],[515052,105],[515053,108],[515054,109],[515055,112],[515056,93],[515057,137],[515058,126],[515059,99],[515061,146],[515062,85],[515063,151],[515064,105],[515065,94],[515066,92]],"rescue":[[520001,134],[520002,107],[520003,115],[520004,111],[520005,127],[520006,127],[520007,106],[520008,95],[520009,132],[520010,137],[520011,111],[520012,118],[520013,126],[520014,141],[520015,115],[520016,118],[520017,125],[520018,147],[520019,115],[520020,98],[520021,103],[520022,134],[520023,106],[520024,108],[520025,102],[520027,105],[520028,104],[520029,101],[520030,118],[520031,113],[520032,111],[520033,141],[520034,128],[520035,81],[520036,117],[520037,101],[520038,116],[520039,120],[520040,119],[520041,159],[520042,116],[520043,129],[520044,116],[520045,94],[520046,125],[520047,107],[520048,123],[520049,135],[520050,119],[520051,134],[520052,111],[520053,129],[520054,133],[520055,95],[520056,177],[520057,127],[520058,116],[520059,112],[520060,127],[520061,108],[520062,131],[520063,128],[520064,110],[520065,94]],"century":[[525006,94],[525017,100],[525041,100],[525043,94],[525044,84],[525050,94],[525058,99],[525069,95],[525073,89],[525076,100],[525077,86],[525080,98],[525086,98],[525092,96],[525107,94],[525112,97],[525132,94],[525139,95],[525141,100],[525145,100],[525157,91],[525164,100],[525171,94],[525175,97],[525176,87],[525190,89],[525195,85],[525200,94],[525203,100],[525220,100],[525234,100],[525239,87],[525257,98],[525293,98],[525303,91],[525318,100],[525325,93],[525329,100],[525331,96],[525337,99],[525339,97],[525343,97],[525349,97],[525355,97],[525380,100],[525389,95],[525397,100],[525401,100],[525408,100],[525409,94],[525427,99],[525444,87],[525446,99],[525455,100],[525462,100],[525471,100],[525483,100],[525484,95],[525487,99],[525490,97],[525497,96],[525501,97],[525527,98],[525547,100]],"single":[[530000,120],[530002,117],[530003,90],[530004,133],[530005,126],[530006,107],[530007,85],[530008,108],[530011,131],[530013,153],[530015,107],[530016,113],[530017,109],[530018,99],[530019,97],[530021,164],[530022,123],[530023,108],[530024,115],[530026,136],[530027,125],[530028,123],[530030,140],[530031,105],[530032,85],[530037,116],[530039,99],[530040,119],[530041,93],[530043,100],[530044,100],[530045,111],[530047,113],[530048,93],[530049,146],[530050,129],[530051,120],[530052,94],[530054,163],[530056,99],[530057,114],[530058,108],[530059,105],[530060,131],[530062,98],[530063,111],[530066,126],[530067,173],[530068,102],[530069,108],[530070,115],[530072,120],[530074,110],[530076,177],[530077,81],[530079,114],[530080,120],[530081,125],[530082,108],[530083,110],[530084,132],[530086,134],[530089,112],[530090,93]],"balance":[[535000,132],[535003,119],[535004,105],[535007,154],[535008,119],[535009,111],[535010,116],[535011,130],[535012,157],[535013,99],[535014,108],[535015,111],[535016,129],[535017,174],[535018,102],[535019,133],[535020,108],[535021,135],[535024,109],[535025,145],[535026,128],[535027,141],[535028,131],[535029,129],[535031,167],[535034,116],[535035,110],[535036,92],[535037,104],[535038,113],[535039,121],[535040,113],[535041,126],[535042,125],[535043,148],[535045,152],[535046,112],[535048,125],[535049,151],[535051,143],[535052,103],[535054,114],[535055,108],[535057,155],[535058,112],[535059,154],[535060,116],[535062,130],[535063,105],[535064,107],[535065,128],[535066,112],[535067,117],[535068,143],[535070,138],[535071,103],[535072,137],[535073,105],[535074,125],[535075,107],[535076,126],[535078,144],[535079,163],[535080,133]]})
function specialBoard(kind,seed){
 kind=packs12[kind]||kind
 const s=shuffleDeal(kind==='master'||kind==='once'?4:kind==='triple'?3:1,seeded(seed))
 if(kind==='master'||kind==='once'){
  const rnd=seeded(seed+20000),weight=new Map(s[0].map(c=>[c,rank(c)+rnd()*6]))
  s[0].sort((a,b)=>weight.get(b)-weight.get(a))
 }
 if(kind==='open')for(let a=6;a<13;a++)s[a]=s[a].map(c=>c<0?~c:c)
 return s
}
function freeChoice(){
 const groups=[['Nyugodt játék',['classic','space','rainbow','open']],['Pakli',['pair','triple','once']],['Kihívás',['lock','single','balance','century','master']],['Időre',['sprint','rescue']]]
 const current=level?'classic':mode()
 const start=groups.findIndex(([,ids])=>ids.includes(current))
 const pick=i=>groups[i][1].map(k=>'<button data-mode="'+k+'"><b>'+modes[k][0]+'</b>'+(packs12[k]?'<em>Új</em>':'')+'<small>'+modes[k][1]+'</small></button>').join('')
 modal.innerHTML='<div class="free12"><div class="heading"><h2>Szabad játék</h2><button id="leaveChoice" aria-label="Bezárás">×</button></div><nav>'+groups.map(([name],i)=>'<button data-group12="'+i+'" aria-pressed="'+(i===start)+'">'+name+'</button>').join('')+'</nav>'+groups.map((_,i)=>'<div class="variants" data-panel12="'+i+'" '+(i===start?'':'hidden')+'>'+pick(i)+'</div>').join('')+'</div>'
 modal.querySelectorAll('[data-group12]').forEach(btn=>btn.onclick=()=>{
  modal.querySelectorAll('[data-group12]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)))
  modal.querySelectorAll('[data-panel12]').forEach(panel=>panel.hidden=panel.dataset.panel12!==btn.dataset.group12)
 })
 $('leaveChoice').onclick=()=>modal.close()
 modal.querySelectorAll('[data-mode]').forEach(btn=>btn.onclick=()=>{
  const kind=btn.dataset.mode
  modal.close()
  const go=()=>{$('levels').close();deal(kind)}
  if(historyList.length&&!lost&&!won())popup('Új játszma','A jelenlegi játszma véget ér.','Indítás',go)
  else go()
 })
 modal.showModal()
}
function deal(kind='classic'){
 if(!Object.hasOwn(modes,kind))kind='classic'
 archiveGame('Left early')
 level=0;fx=newEffects();fx.mode=kind
 if(kind==='classic')initial=verifiedDeal()
 else{
  const pool=modeSeeds[kind],row=pool[Math.floor(Math.random()*pool.length)]
  initial=specialBoard(kind,row[0])
  if(kind==='century')fx.cap=100
  if(kind==='open'||kind==='master')fx.cap=Math.ceil(row[1]*1.10)+3
 }
 reset(false)
}
function reset(restart=true,easy=false){
 endings.clear()
 if(restart){
  if(level){stats.restarts[level]=(stats.restarts[level]||0)+1;stats.tried[level]=1;stats.chain90=0}
  archiveGame('Restarted')
  if(fx.legacy||fx.previous92&&!fx.easy)initial=levelDeal(level)
  saveBag()
 }
 p=initial.map(col=>col.slice());historyList=[];seconds=0;fx={...newEffects(),...(!level?{mode:fx.mode,cap:fx.cap}:{easy:!!(easy||restart&&fx.easy)})};fx.first=fresh90(level,stats,progress);changed()}
function save(){try{localStorage.setItem(key,JSON.stringify({p,initial,historyList,seconds,archive,updated,level,fx,ticket}))}catch{storageIssue=true}}
function won(state=p){return state.slice(2,6).every(a=>a.length===13)}
function ready(){
 return (mode()!=='open'||!p[0].length&&!p[1].length&&p.slice(6).every(col=>col.every((c,j)=>!j||rank(col[j-1])===rank(c)+1&&suit(col[j-1])%2!==suit(c)%2)))&&!won()&&p.slice(6).every(col=>!col.length||col[0]>=0)&&!!finishPath()
}
// Stick to one verified ending.
const endings=new Map()
function endingId(s,passes,budget){
 return mode()+'|'+Number(locked(s))+'|'+JSON.stringify(s)+'|'+passes+'|'+budget
}
function finishPath(){
 let passes=passesLeft(),budget=movesLeft()+fx.free
 const id=endingId(p,passes,budget)
 if(endings.has(id))return endings.get(id)
 const path=plan(p,passes,budget,450)
 endings.clear()
 if(!path){endings.set(id,null);return null}
 let state=p.map(c=>c.slice())
 for(const m of path){
  endings.set(endingId(state,passes,budget),[m])
  budget--
  if(m[0])state=afterMove(...m,state)
  else{if(!state[0].length)passes--;drawOne(state)}
 }
 return endings.get(id)
}
function legal(a,j,b,state=p){
 if(b<2||a===b||a<1||j<0||j>=state[a].length)return false
 if((a===12||b===12)&&locked(state))return false
 if(!level&&mode()==='single'&&j!==state[a].length-1)return false
 if(!level&&mode()==='balance'&&(b<6||a>=2&&a<6)){
  const sizes=state.slice(2,6).map((col,i)=>col.length+Number(b===i+2)-Number(a===i+2))
  if(Math.max(...sizes)-Math.min(...sizes)>2)return false
 }
 if(mode()==='open'&&a>=6)for(let k=j+1;k<state[a].length;k++){
  const prev=state[a][k-1],next=state[a][k]
  if(rank(prev)!==rank(next)+1||suit(prev)%2===suit(next)%2)return false
 }
 let c=state[a][j],d=top(state[b])
 if(c<0||a<6&&j!==state[a].length-1)return false
 if(b<6)return j===state[a].length-1&&suit(c)===b-2&&rank(c)===state[b].length
 return d===undefined?rank(c)===12||mode()==='space':rank(d)===rank(c)+1&&(mode()==='rainbow'||suit(d)%2!==suit(c)%2)
}
function move(a,j,b){
 if(lost||!legal(a,j,b))return false
 sound('place');remember([a,j,b])
 if(mode()==='rescue'&&b<6){
  fx.high12??=[0,0,0,0]
  fx.high12[b-2]=Math.max(fx.high12[b-2],p[b].length+1)
 }
 p[b].push(...p[a].splice(j))
 if(top(p[a])<0){if(level)stats.flipped5++;p[a].push(~p[a].pop());if(level)saveBag()}
 changed();repeats10();return true
}
function draw(){
 if(lost)return
 if(!p[0].length&&!p[1].length)return
 if(!p[0].length&&!canRecycle()){
  $('msg').textContent='Elfogytak a visszaforgatások.';return
 }
 sound('draw');remember([0])
 drawOne(p)
 changed();repeats10()
}
function undo(){if(blocked()||lost||!historyList.length||level&&!bag.undo)return;if(level){use10('undo');bag.undo--;saveBag()}rewind(rollbackCount(1))}
function changed(){
 if(!level&&['lock','master'].includes(mode()))fx.opened=countBase(p)>=5||historyList.some(st=>countBase(st)>=5)
 updated=Date.now();hintIndex=0;selected=null;lost=false;stopCascade();clear();render();save();checkOutcome();reroute90()}

const suits=['pikk','kőr','treff','káró']
const ranks=['A',2,3,4,5,6,7,8,9,10,'J','Q','K']
const fullRanks=['ász','kettes','hármas','négyes','ötös','hatos','hetes','nyolcas','kilences','tízes','bubi','dáma','király']
function pileName(i){
 if(i===0)return 'Húzópakli'
 if(i===1)return 'Dobópakli'
 return i<6?'Alaprakás ('+suits[i-2]+')':(i-5)+'. oszlop'
}
function render(){
 $('peek').hidden=mode()!=='open'
 if(level&&!historyList.length&&!fx.easy&&!preview89&&!lost&&difficulty10(level)===3)$('msg').textContent=level+'. leosztás · Különösen nehéz'
 if(storageIssue)$('msg').textContent='Mentési hiba · Karakter → Mentés → Mentés fájlba'
 clock();$('levelName').hidden=!!level;$('levelName').textContent=level?'':modes[mode()][0];$('count').textContent=Number.isFinite(movesLeft())?effective()+'/'+maxMoves()+' lépés':effective()+' lépés'
 $('count').className=fx.free?'freeActive':''
 $('count').classList.toggle('low90',movesLeft()+fx.free<=5&&!won()&&!lost)
 $('count').title=fx.free?'Még '+fx.free+' ingyen lépés':'Pontozott lépések'
 updateTools()
 board.inert=lost
 if(lost)$('msg').textContent=fx.loss==='moves'?'Elfogytak a lépések':fx.loss==='time'?'Lejárt az idő':'Vesztettél · Nincs több lépés'
 let small=innerWidth<=720,down=small?3.9:2.55,up=small?5.4:3.55
 const phone=small&&innerHeight>=innerWidth
 let budget=0,room=0
 if(phone){
  const w=board.clientWidth/100
  const gap=parseFloat(getComputedStyle(board).rowGap)
  const remaining=innerHeight-board.getBoundingClientRect().top-window.scrollY-document.querySelector('footer').offsetHeight-18
  budget=(remaining-gap)/w-41.6
  down=Math.max(3,Math.min(11.6,budget/8.35))
  up=Math.max(7.1,Math.min(10.3,budget/6))
 }else{
  // Desktop and landscape: keep the whole table and the bottom buttons on screen.
  const space=innerHeight-board.getBoundingClientRect().top-window.scrollY-document.querySelector('footer').offsetHeight-4
  const w=board.clientWidth/100
  room=space/w-2*(small?18.8:16.85)-parseFloat(getComputedStyle(board).rowGap)/w
 }
 board.innerHTML=(preview89||p).map((pile,i)=>{
 let y=0,html='',n=pile.length
 if(i===2)html+='<div></div>'
 let cards=''
 let stepDown=down,stepUp=up
 if(phone&&i>=6){
  const hidden=pile.filter(c=>c<0).length,shown=n-hidden-1
  if(hidden)stepDown=Math.min(down,Math.max(1.7,(budget-shown*up)/hidden))
  if(shown>0)stepUp=Math.min(up,Math.max(6.6,(budget-hidden*stepDown)/shown))
 }else if(i>=6){
  const hidden=pile.filter(c=>c<0).length,shown=n-hidden-1
  if(hidden*down+shown*up>room){
   if(hidden)stepDown=Math.max(1.2,Math.min(down,(room-shown*up)/hidden))
   if(shown>0)stepUp=Math.max(2.6,Math.min(up,(room-hidden*stepDown)/shown))
  }
 }
 pile.forEach((c,j)=>{
 if(i<6&&j<n-1&&!(i===1&&drawCount12()>1&&j>=n-drawCount12()))return
 let back=i===0&&mode()!=='open'||c<0,s=suit(c),r=ranks[rank(c)],corner=r+icon(s)
 cards+='<div role="img" data-j="'+j+'" class="card '+(back?'back':(s%2?'red s':'s')+s)+'" style="'+(i===1&&drawCount12()>1?'left:'+((j-Math.max(0,n-drawCount12()))*32)+'%;':'')+'top:'+y+'cqw" aria-label="'+(back?'Lefordított lap':suits[s]+' '+fullRanks[rank(c)])+'">'+(back?'':'<span class="corner">'+corner+'</span>'+icon(s)+'<span class="corner bottom">'+corner+'</span>')+'</div>'
 if(j<n-1&&i>=6)y+=back?stepDown:stepUp
 })
 return html+'<div role="group" aria-label="'+pileName(i)+(i===0?' · '+n+' lap':'')+'" class="pile '+(i===0?'depth'+Math.min(3,n):'')+''+(i>=6?'table':'')+(i===12&&locked(p)?' sealed':'')+'" id="p'+i+'" data-i="'+i+'" style="height:calc(var(--h) + '+y+'cqw)"><div class="slot">'+(i===0?(canRecycle()?'↻':'×'):i>=2&&i<6?icon(i-2):'')+'</div>'+cards+'</div>'
 }).join('')
 if(preview89&&board.replaying10)return
 if(preview89&&board.repaint88){$('msg').textContent='';board.repaint88();return}
 if(preview89){
  const [a,j]=previousAction(preview89,historyList[historyList.length-rollbackCount(1)+1]||p)
  mark(a,j||0,'suggest')
  return
 }
 showGuide()
 board.repaint88?.()
}
function clear(){clearTimeout(timeout);$('msg').textContent=lost?'Vesztettél · Nincs több lépés':'';document.querySelectorAll('.suggest,.picked,.destination').forEach(el=>el.classList.remove('suggest','picked','destination'))}
function mark(a,j,cl){let el=$('p'+a).querySelector('[data-j="'+j+'"]')||$('p'+a).lastElementChild;while(el){el.classList.add(cl);el=el.nextElementSibling}}
// Empty columns are interchangeable. Keep the deck order and foundation suits distinct.
function positionKey(state){
 if(locked(state))return JSON.stringify(state)
 return JSON.stringify([state.slice(0,6),state.slice(6).map(col=>col.join(',')).sort()])
}
function afterMove(a,j,b,state=p){
 const next=state.map(col=>col.slice())
 next[b].push(...next[a].splice(j))
 if(top(next[a])<0)next[a].push(~next[a].pop())
 return next
}
// Unlimited draw-one passes make every stock and waste card accessible.
// Until one is played or a hidden card flips, only the visible stacks change.
// Exhaust every legal continuation when only a few paid moves remain.
// A cutoff is unknown, never a proof of defeat.
function* lastTurns(start,budget,passes){
 const queue=[[start,budget,passes]],seen=new Set()
 for(let i=0;i<queue.length;i++){
  const [s,left,num]=queue[i]
  if(won(s))return false
  if(!left)continue
  const id=positionKey(s)+'/'+num
  if(seen.has(id))continue
  if(seen.size>=850||queue.length>9000)return null
  seen.add(id)
  function add(next,r){
   queue.push([next,left-1,r])
  }
  if(s[0].length||num>0&&s[1].length){
   const next=s.map(a=>a.slice());drawOne(next);add(next,num-Number(!s[0].length))
  }
  for(let a=1;a<13;a++)for(let j=s[a].length-1;j>=0&&s[a][j]>=0;j--){
   for(let b=2;b<13;b++)if(legal(a,j,b,s))add(afterMove(a,j,b,s),num)
   if(a<6)break
  }
  yield
 }
 return true
}
function* inspectBoard(start){
 const budget=movesLeft()+fx.free
 if(budget<=4){
  const final=yield* lastTurns(start,budget,passesLeft())
  if(final!==null)return final
 }
 return yield* checkDeadlock(start)
}
function* checkDeadlock(start,recycle=canRecycle()){
 let deck=start[0].concat(recycle?start[1]:start[1].slice(-1))
 if(drawCount12()>1){
  const st=start.map(c=>c.slice());deck=[]
  for(let i=0;i<2*Math.ceil(deck.length/drawCount12())+3;i++){if(st[1].length)deck.push(top(st[1]));drawOne(st)}
 }
 const queue=[start],seen=new Set([positionKey(start)])
 for(let index=0;index<queue.length;index++){
  const state=queue[index]
  queue[index]=null
  if(state.slice(2,6).every(col=>col.length===13))return false
  for(const c of deck){
   const drawn=state.slice()
   drawn[1]=[c]
   for(let b=2;b<13;b++)if(legal(1,0,b,drawn))return false
  }
  for(let a=2;a<13;a++){
   const col=state[a]
   for(let j=col.length-1;j>=0&&col[j]>=0;j--){
    for(let b=2;b<13;b++){
     if(!legal(a,j,b,state))continue
     if(col[j-1]<0)return false
     if(a>=6&&j===0&&!state[b].length&&b>=6)continue
     const next=afterMove(a,j,b,state)
     const key=positionKey(next)
     if(seen.has(key))continue
     // A resource limit is inconclusive, never evidence of a loss.
     if(seen.size>=50000)return null
     seen.add(key)
     queue.push(next)
    }
    if(a<6)break
   }
  }
  yield
 }
 return true
}
function checkOutcome(){
 clearTimeout(checkTimer)
 lost=false
 if(won()){victory();return}
 if(movesLeft()<=0&&fx.free<=0){endLoss('moves');return}
 if(ready()){fx.search90=false;fx.guide=[];if(fx.autoAt==null){fx.autoAt=historyList.length;save();clear();clock()}checkTimer=setTimeout(autoFinish,45);return}
 const search=inspectBoard(p)
 function step(){
  const until=performance.now()+6
  do{
   const result=search.next()
   if(result.done){
    if(result.value===true){if(movesLeft()+fx.free<=4&&!blocked()&&level&&(bag.free||bag.undo)){const basic=checkDeadlock(p);let test;for(let i=0;i<250;i++){test=basic.next();if(test.done)break}if(!test.done||!test.value)return}endLoss()}
    return
   }
  }while(performance.now()<until)
  checkTimer=setTimeout(step,12)
 }
 step()
}
// Every tableau card is face up: play the rest out, one visible step at a time.
function autoFinish(){
 if(drag||modal.open||$('journal').open||$('levels').open){checkTimer=setTimeout(autoFinish,150);return}
 const next=finishPath()?.[0]
 if(!next)return
 if(next[0])move(...next)
 else draw()
}
// Look back through the actual history. A solver timeout is never proof of a mistake.
function reviewBudget(i){
 const spent=i-fx.auto.filter(n=>n<i).length-fx.excluded.filter(n=>n<i).length
 return {moves:fx.legacy?Infinity:currentMove92()-spent+fx.free+fx.excluded.filter(n=>n>=i).length,
 passes:fx.legacy?Infinity:currentPass92()+fx.extra-fx.cycles.filter(n=>n<i).length}
}
function previousAction(s,next){
 const a=s.findIndex((col,k)=>col.length>next[k].length)
 const b=s.findIndex((col,k)=>col.length<next[k].length)
 return a<=0||b===0?[0]:[a,next[a].length,b]
}
function describeAction(s,m){
 if(!m[0])return s[0].length?'Húzás a pakliból':'Pakli visszaforgatása'
 const [a,j,b]=m,c=s[a][j],label=x=>ranks[rank(x)]+'♠♥♣♦'[suit(x)]
 return label(c)+(j<s[a].length-1?' sora':'')+' · '+pileName(a)+' → '+(b<6?'alap':pileName(b)+(s[b].length?' ('+label(top(s[b]))+')':''))
}
function reviewStep(s,m){
 if(m[0])return afterMove(...m,s)
 const next=s.map(c=>c.slice());drawOne(next);return next
}
function proofAfter(s,i){
 const {moves,passes}=reviewBudget(i)
 if(moves<=0)return !won(s)
 if(52-countBase(s)>moves)return true
 const check=moves<=4?lastTurns(s,moves,passes):checkDeadlock(s,passes>0)
 for(let j=0;j<600;j++){const result=check.next();if(result.done)return result.value===true}
 return false
}
function reviewLine(i,cap){
 const {moves,passes}=reviewBudget(i),s=historyList[i]||p
 if(moves<52-countBase(s))return null
 let route
 if(!i&&!fx.legacy)route=plan(s,fx.easy?0:fx.previous92&&!fx.from92&&boss(level)?2:5,Infinity,fx.easy?350:260)
 if(!route)route=plan(s,passes,moves,cap)
 if(!route?.length||route.length>moves)return null
 let left=passes,st=s
 for(const m of route){
  if(m[0]?!legal(...m,st):!st[0].length&&(!st[1].length||--left<0))return null
  st=reviewStep(st,m)
 }
 return won(st)?route:null
}
// Treat all remaining stock cards as available in any order. If even this
// relaxed game has no solution, the original position cannot be won.
function* relaxedProof(start){
 const root=start.slice()
 root[0]=[];root[1]=start[0].concat(start[1]).sort((a,b)=>a-b)
 const seen=new Set(),pending=[root]
 while(pending.length){
  const s=pending.pop()
  if(won(s))return false
  const key=positionKey(s)
  if(seen.has(key))continue
  if(seen.size>2800||pending.length>20000)return false
  seen.add(key)
  for(let a=1;a<13;a++){
   const col=s[a]
   for(let j=col.length-1;j>=0&&col[j]>=0;j--){
    let state=s,at=j
    if(a===1){
     state=s.slice();state[1]=col.slice()
     state[1].push(state[1].splice(j,1)[0]);at=col.length-1
    }
    let empty=false
    for(let b=2;b<13;b++){
     if(!legal(a,at,b,state))continue
     if(b>=6&&!state[b].length){
      if(empty||a>=6&&j===0)continue
      empty=true
     }
     pending.push(afterMove(a,at,b,state))
    }
    if(a>1&&a<6)break
   }
  }
  yield
 }
 return true
}
function* reviewSearch(reason){
 const length=historyList.length
 const timedOut=reason==='time'
 const spentAt=i=>i===0?0:fx.timeline?.[i]??seconds
 let best=null,hi=length
 const start=performance.now()
 function tryAt(i,cap){
  const line=reviewLine(i,cap)
  if(!line)return false
  let st=historyList[i]||p
  if(timedOut&&i&&currentTime92()+fx.bonus-spentAt(i)<line.length*1.6)return false
  let skip=0
  while(i<length&&skip<line.length&&(!timedOut||i+1<length&&currentTime92()+fx.bonus-spentAt(i+1)>=(line.length-skip-1)*1.6)){
   const next=historyList[i+1]||p
   if(JSON.stringify(reviewStep(st,line[skip]))!==JSON.stringify(next))break
   i++;skip++;st=next
  }
  if(i>=length||skip===line.length)return false
  if(!best||i>best.i)best={i,line:line.slice(skip),elapsed:spentAt(i)}
  return true
 }
 tryAt(0,3200);yield
 let lo=best?.i??-1
 while(hi>lo+1){
  const mid=Math.floor((lo+hi)/2)
  if(tryAt(mid,850))lo=best.i
  else hi=mid
  yield
 }
 // A failed bounded probe may be a false negative. Revisit later positions independently.
 for(let i=length-1;i>(best?.i??-1);i--){
  if(performance.now()-start>3400&&best)break
  if(tryAt(i,i===hi?1600:430))break
  yield
 }
 if(!best)return null
 const i=best.i,old=historyList[i],next=historyList[i+1]||p
 const proven=proofAfter(next,i+1)||(yield* relaxedProof(next))
 const hit={...best,proven,played:previousAction(old,next),timedOut}
 hit.lines=yield* branches89(hit)
 return hit
}
function lossChoice88(reason){
 modal.innerHTML='<h2>Vesztettél</h2>'+xpPanel(fx.lossXP)+'<p class="support">'+stats.failures[level]+'. vereség · −'+defeatCost+' pont, minimum 100 marad'+(fx.gift?' · '+fx.gift:'')+'</p><p id="ask88" role="status">Megnézed, hol ment félre a játék? Az elemzés ingyenes. Ha innen folytatod, legfeljebb 150 pontot vesztesz.</p><section id="options88"><button id="retry">Újrakezdés</button><button class="primary" id="see88">Rossz lépés megmutatása</button>'+(canEase(level)?'<button id="easy90">Könnyebb leosztás</button>':'')+'</section>'
 if(stats.failures[level]>=3){
  $('options88').insertAdjacentHTML('beforeend','<button id="skip5">Leosztás kihagyása</button>')
  $('skip5').onclick=skip5
 }
 if(canEase(level))$('easy90').onclick=()=>{modal.oncancel=null;modal.close();restartLevel(true)}
 modal.oncancel=e=>e.preventDefault()
 $('retry').onclick=()=>{modal.oncancel=null;modal.close();reset()}
 const btn=$('see88'),status=$('ask88'),game=fx
 btn.onclick=()=>{
  btn.disabled=true
  status.textContent='Ellenőrzöm a lépéseidet…'
  const it=reviewSearch(reason)
  function work(){
   if(game!==fx||!lost||!modal.open)return
   const until=performance.now()+12
   do{
    const r=it.next()
    if(r.done){
     if(!r.value){status.textContent='Nem találtam igazolt nyerő folytatást. Próbáld újra a pályát.';btn.hidden=true;return}
     compare88(r.value);return
    }
   }while(performance.now()<until)
   setTimeout(work,12)
  }
  setTimeout(work,20)
 }
 modal.showModal()
}
function compare88(hit){
 const {i,elapsed,played,proven}=hit
 const distance=historyList.length-i-1
 let index=0,good=hit.line[0]
 const state=historyList[i]
 preview89=state
 const repeats=mistake89(hit,state),pattern=strategy90(hit,state)
 saveBag()
 function explain(){
 const same=JSON.stringify(played)===JSON.stringify(good)
 const title=proven?'A '+(i+1)+'. lépés zárta ki a győzelmet'+(distance?' · '+distance+' lépéssel a vereség előtt.':' · Ez volt az utolsó lépés.'):hit.timedOut?'Lejárt az idő. Innen újra próbálhatod.':'A pontos hiba bizonytalan. Innen még nyerhetsz.'
 modal.classList.add('compare88')
 modal.innerHTML='<div id="legend88"><strong>'+title+'</strong>'+(pattern?'<div class="pattern90">'+pattern+'</div>':'')+(repeats>1?'<b class="repeat89"> Ugyanaz a hiba · '+repeats+'×</b>':'')+(same?'':'<div class="bad88">'+(proven?'Hibás lépés':'Ezt lépted')+' · '+describeAction(state,played)+'</div>')+'<div class="good88">Javaslat · '+describeAction(state,good)+'</div><div class="why89">'+why89(hit,good,state)+'</div></div><div class="buttons89">'+(hit.lines.length>1?'<button id="alt89">Másik út · '+(index+1)+'/'+hit.lines.length+' ↻</button>':'')+'<button id="restartInf">Újrakezdés</button><button id="go88" class="primary">Folytatás innen</button></div>'
 if(!same){
  $('legend88').insertAdjacentHTML('beforeend','<button id="replay10">↻ Lépés visszajátszása</button>')
  $('replay10').onclick=()=>replay10(state,played,historyList[i+1]||p)
 }
 if(hit.lines.length>1)$('alt89').onclick=()=>{
  if(board.replaying10)return
  index=(index+1)%hit.lines.length;good=hit.lines[index][0]
  explain();render()
 }
 const paint=()=>{
  const rect=board.getBoundingClientRect()
  if(!rect.width)return
  let svg=''
  const link=(m,color,kind,sign)=>{
   const [a,j,b]=m
   const src=(a?$('p'+a).querySelector('[data-j="'+j+'"]'):null)||$('p'+a).lastElementChild
   src.classList.add(kind)
   if(!a)return
   const dest=$('p'+b).lastElementChild
   dest.classList.add(kind)
   const point=(el,first)=>{
    const r=el.getBoundingClientRect(),next=el.nextElementSibling
    return [r.left-rect.left+r.width*(first?.73:.5),r.top-rect.top+(next?(next.getBoundingClientRect().top-r.top)/2:r.height*.5)]
   }
   const [x,y]=point(src,true),[u,v]=point(dest,false),len=Math.hypot(u-x,v-y)||1
   const bend=sign*Math.min(42,len*.21),cx=(x+u)/2-(v-y)*bend/len,cy=(y+v)/2+(u-x)*bend/len
   const path='M'+x+' '+y+' Q'+cx+' '+cy+' '+u+' '+v
   svg+='<defs><marker id="tip'+kind+'" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0 0L5 2.5L0 5Z" fill="'+color+'"/></marker></defs><path d="'+path+'" stroke="#082a23" stroke-width="6"/><path d="'+path+'" stroke="'+color+'" stroke-width="3.5" marker-end="url(#tip'+kind+')" '+(sign<0?'stroke-dasharray="6 4"':'')+'/><circle cx="'+x+'" cy="'+y+'" r="4" fill="'+color+'"/>'
  }
  if(!same)link(played,'#ff565b','wrong88',-1)
  link(good,'#19e990','right88',1)
  board.insertAdjacentHTML('beforeend','<svg id="arrows88" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;z-index:90;fill:none">'+svg+'</svg>')
 }
 board.repaint88=paint
 const leavePreview=()=>{
  board.replaying10=false;preview89=null;delete board.repaint88
  modal.classList.remove('compare88');modal.oncancel=null;modal.close()
 }
 $('restartInf').onclick=()=>{leavePreview();reset()}
 $('go88').onclick=()=>{
  leavePreview()
  stats.s10.guided++
  stats.guided6[level]=(stats.guided6[level]||0)+1
  reopen();fx.guided10=true;fx.used=true;fx.counted=false;fx.gift='';fx.guide=[]
  if(timed(level))seconds=Math.min(seconds,elapsed)
  rewind(historyList.length-i)
  clearTimeout(checkTimer)
  fx.gift90=level>1&&!blocked();fx.search90=false
  fx.routes89=[hit.lines[index],...hit.lines.filter((_,k)=>k!==index)]
  saveBag();save()
  render();showGuide(good)
  if(good[0]){mark(good[0],good[1],'right88');mark(good[2],p[good[2]].length-1,'right88')}
  else mark(0,0,'right88')
  checkOutcome()
 }
 $('go88').focus?.()
 }
 explain();render()
}
function endLoss(reason='stuck'){
 if(drag||modal.open||$('journal').open||$('levels').open){
  checkTimer=setTimeout(()=>endLoss(reason),150)
  return
 }
 clearTimeout(checkTimer)
 selected=null;clear()
 if(level&&!fx.closed)fx.lossXP=awardXP(false)
 failure();lost=true;fx.loss=reason;finishStats(false);saveBag()
 render();save()
 if(level&&bag.spins){
  modal.innerHTML='<h2>Vesztettél</h2>'+xpPanel(fx.lossXP)+'<section><button id="lossSpin5" class="primary">Pörgetés ('+bag.spins+')</button></section>'
  modal.oncancel=e=>e.preventDefault()
  $('lossSpin5').onclick=()=>slotMachine(level,true)
  modal.showModal();return
 }
 modal.innerHTML='<h2>'+(reason==='moves'?'Elfogytak a lépések':reason==='time'?'Lejárt az idő':'Vesztettél')+'</h2>'+(level?xpPanel(fx.lossXP):'')+'<p>'+(reason==='moves'?'Elérted a pálya lépéskorlátját.':reason==='time'?'Nem sikerült időben befejezned a pályát.':level===1?'Innen már nincs tovább. Kezdd újra, és használd a Tipp gombot! Az első leosztásnál korlátlanul kérhetsz segítséget.':'Nincs több olyan lépés, amellyel előrébb juthatnál.')+'</p><p>'+effective()+' lépés'+(fx.excluded.length?' + '+fx.excluded.length+' ingyen':'')+' · '+fmt(seconds)+'</p>'+'<section><button id="review">Játéktér</button><button id="retry">Újrakezdés</button><button class="primary" id="fresh">'+(level?'Karakter':'Új játék')+'</button></section>'
 const revive=!!(historyList.length&&!blocked()&&(!level||bag.undo))
 const tries=level?stats.failures[level]||0:0
 const retry=modal.querySelector('section')
 if(level&&tries>=2&&historyList.length)return lossChoice88(reason)
 if(tries)retry.insertAdjacentHTML('beforebegin','<p class="support">'+tries+'. sikertelen próbálkozás · −'+defeatCost+' pont'+(fx.gift?' · '+fx.gift:'')+'</p>')
 if(revive){
  retry.insertAdjacentHTML('beforebegin','<button class="rescue85" id="takeBack">↶ Visszavonás'+(level?' ×'+bag.undo:'')+(reason==='time'?' · 10 mp ráadás':'')+'</button>')
  $('takeBack').onclick=()=>{
   if(!lost||blocked()||level&&!bag.undo)return
   if(level){use10('undo');bag.undo--}
   reopen()
   if(level&&fx.counted){if(tries>1)stats.failures[level]=tries-1;else delete stats.failures[level]}
   fx.counted=false;fx.gift=''
   if(reason==='time')fx.bonus+=10
   saveBag();modal.close();rewind(rollbackCount(1))
  }
 }
 if(canEase(level)){
  $('retry').textContent='Eredeti'
  retry.insertAdjacentHTML('beforebegin','<button class="rescue85" id="simpler">Könnyebb leosztás</button>')
  $('simpler').onclick=()=>{modal.close();restartLevel(true)}
 }
 $('review').onclick=()=>modal.close()
 $('retry').onclick=()=>{modal.close();canEase(level)?restartLevel(false):reset()}
 $('fresh').onclick=()=>{modal.close();level?levelMap():deal(mode())}
 modal.showModal()
}


function choose10(){
 const readyLines=(fx.routes89||[]).filter(l=>verified89(p,l))
 const last=historyList.slice(-14),recent=new Set(last.map(positionKey))
 const root=positionKey(p)
 function quality(line){
  let s=p,q=-line.length*.05
  for(const [i,m] of line.slice(0,5).entries()){
   const t=reviewStep(s,m),id=positionKey(t)
   if(id===root)return -10000
   if(recent.has(id))q-=100
   const flip=m[0]>=6&&s[m[0]][m[1]-1]<0
   q+=((flip?16:0)+4*(countBase(t)-countBase(s))+(m[0]===1?6:0)+(m[0]?0:-1))/(i+1)
   s=t
  }
  return q
 }
 if(readyLines.length&&quality(readyLines[0])>-65)return readyLines[0]
 let line=readyLines[0]||analyse()
 if(!verified89(p,line))line=plan(p,passesLeft(),movesLeft()+fx.free,6000)
 const options=verified89(p,line)?[line]:[]
 const start=performance.now(),seen=new Set([root])
 if(options.length)seen.add(positionKey(reviewStep(p,line[0])))
 const moves=[]
 for(let a=1;a<13;a++){
  for(let j=p[a].length-1;j>=0&&p[a][j]>=0;j--){
   for(let b=2;b<13;b++)if(legal(a,j,b))moves.push([a,j,b])
   if(a<6)break
  }
 }
 if(p[0].length||p[1].length&&canRecycle())moves.push([0])
 for(const m of moves){
  if(options.length>=4||performance.now()-start>110)break
  const next=reviewStep(p,m),id=positionKey(next)
  if(seen.has(id)||recent.has(id))continue
  seen.add(id)
  const rest=won(next)?[]:plan(next,passesLeft()-Number(!m[0]&&!p[0].length),movesLeft()+fx.free-1,460)
  if(rest&&verified89(p,[m,...rest]))options.push([m,...rest])
 }
 const ranked=options.map(line=>({line,q:quality(line)})).sort((a,b)=>b.q-a.q)
 if(!ranked.length)return null
 fx.routes89=ranked.map(o=>o.line);fx.search90=false
 return fx.routes89[0]
}
function openingHint(){
 const route=choose10()
 return route?.[0]||null
}
function hintPlan10(next){
 const route=fx.routes89?.find(l=>equal89(l[0],next))
 if(!route||route.length<2)return
 let state=p,parts=[]
 for(const m of route.slice(0,3)){
  if(!m[0]){parts.push(state[0].length?'Húzás':'Forgatás');state=reviewStep(state,m);continue}
  const [a,j,b]=m,c=state[a][j]
  if(c==null||c<0||!p[a].includes(c))break
  parts.push(ranks[rank(c)]+'♠♥♣♦'[suit(c)]+' → '+(b<6?'alap':(b-5)+'. oszlop'))
  state=reviewStep(state,m)
 }
 if(parts.length>1)$('msg').textContent=parts.join('  ·  ')
}
function repeats10(){
 if(!historyList.length||fx.autoAt!=null||lost||won())return
 const id=positionKey(p)
 if(historyList.slice(-60).some(s=>positionKey(s)===id)){
  $('msg').textContent='Már jártál ebben az állásban. Próbálj másik lépést!'
  timeout=setTimeout(clear,2800)
 }
}
function replay10(state,played,after){
 if(board.replaying10)return
 const [a,j,b]=played,from=a||(!state[0].length?1:0),to=a?b:1-from
 const source=$('p'+from),dest=$('p'+to)
 const nodes=a?[...source.querySelectorAll('.card')].filter(el=>Number(el.dataset.j)>=j):[source.lastElementChild]
 if(!nodes.length)return
 const r=nodes[0].getBoundingClientRect(),end=dest.lastElementChild.getBoundingClientRect()
 const dy=end.top-r.top+(to>=6&&state[to].length?Math.min(r.height*.22,36):0)
 const dx=end.left-r.left
 const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
 const paint=board.repaint88
 board.replaying10=true
 const cleanup=()=>{
  if(board.repaint88!==paint)return
  board.replaying10=false;preview89=state;render()
 }
 const finish=()=>{
  if(board.repaint88!==paint)return
  preview89=after;render()
  $('p'+to).lastElementChild.classList.add('wrong88')
  setTimeout(cleanup,1000)
 }
 if(reduce||!nodes[0].animate){finish();return}
 const arrows=$('arrows88')
 if(arrows)arrows.style.visibility='hidden'
 source.style.zIndex='110'
 for(const el of nodes){
  el.classList.add('wrong88')
  el.animate([{transform:'translate(0,0)'},{transform:'translate('+dx+'px,'+dy+'px)'}],{duration:780,fill:'forwards',easing:'ease-in-out'})
 }
 setTimeout(finish,790)
}
function hint(){
 if(drag||blocked()||lost||ready()||won()||level>1&&!bag.hint&&!freeHint90())return
 if(fx.guide.length&&verified89(p,fx.guide)){showGuide();return}
 selected=null;clear()
 const next=openingHint()
 if(next){
  if(level){
   fx.used=true
   if(!shown90()){
    use10('hint')
    if(fx.gift90)fx.gift90=false
    else if(level>1&&next[0])bag.hint--
    ;(fx.seen90??=[]).push(hintKey90())
   }
   saveBag();save();updateTools()
  }
  showGuide(next);hintPlan10(next)
 }else $('msg').textContent='Nem találtam biztos megoldást. A tipp megmaradt.'
 timeout=setTimeout(clear,4200)
}
function tap(a,j){
 clear()
 if(!a){draw();selected=null;return}
 if(selected){
 let [x,y]=selected;selected=null
 if(move(x,y,a))return
 if(x===a&&y===j){if(a>=6||a===1)doubleMove(a,j);return}
 }
 if(p[a][j]>=0){selected=[a,j];mark(a,j,'picked')}
}
board.onpointerdown=e=>{
 if(lost||ready()||won()||drag||e.button!==0)return
 let pile=e.target.closest('.pile'),card=e.target.closest('.card')
 if(!pile||+pile.dataset.i===12&&locked(p)||+pile.dataset.i===1&&card&&+card.dataset.j!==p[1].length-1)return
 e.preventDefault();clear();board.setPointerCapture(e.pointerId)
 drag={a:+pile.dataset.i,j:card?+card.dataset.j:-1,x:e.clientX,y:e.clientY,id:e.pointerId,card}
 const ref=drag;ref.hold=setTimeout(()=>showTargets(ref),420)
}
board.onpointermove=e=>{
 let d=drag
 if(d&&d.id===e.pointerId&&!d.a&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>10){clearTimeout(d.hold);d.held=true}
 if(!d||d.id!==e.pointerId||!d.a||!(p[d.a][d.j]>=0))return
 let dx=e.clientX-d.x,dy=e.clientY-d.y
 if(!d.g&&Math.hypot(dx,dy)>7){
 clearTimeout(d.hold);clear()
 selected=null;let g=d.g=document.createElement('div'),r=d.card.getBoundingClientRect()
 g.id='ghost';g.style.cssText='left:'+r.left+'px;top:'+r.top+'px;width:'+board.clientWidth+'px'
 for(let el=d.card;el;el=el.nextElementSibling){let copy=el.cloneNode(true);copy.style.top=(el.offsetTop-d.card.offsetTop)+'px';g.append(copy);el.style.opacity=.28}
 document.body.append(g)
 }
 if(d.g)d.g.style.transform='translate('+dx+'px,'+dy+'px)'
}
function release(e){
 let d=drag;if(!d||e.pointerId!==d.id)return
 clearTimeout(d.hold);drag=null;if(d.held&&!d.g&&e.type==='pointerup')return;let target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.pile')
 if(d.g){
 if(!target){
  const r=d.g.firstElementChild.getBoundingClientRect()
  target=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.closest('.pile')
 }
 d.g.remove();if(e.type==='pointercancel'||!target||!move(d.a,d.j,+target.dataset.i))render()}
 else if(e.type==='pointerup'&&target&&+target.dataset.i===d.a)tap(d.a,d.j)
 else{selected=null;clear()}
}
board.onpointerup=board.onpointercancel=release
board.onlostpointercapture=e=>{
 if(drag?.id!==e.pointerId)return
 drag.g?.remove();drag=null;selected=null;clear();render()
}
function popup(title,body,label,action){
 modal.innerHTML='<h2>'+title+'</h2>'+body+'<section>'+(action?'<button id="cancel">Mégse</button>':'')+'<button class="primary" id="ok">'+label+'</button></section>'
 if(action)$('cancel').onclick=()=>modal.close()
 $('ok').onclick=()=>{modal.close();action?.()}
 modal.showModal()
}
// Brief victory fan, skippable by touch.
let cascade
function stopCascade(){
 if(!cascade)return
 cancelAnimationFrame(cascade.frame)
 cascade.canvas.remove()
 cascade=null
}
function sprite(c,w,h,dpr){
 const cv=document.createElement('canvas'),g=cv.getContext('2d'),s=suit(c),r=String(ranks[rank(c)])
 cv.width=Math.ceil(w*dpr);cv.height=Math.ceil(h*dpr);g.scale(dpr,dpr)
 const phone=matchMedia('(max-width:720px) and (orientation:portrait)').matches
 const path=new Path2D(document.querySelector('#s'+s+' path').getAttribute('d'))
 const pip=(x,y,size)=>{g.save();g.translate(x,y);g.scale(size/100,size/100);g.fill(path);g.restore()}
 g.beginPath()
 const radius=w*.09
 g.moveTo(radius,.5);g.arcTo(w-.5,.5,w-.5,h-.5,radius);g.arcTo(w-.5,h-.5,.5,h-.5,radius);g.arcTo(.5,h-.5,.5,.5,radius);g.arcTo(.5,.5,w-.5,.5,radius);g.closePath()
 g.fillStyle=faces[look.face][1];g.fill();g.strokeStyle='#0006';g.lineWidth=1;g.stroke()
 g.fillStyle=g.strokeStyle=suitColor(s)
 g.textBaseline='middle'
 const f=w*(phone?.36:.2),mini=f*.8
 g.font='bold '+f+'px Arial,sans-serif'
 const tw=g.measureText(r).width
 const corner=(x,y)=>{g.fillText(r,x,y+f*.55);pip(x+tw+2,y+f*.55-mini/2,mini)}
 if(phone){
  corner((w-tw-2-mini)/2,h*.05)
  pip(w*.27,h*.44,w*.46)
 }else{
  corner(w*.07,h*.04)
  g.save();g.translate(w,h);g.rotate(Math.PI);corner(w*.07,h*.04);g.restore()
  pip(w*.31,h/2-w*.19,w*.38)
 }
 return cv
}
function startCascade(done){
 stopCascade()
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
 if(!g){done();return}
 const dpr=Math.min(2,devicePixelRatio||1),W=innerWidth,H=innerHeight
 canvas.id='cascade';canvas.width=W*dpr;canvas.height=H*dpr
 canvas.setAttribute('aria-label','Győzelem, koppints a kihagyáshoz')
 document.body.append(canvas);g.scale(dpr,dpr)
 const piles=[2,3,4,5].map(i=>$('p'+i).querySelector('.slot').getBoundingClientRect())
 const state=cascade={canvas,frame:0},start=performance.now()
 const cards=piles.map((r,i)=>({r,img:sprite(i*13+12,r.width,r.height,dpr)}))
 const finish=()=>{if(cascade===state){stopCascade();done()}}
 state.finish=finish
 function frame(now){
  const t=(now-start)/1480
  if(t>=1){finish();return}
  g.clearRect(0,0,W,H)
  const shine=Math.sin(t*Math.PI)
  g.fillStyle='rgba(2,26,22,'+(.57*shine)+')';g.fillRect(0,0,W,H)
  for(let k=0;k<44;k++){
   const a=k*2.4,r=(.08+.39*t)*(1+(k%7)/12)*Math.min(W,H)
   const x=W/2+r*Math.cos(a),y=H*.46+r*Math.sin(a),s=shine*(2+k%5)
   g.fillStyle='rgba(255,222,150,'+shine+')';g.beginPath()
   g.moveTo(x,y-s);g.lineTo(x+s*.23,y-s*.2);g.lineTo(x+s*.8,y);g.lineTo(x+s*.2,y+s*.2);g.lineTo(x,y+s);g.lineTo(x-s*.2,y+s*.2);g.lineTo(x-s*.8,y);g.lineTo(x-s*.2,y-s*.2);g.fill()
  }
  cards.forEach(({r,img},i)=>{
   const u=Math.min(1,Math.max(0,(t-i*.045)/.52)),v=1-(1-u)**3,j=i-1.5
   g.save();g.globalAlpha=Math.min(1,(1-t)*5)
   g.translate((r.left+r.width/2)*(1-v)+(W/2+j*r.width*.74)*v,(r.top+r.height/2)*(1-v)+(H*.46+j*j*r.height*.07)*v)
   g.rotate(j*.19*v);g.shadowBlur=22*shine;g.shadowColor='#f9d38c'
   g.drawImage(img,-r.width/2,-r.height/2,r.width,r.height);g.restore()
  })
  state.frame=requestAnimationFrame(frame)
 }
 canvas.onpointerdown=e=>{e.preventDefault();if(performance.now()-start>250)finish()}
 state.frame=requestAnimationFrame(frame)
}
function victory(){
 if(level&&fx.result){showResult(fx.result);return}
 finishStats(true)
 const result=level?finishLevel():null
 if(!level){saveBag();save()}
 if(level){fx.result=result;save()}
 const show=()=>{
  if(level){
   showResult(result)
  }else popup('Nyertél!','Mind a négy színt kiraktad.<p>'+historyList.length+' lépés · '+$('time').textContent+'</p>','Új játék',()=>deal(mode()))
  modal.addEventListener('close',()=>{if(cascade){stopCascade();render()}},{once:true})
 }
 if(!look.anim||matchMedia('(prefers-reduced-motion:reduce)').matches)show()
 else startCascade(show)
}
$('peek').onclick=()=>{
 const order=[...p[0]].reverse().concat(p[1])
 modal.innerHTML='<h2>Pakli</h2><p>Húzási sorrend a következő laptól. A vonal utáni lapok visszaforgatás után jönnek.</p><div class="deckView">'+order.map((c,i)=>(i===p[0].length?'<hr style="grid-column:1/-1;width:100%">':'')+'<b style="color:'+(suit(c)%2?'#bb3333':'#163b35')+'">'+ranks[rank(c)]+'♠♥♣♦'[suit(c)]+'</b>').join('')+'</div><section><button id="peekClose" class="primary">Bezárás</button></section>'
 $('peekClose').onclick=()=>modal.close()
 modal.showModal()
}
$('new').onclick=()=>{selected=null;clear();levelMap()}
$('restart').onclick=retryChoice
holdUndo89();$('hint').onclick=hint
document.onkeydown=e=>{if(cascade&&!modal.open){if(e.key==='Escape'){e.preventDefault();cascade.finish()}return};if(modal.open||$('journal').open||$('levels').open||drag)return;if(e.key==='Escape'){selected=null;clear();showGuide()}if((e.ctrlKey||e.metaKey)&&e.key==='z'){e.preventDefault();undo()}if(['h','t'].includes(e.key))hint()}
// Appearance settings, stored separately from the game.
const lookKey='vegtelenKlondikeLook'
const felts={green:['Zöld','#206455','#10493f','#0d4039','#0b3e36'],blue:['Kék','#24568a','#17406b','#113354','#0f2e4d'],red:['Bordó','#81313f','#63202d','#4e1823','#471520'],purple:['Lila','#59427e','#432f63','#35244f','#302147'],grey:['Szürke','#49545a','#343e44','#283136','#242c31'],black:['Fekete','#24282a','#141718','#0b0d0e','#090a0b']}
const faces={cream:['Krém','#fffcf3','#202e2b','#c73535'],white:['Fehér','#ffffff','#111111','#d0021b'],sepia:['Homok','#f1e2c0','#33281c','#a92e22'],dark:['Sötét','#22272b','#f1f3f4','#ff7b72']}
const backs={green:['Zöld','#174d46'],blue:['Kék','#1d4e89'],red:['Piros','#8c2432'],purple:['Lila','#4b2e83'],black:['Fekete','#1c1f22'],orange:['Narancs','#a4501a']}
for(let i=1;i<titles5.length;i++)backs['elite'+i]=[titles5[i][4],titles5[i][3],threshold8(i)]
motifs7.forEach(([label,bg],j)=>{backs['elite'+(9+j)]=[label,bg,threshold8(9+j)]})
const unlock10={felt:{linen:5,wine:25,night:50,jade:100},face:{ivory:8,porcelain:30,royal:60,onyx:120}}
Object.assign(felts,{
 linen:['Len','#457969','#295344','#183f31','#12372c'],
 wine:['Bársony','#873847','#5a172d','#3a1122','#380e1d'],
 night:['Csillagok','#253d62','#16233f','#11152e','#0f1930'],
 jade:['Jáde','#116659','#074739','#022920','#022c24']
})
Object.assign(faces,{
 ivory:['Elefántcsont','#fff1d2','#473626','#b2342c'],
 porcelain:['Porcelán','#f4f9ff','#183766','#b72149'],
 royal:['Királyi','#fdf7e5','#241c4c','#991f42'],
 onyx:['Ónix','#171921','#f1ddb3','#ff847b']
})
const textures10={
 linen:'repeating-linear-gradient(90deg,#fff1 0 1px,transparent 1px 4px),repeating-linear-gradient(0deg,#0012 0 1px,transparent 1px 4px)',
 wine:'repeating-linear-gradient(55deg,#ffecbe10 0 1px,transparent 1px 24px),repeating-linear-gradient(-55deg,#ffecbe10 0 1px,transparent 1px 24px)',
 night:'radial-gradient(circle,#fff4 0 1px,transparent 1.3px) 0 0/47px 47px,radial-gradient(circle,#dae3ff30 0 .7px,transparent 1px) 12px 19px/31px 31px',
 jade:'repeating-radial-gradient(circle at 50% 100%,transparent 0 7px,#e6ffec16 7px 8px) 0 0/32px 16px'
}
function design10(){
 const tone={ivory:'#ac7b3a',porcelain:'#5577a9',royal:'#b28c39',onyx:'#eac679'}[look.face]
 const t=textures10[look.felt]
 return (t?'body{background:'+t+',radial-gradient(ellipse at 50% 38%,var(--felt-a),var(--felt-b) 80%) fixed!important}':'')+(tone?'.card:not(.back){font-family:Georgia,serif;background-image:linear-gradient(135deg,#fff1,transparent 45%,#0001);outline:1px solid '+tone+'88;outline-offset:-3px}.card:not(.back)>svg{filter:drop-shadow(0 1px 1px '+tone+'55)}':'')+(look.face==='royal'||look.face==='onyx'?'.card:not(.back):before{content:"";position:absolute;width:58%;aspect-ratio:1;border:1px solid '+tone+'77;transform:rotate(45deg);border-radius:16%}':'')+(look.face==='porcelain'?'.card:not(.back):before{content:"";position:absolute;width:78%;aspect-ratio:1;border:2px dotted #4774a260;border-radius:50%}':'')
}
const frames11={plain:['Egyszerű','#c9a868']}
const groups11={felt:felts,face:faces,back:backs,frame:frames11}
const labels11={felt:'Asztal',face:'Előlap',back:'Hátlap',frame:'Keret'}
unlock10.frame={}
const unlock11=(g,k,v,n)=>{groups11[g][k]=v;unlock10[g][k]=n}
;[
 [12,'Moha','#4a6542','#243f32','repeating-linear-gradient(45deg,#c7e9880c 0 2px,transparent 2px 6px)'],
 [35,'Azúr','#226b85','#103956','repeating-radial-gradient(ellipse at 50% 0%,transparent 0 5px,#d2fbff13 5px 6px) 0 0/36px 20px'],
 [55,'Diófa','#805139','#43271f','repeating-radial-gradient(ellipse at left,#ffcb8711 0 1px,transparent 2px 7px) 0 0/90px 340px'],
 [75,'Szilva','#704468','#38233b','repeating-conic-gradient(#fff1 0 25%,transparent 0 50%) 0 0/16px 16px'],
 [95,'Smaragd','#176c50','#08352e','repeating-linear-gradient(60deg,#c2ffa011 0 1px,transparent 1px 18px),repeating-linear-gradient(-60deg,#c2ffa011 0 1px,transparent 1px 18px)'],
 [135,'Grafit','#3d4851','#151d24','repeating-linear-gradient(135deg,#fff1 0 1px,transparent 1px 5px)'],
 [175,'Alkony','#804054','#252446','radial-gradient(ellipse at 65% 100%,#ff964931,transparent 65%),radial-gradient(#ffe5bf45 0 1px,transparent 1px) 0 0/40px 40px'],
 [225,'Óceán','#165967','#091a3a','repeating-radial-gradient(circle at 0% 50%,transparent 0 11px,#66edff0e 12px 13px)']
].forEach(([n,name,a,b,t],i)=>{const id='cloth'+i;unlock11('felt',id,[name,a,b,b,b],n);textures10[id]=t})
;[
 [15,'Papirusz','#ffebc1','#433224','#b53226','#94612a'],
 [38,'Mentazöld','#e0f7ec','#103d36','#be263b','#298468'],
 [58,'Rózsakvarc','#fff0f3','#402139','#ad1338','#c16c87'],
 [78,'Jégvirág','#e7f6ff','#0c3256','#b72646','#4378a7'],
 [98,'Éjfél','#101e38','#ccecff','#ff8889','#6db7eb'],
 [145,'Bordó','#371321','#fff1ba','#ff909b','#f7be7e'],
 [185,'Obszidián','#17111e','#eedaff','#ff8396','#b580ed'],
 [235,'Napfény','#fff7cd','#3a3628','#ac2527','#b08314']
].forEach(([n,...v],i)=>unlock11('face','paper'+i,v,n))
;[
 [3,'Gyöngysor','#fff1ce','1 5'],[18,'Rézkarika','#f3ab7c','12 3'],[28,'Dér','#b7edff','2 3 8 3'],
 [48,'Napfény','#ffd269','1 3'],[68,'Lagúna','#6dffe7','16 4 2 4'],[88,'Lila köd','#dfabff','6 5'],
 [115,'Gránát','#ff8e83','18 4 4 4'],[155,'Csillagöv','#ffdd8e','2 6 2 6 12 6']
].forEach(([n,...v],i)=>unlock11('frame','ring'+i,v,n))
function frame11(i,id=look.frame){
 const pic=badge5(i),[,ink,dash]=frames11[id]
 if(!dash)return pic
 const k=Number(id.slice(4))
 const marks=Array.from({length:4+k*2},(_,j)=>'<path transform="rotate('+360*j/(4+k*2)+' 50 50)" d="M50 -9L53 -4L50 1L47 -4Z"/>').join('')
 return pic.replace('viewBox="0 0 100 100"','viewBox="-11 -11 122 122"').replace('</svg>','<circle cx="50" cy="50" r="54" stroke="'+ink+'" stroke-dasharray="'+dash+'" stroke-linecap="round" stroke-width="3" fill="none"/><g fill="'+ink+'">'+(k%2?marks:'')+'</g></svg>')
}
function paper11(){
 const tone=faces[look.face][4]
 if(!tone)return ''
 const k=Number(look.face.slice(5)),radius=['3%','50%','18%','50%'][k%4],style=['double','dotted','solid','dashed'][k%4]
 return '.card:not(.back){font-family:Georgia,serif;background-image:linear-gradient(135deg,'+tone+'21,transparent 28% 72%,'+tone+'21);border:1px solid '+tone+'88}.card:not(.back):before{content:"";position:absolute;width:67%;aspect-ratio:1;border:2px '+style+' '+tone+'77;border-radius:'+radius+';transform:rotate('+(k%4===2?45:0)+'deg);pointer-events:none}'
}
function min11(g,id){return (g==='back'?backs[id][2]:unlock10[g][id])||0}
function goods11(){
 return Object.keys(groups11).flatMap(g=>Object.keys(groups11[g]).map(id=>({g,id,n:min11(g,id),name:groups11[g][id][0]}))).filter(v=>v.n).sort((a,b)=>a.n-b.n)
}
function collection11(){
 const all=goods11(),n=hero().rank,next=all.find(v=>v.n>n),total=all.filter(v=>v.n<=n).length
 return '<div class="summary11"><b>Gyűjtemény · '+total+' / '+all.length+'</b><small>'+(next?'Következő · '+next.name+' · '+next.n+'. szint':'Minden minta elérhető')+'</small></div>'
}
function tiles11(g){
 const r=hero().rank
 return '<div class="tiles11">'+Object.entries(groups11[g]).sort(([a],[b])=>min11(g,a)-min11(g,b)).map(([id,v])=>{
  const n=min11(g,id),open=n<=r,chosen=look[g]===id
  let image
  if(g==='frame')image='<span class="frame11">'+frame11(rank5(r),id)+'</span>'
  else if(g==='felt')image='<span class="cloth11" style="background:'+(textures10[id]?textures10[id]+',':'')+'radial-gradient('+v[1]+','+v[2]+')"></span>'
  else if(g==='back')image='<span class="sample11" style="background-color:'+v[1]+';background-image:'+(n?art7(Number(id.slice(5))):'url(data:image/svg+xml;base64,'+btoa(backArt.replaceAll('#174d46',v[1]))+')')+'"></span>'
  else image='<span class="sample11" style="background:'+v[1]+';color:'+v[2]+';border:1px solid '+(v[4]||'#0002')+'"><i>A♠</i>♠︎</span>'
  return '<button data-group="'+g+'" data-id="'+id+'" '+(open?'':'disabled ')+'aria-pressed="'+chosen+'">'+image+'<b>'+v[0]+'</b><small>'+(n?(open?'✓ ':'')+n+'. szint':'Alap')+'</small></button>'
 }).join('')+'</div>'
}

const defaults={frame:'plain',felt:'green',face:'cream',back:'green',four:false,anim:true,sound:true}
let look={...defaults}
try{look={...defaults,...JSON.parse(localStorage.getItem(lookKey))}}catch{}
if(!Object.hasOwn(felts,look.felt)||unlock10.felt[look.felt]>hero().rank)look.felt=defaults.felt
if(!Object.hasOwn(faces,look.face)||unlock10.face[look.face]>hero().rank)look.face=defaults.face
if(!Object.hasOwn(backs,look.back)||backs[look.back][2]>hero().rank)look.back=defaults.back
if(!Object.hasOwn(frames11,look.frame)||unlock10.frame[look.frame]>hero().rank)look.frame='plain'
const backArt=atob(getComputedStyle(document.documentElement).getPropertyValue('--back-art').trim())
const lookStyle=document.head.appendChild(document.createElement('style'))
function suitColor(s){
 const f=faces[look.face],dark=['dark','onyx','paper4','paper5','paper6'].includes(look.face)
 if(look.four&&s===2)return dark?'#6fd68a':'#1d7a34'
 if(look.four&&s===3)return dark?'#72b7ff':'#1565c0'
 return s%2?f[3]:f[2]
}
function applyLook(){
 const [,a,b,c,bar]=felts[look.felt],face=faces[look.face][1],back=backs[look.back][1]
 const art=backs[look.back][2]?art7(Number(look.back.slice(5))):'url(data:image/svg+xml;base64,'+btoa(backArt.replaceAll('#174d46',back))+')'
 lookStyle.textContent=':root{--felt-a:'+a+';--felt-b:'+b+';--bar:'+bar+'}html{background:'+b+'!important}body{background:radial-gradient(ellipse at 50% 38%,'+a+','+b+' 72%,'+c+') fixed '+b+'!important}'
  +'.card{background-color:'+face+'!important}'
  +[0,1,2,3].map(s=>'.card.s'+s+'{color:'+suitColor(s)+'!important}').join('')
  +'.card.back,.table .card.back{background:'+back+' '+art+' center/100% 100% !important}'
 lookStyle.textContent+=design10()+paper11()
 document.querySelector('meta[name="theme-color"]').content=b
}
// Close a dialog when both the press and the release land outside it.
function closeOutside(d){
 const outside=e=>{const r=d.getBoundingClientRect();return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom}
 let pressed=false
 d.onpointerdown=e=>{pressed=e.target===d&&outside(e)}
 d.onclick=e=>{if(pressed&&e.target===d&&outside(e))d.close();pressed=false}
}
function lookMenu(){
 let tab='felt'
 const check=(id,label)=>'<label class="option"><input type="checkbox" data-check="'+id+'"'+(look[id]?' checked':'')+'>'+label+'</label>'
 const draw=()=>{
  const tabs=Object.entries(labels11).map(([k,v])=>'<button data-tab="'+k+'" aria-pressed="'+(k===tab)+'">'+v+'</button>').join('')
  modal.innerHTML='<h2>Kinézet</h2>'+collection11()+'<nav class="tabs11">'+tabs+'</nav>'+tiles11(tab)+'<p class="note11">✓ Feloldva · A szám a feloldási szintet jelzi.</p>'+check('four','Négyszínű pakli')+check('anim','Győzelmi és szintlépési animációk')+check('sound','Kártyahangok')+'<section class="done7"><button id="lookReset">Alapértelmezett</button><button class="primary" id="ok">Kész</button></section>'
  modal.querySelectorAll('[data-tab]').forEach(el=>el.onclick=()=>{tab=el.dataset.tab;draw();modal.scrollTop=0})
  modal.querySelectorAll('[data-group]').forEach(el=>el.onclick=()=>{if(el.disabled)return;look[el.dataset.group]=el.dataset.id;update('[data-group="'+el.dataset.group+'"][data-id="'+el.dataset.id+'"]')})
  modal.querySelectorAll('[data-check]').forEach(el=>el.onchange=()=>{look[el.dataset.check]=el.checked;update('[data-check="'+el.dataset.check+'"]')})
  $('lookReset').onclick=()=>{look={...defaults};update('#lookReset')}
  $('ok').onclick=()=>modal.close()
 }
 const update=focus=>{try{localStorage.setItem(lookKey,JSON.stringify(look))}catch{};applyLook();const y=modal.scrollTop;draw();modal.querySelector(focus).focus();modal.scrollTop=y}
 selected=null;clear();draw();modal.showModal();modal.scrollTop=0;closeOutside(modal)
 modal.addEventListener('close',()=>{modal.onclick=modal.onpointerdown=null},{once:true})
}
applyLook()
$('look').onclick=lookMenu
closeOutside($('journal'))
closeOutside($('levels'))
// Reject damaged deals before rendering, undoing or archiving them.
function validDeal(state,open=false,rainbow=false){
 if(!Array.isArray(state)||state.length!==13)return false
 const seen=new Set()
 for(let i=0;i<13;i++){
  const pile=state[i]
  if(!Array.isArray(pile)||pile.length>52||top(pile)<0)return false
  for(let j=0;j<pile.length;j++){
   const c=pile[j]
   if(!Number.isInteger(c)||c< -52||c>51)return false
   const id=c<0?~c:c
   if(seen.has(id))return false
   seen.add(id)
   if(i<6&&c<0)return false
   if(i>=2&&i<6&&(j>12||c!==(i-2)*13+j))return false
   if(!open&&i>=6&&j&&pile[j-1]>=0&&(c<0||rank(pile[j-1])!==rank(c)+1||!rainbow&&suit(pile[j-1])%2===suit(c)%2))return false
  }
 }
 return seen.size===52
}
function validGame(s){
 const rainbow=s?.level===0&&s.fx?.mode==="rainbow"
 const open=s?.level===0&&s.fx?.mode==="open"
 if(!s||!validDeal(s.p,open,rainbow)||!validDeal(s.initial,open,rainbow)||!Array.isArray(s.historyList)||
    !Number.isInteger(s.level??0)||s.level<0||s.level>unlocked()||
    !Number.isSafeInteger(s.seconds)||s.seconds<0)return false
 const list=s.historyList
 // A corrupt undo entry must not prevent resuming a valid board.
 const bad=list.some((state,i)=>!validDeal(state,open,rainbow)||!state.some((col,j)=>col.length>(list[i+1]||s.p)[j].length))
 if(bad)s.historyList=[]
 const f=s.fx&&typeof s.fx==='object'?s.fx:null
 if(f){
  if(!s.level&&f.mode==='century')f.cap=100
  if(!s.level&&f.mode==='rescue')f.high12=Array.from({length:4},(_,i)=>Math.max(s.p[i+2].length,Number.isInteger(f.high12?.[i])&&f.high12[i]<=13?f.high12[i]:0))
  for(const k of ['bonus','free','freeze'])if(!Number.isSafeInteger(f[k])||f[k]<0)f[k]=0
  f.free=Math.min(1000000,f.free);f.freeze=Math.min(60,f.freeze)
  f.excluded=Array.isArray(f.excluded)?[...new Set(f.excluded.filter(i=>Number.isInteger(i)&&i>=0&&i<s.historyList.length))]:[]
  if(!Array.isArray(f.guide)||!f.guide.every(m=>Array.isArray(m)&&(m.length===1&&m[0]===0||m.length===3&&m.every(Number.isInteger)&&m[0]>0&&m[0]<13&&m[2]>=2&&m[2]<13)))f.guide=[]
  if(f.guide.length&&f.guide[0][0]&&!legal(...f.guide[0],s.p))f.guide=[]
  if(!['offer','declined','time','stuck','moves'].includes(f.loss)||won(s.p))f.loss=''
  if(!won(s.p)||!f.result||!['par','target','delta','spins','score','stars','best'].every(k=>Number.isFinite(f.result[k])))delete f.result
 }else delete s.fx
 s.archive=Array.isArray(s.archive)?s.archive.filter(g=>g&&Array.isArray(g.moves)&&g.moves.every(Array.isArray)&&(!g.excluded||Array.isArray(g.excluded))).slice(0,50):[]
 return true
}
let saved
try{saved=JSON.parse(localStorage.getItem(key))}catch{}
if(validGame(saved)&&validTicket(saved.ticket,saved.level||unlocked())&&(!saved.level||saved.level===unlocked()||saved.level===progress&&won(saved.p)&&saved.fx?.result)){
 ({initial,p,historyList,seconds,archive=[],updated=Date.now(),level=0}=saved)
 fx={...newEffects(),started:historyList.length>0,...saved.fx}
 if(saved.ticket)ticket=saved.ticket
 fx.routes89=Array.isArray(fx.routes89)?fx.routes89.slice(0,3).filter(line=>verified89(p,line)):[]
 if(!Array.isArray(fx.timeline))fx.timeline=[]
 fx.timeline=fx.timeline.slice(0,historyList.length).map(n=>Number.isSafeInteger(n)&&n>=0&&n<=seconds?n:seconds)
 if(!level||blocked()||!Array.isArray(fx.guide)||fx.guide.length>450)fx.guide=[]
 if(fx.guide.length){
  let st=p,ok=true
  for(const m of fx.guide){
   if(m[0]&&!legal(...m,st)){ok=false;break}
   st=reviewStep(st,m)
  }
  if(!ok||!won(st))fx.guide=[]
 }
 for(const k of ['auto','cycles'])fx[k]=Array.isArray(fx[k])?fx[k].filter(i=>Number.isInteger(i)&&i>=0&&i<historyList.length):[]
 if(!Number.isSafeInteger(fx.extra)||fx.extra<0)fx.extra=0
 fx.seen90=Array.isArray(fx.seen90)?fx.seen90.filter(v=>typeof v==='string'&&v.length<=400):[]
 if(level&&saved.fx?.attempt90===undefined&&historyList.length){
  fx.attempt90=true
  stats.attempts[level]=Math.max(1,attempts90(level),stats.failures[level]||0)
 }
 if(saved.fx?.first===undefined)fx.first=fresh90(level,stats,progress)
 if(level&&(stats.tried[level]||stats.failures[level]||(progress>=level)))fx.first=false

 render()
 if(fx.loss)endLoss(fx.loss==='offer'?'stuck':fx.loss)
 else{checkOutcome();reroute90()}
}else{
 playLevel(unlocked())
 if(saved&&!recovered)$('msg').textContent='A sérült játszma helyett újraosztottuk a pályát.'
}
function tick(){
 if(lost||fx.loss||!fx.started||document.hidden||ready()||modal.open||$('journal').open||$('levels').open||won())return
 if(fx.freeze>0){fx.freeze--;updateTools()}
 else seconds++
 clock();save()
 if(timed12()&&seconds>=deadline12()+fx.bonus){
  if(drag){drag.g?.remove();drag=null;render()}
  endLoss('time')
 }
}
setInterval(tick,1000)
let resizeTimer
window.addEventListener('resize',()=>{
 clearTimeout(resizeTimer)
 resizeTimer=setTimeout(()=>{if(!drag){selected=null;render()}if($('levels').open&&!walking&&!modal.open)levelMap(mapPage)},90)
})
function record(outcome){
 const moves=historyList.map((before,i)=>{
  const after=historyList[i+1]||p
  const from=before.findIndex((a,k)=>a.length>after[k].length)
  const to=after.findIndex((a,k)=>a.length>before[k].length)
  return [from,to,before[from][after[from].length],before[from].length-after[from].length]
 })
 return {level,deal89:level&&lost?initial:undefined,outcome:won()?'Won':lost?'Lost':outcome,updated,seconds,moves,excluded:fx.excluded.slice(),auto:fx.auto.slice()}
}
function archiveGame(outcome){
 if(!historyList?.length&&!lost&&!fx.started&&!fx.attempt90)return
 if(!fx.closed&&!won()){finishStats(false);saveBag()}
 archive.unshift(record(outcome))
 archive.length=Math.min(50,archive.length)
}
$('closeJournal').onclick=()=>$('journal').close()

})();
