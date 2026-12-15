const venues='Yakut Kapısı|Safir Küre|Altın Saat|Kadife Salon|Zümrüt Masa|Anahtar Kasası|Vegas Gecesi|Riviera Sabahı|Kristal Gar|Satranç Salonu|Meyve Bahçesi|Mum Işığı|Cam Çarşı|Yat Kulübü|Ay Kapısı|İpek Köşk|Fener Sokağı|Neon Merdivenler|Kırmızı Tramvay|Yağmur Terası|Altın Lotus|Saray Kütüphanesi|Geometri Salonu|Kraliyet Ofisi|Orkide Lobisi|Çay Bahçesi|Leylak Terası|Gökyüzü Havuzu|Sahil Yolu|Gün Batımı|Anı Atlıkarıncası|Balo Salonu|Mermer Kaplıca|Kayıp Eşya Odası|Altın Sahne|Harita Odası|Uçuş Salonu|Bulutların Üstünde|Saray Oteli|Akdeniz Kalesi|Gece Ekspresi|Yüzen Saray|İmparatorluk Bankası|Dijital Saray|Kristal Bahçe|Şampiyonlar Salonu|Yıldız Kulesi|Mor Salon|İmparatorluk Galası|Altın Kraliçenin Tahtı'.split('|')
function scenery(n,cls=''){return '<span class="vista '+cls+'" style="--pic:url(scenes/'+Math.floor(n/9)+'.png);--cx:'+((n%3)*50)+'%;--cy:'+(Math.floor(n%9/3)*50)+'%"></span>'}
function stageScene(n){
 let z=$('scene');z.style.backgroundImage='none';z.innerHTML=scenery(n,'wall')
 let s=main.querySelector(view==='play'?'.stage':'.banner')
 if(s){s.style.backgroundImage='none';s.classList.add('panorama');s.querySelector('img')?.remove();s.insertAdjacentHTML('afterbegin',scenery(n,'landscape')+'<div class=venue>'+venues[n]+'</div>')}
}
function stageMap(){let a=main.querySelectorAll('button[onclick^="detail("]');for(let b of a){let n=+b.getAttribute('onclick').match(/\d+/)[0];b.insertAdjacentHTML('afterbegin',scenery(n,'miniature')+'<span class=place>'+venues[n]+'</span>');b.title=n<49&&n%7!==6?T[lesson(n)]:title(n)}}

let stamp=0,playing=null,talking=false,loads={},library=[],lastAudio=[],back=null
function notice(s){let a=$('warning');if(!a){a=document.createElement('div');a.id='warning';a.className='toast';document.body.append(a)}a.textContent=s;clearTimeout(a.timer);a.timer=setTimeout(()=>a.remove(),4800)}
function stopVoice(){stamp++;if(playing){playing.stop?.();playing=null}window.speechSynthesis?.cancel();talking=false;volume()}
function loadPack(i,tr=false){
 const bank=tr?trPacks:packs,k=(tr?'tr':'en')+i
 if(bank[i])return Promise.resolve()
 return loads[k]??=new Promise((ok,no)=>{
  let a=document.createElement('script'),timer=setTimeout(()=>end(false),20000)
  function end(success){clearTimeout(timer);a.remove();if(success&&bank[i])ok();else{delete loads[k];no(Error(k))}}
  a.src='audio/'+k+'.js';a.onload=()=>end(true);a.onerror=()=>end(false);document.head.append(a)
 })
}
const steps=Array.from({length:89},(_,j)=>Math.round(7*1.1**j)),changeIndex=[-1,-1,-1,-1,2,4,6,8]
async function clip(s,tr=false){
 const {min,max}=Math;let [u,k]=(tr?trClips:clips)[s];await loadPack(u,tr)
 let data=atob((tr?trPacks:packs)[u][k]),b=ctx.createBuffer(1,2*data.length,16000),f=b.getChannelData(0),j=0,y=0
 for(let i=0;i<f.length;i++){
 let c=data.charCodeAt(i>>1)>>(4*(i%2))&15,m=c&7
 y=max(-32768,min(32767,y+(c>7?-1:1)*((steps[j]*(2*m+1))>>3)))
 j=min(88,max(0,j+changeIndex[m]));f[i]=y/32768
 }return b
}
function findVoice(tr){
 const voices=window.speechSynthesis?.getVoices?.()||[],lang=tr?'tr':'en',locale=tr?'tr-tr':'en-us'
 const same=voices.filter(v=>v.lang.toLowerCase().split(/[-_]/)[0]===lang)
 return same.sort((a,b)=>Number(b.localService)-Number(a.localService)).find(v=>v.lang.replace('_','-').toLowerCase()===locale)||same[0]
}
function nativeVoice(s,tr,speed,token){
 return new Promise(resolve=>{
 let synth=window.speechSynthesis,v=findVoice(tr)
 if(!v||!synth||!window.SpeechSynthesisUtterance)return resolve(false)
 let a=new SpeechSynthesisUtterance(s);a.lang=tr?'tr-TR':'en-US';a.voice=v;a.rate=speed;a.volume=p.settings.master*p.settings.voiceVolume/10000
 let done=false,timer
 function finish(ok){if(done)return;done=true;clearTimeout(timer);resolve(ok)}
 timer=setTimeout(()=>{if(token===stamp)synth.cancel();finish(false)},Math.max(5500,s.length*145/speed))
 a.onend=()=>finish(true);a.onerror=()=>finish(false)
 try{synth.speak(a)}catch{finish(false)}
 })
}
async function speak(seq,rate=1,auto=false){
 stopVoice();audio();let token=stamp,s=p.settings
 if(s.mute||!s.voiceVolume||!s.master){if(!auto)notice('Ses kapalı. Ayarlardan açabilirsin.');return}
 talking=true;volume();lastAudio=seq
 try{
 for(let item of seq){
 if(token!==stamp)return
 let [str,tr]=Array.isArray(item)?item:[item,false]
 if(!str||tr&&auto&&s.tr===false)continue
 let nativeFirst=tr&&!s.forcePack&&!!findVoice(true)
 if(nativeFirst&&await nativeVoice(str,true,rate,token))continue
 if(token!==stamp)return
 if((tr?trClips:clips)[str]&&ctx)try{
 let b=await clip(str,tr);if(token!==stamp)return
 if(ctx.state!=='running')await ctx.resume();if(token!==stamp)return
 await new Promise(ok=>{let a=ctx.createBufferSource(),g=ctx.createGain();a.buffer=b;a.playbackRate.value=rate;g.gain.value=s.voiceVolume/100;a.connect(g);g.connect(masterBus);a.onended=ok;playing=a;a.start()});continue
 }catch{}
 if(token!==stamp)return
 if(!nativeFirst&&await nativeVoice(str,tr,rate,token))continue
 if(token===stamp)notice('Ses yüklenemedi. Bağlantını veya audio klasörünü kontrol et.')
 }
 }finally{if(token===stamp){talking=false;playing=null;volume()}}
}

const en=s=>[s,false],tur=s=>[s,true]
function listen(seq,label='▶',speed=1){let k=library.push(seq)-1;return '<button type=button class="tiny sound" aria-label="Dinle" onclick="speak(library['+k+'],'+speed+')">'+label+'</button>'}
function controls(seq){return '<div class=row>'+listen(seq,'▶ Dinle')+listen(seq,'Yavaş',.78)+btn('Durdur','stopVoice()','tiny')+'</div>'}
function questionSeq(x,auto=false){
 let s=p.settings,a=[]
 if(!auto||s.question!==false){if(x.t===3)a.push(...x.article.map(y=>y[0]));a.push(x.t===1||x.t===0&&x.rev?tur(x.ask):x.ask)}
 if(!auto||s.options!==false)a.push(...x.opts.map(o=>x.t===0&&!x.rev?tur(o):en(o)))
 return a
}
function answerSeq(x){return x.t===0?[C[x.l].w[x.i][0],tur(C[x.l].w[x.i][1])]:x.t===2?[x.ask,x.right]:[x.right]}
function speakAnswer(){if(p.settings.autoVoice)speak(answerSeq(r.q[r.i]),1,true)}
window.speechSynthesis?.getVoices()
document.addEventListener('pointerdown',()=>{if(!ctx||ctx.state!=='running')audio()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopVoice()})

const id=x=>[x.l,x.t,x.i,+!!x.rev].join('-'),count=x=>sum(p.records[id(x)]||[]),validLength=a=>a.q.length===config(a.n).size
function build(l,t,i,rev=false){
 let u=C[l],x={l,t,i,rev},a=u.w[i]
 if(!t){
 let b=+rev,others=shuffle(u.w.filter(w=>w!==a)).sort((w,v)=>+(v[3]===a[3])-(w[3]===a[3]))
 x.ask=a[b];x.right=a[1-b];x.opts=shuffle([a,...others.slice(0,5)].map(w=>w[1-b]))
 }else if(t===1){
 let [e,tr]=u.q[i];x.ask=tr;x.right=e
 let ws=e.replace(/[?.!,]/g,'').split(' ')
 x.opts=shuffle(ws.concat(shuffle(['is','are','the','does','do','was','to','has'].filter(z=>!ws.map(w=>w.toLowerCase()).includes(z))).slice(0,2)))
 }else{
 let [q,right,opts,why,article,evidence]=(t===2?u.t:u.r)[i]
 Object.assign(x,{ask:q,right,opts:shuffle([right,...opts]),why,article,evidence})
 }return x
}
function draw(l,t,num){
 let a=shuffle(range([20,C[l].q.length,10,6][t])).map(i=>{let x={l,t,i};if(!t){let rev=count(x)-count({...x,rev:true});x.rev=rev===0?Math.random()<.5:rev>0}return x})
 a.sort((x,y)=>count(x)-count(y));let selected=[]
 for(let x of a){if(t===3&&selected.some(z=>(z.i>>1)===(x.i>>1)))continue;selected.push(build(l,t,x.i,x.rev));if(selected.length===num)break}
 return selected
}
function passages(ls){let a=shuffle(ls);return a.length===1?draw(a[0],3,2):a.slice(0,2).map(l=>draw(l,3,1)[0])}
function reviewDeck(l){return draw(l,1,10)}
function weakText(l,ids){return [...new Set(ids)].map(i=>'<p>'+C[l].q[i][0]+' • '+C[l].g[i>=30?2:i%2][1]+'</p>').join('')||'Yok'}
const norm=s=>s.toLowerCase().replace(/[.,!?;:’']/g,'').replace(/\s+/g,' ').trim()
function accept(x,s){
 let goal=norm(x.right),a=norm(s)
 if(goal===a)return true
 if(goal==='if i have time i will go'&&a==='i will go if i have time')return true
 if(goal==='if it rains we will stay'&&a==='we will stay if it rains')return true
 if(goal==='i will call if i can'&&a==='if i can i will call')return true
 if(goal==='we are both thirty'&&a==='we both are thirty')return true
 
 let m=goal.match(/ (at (seven|noon|eight|four|nine|ten|home|school|night)|in (the evening|june|antalya)|on (monday|sundays?|tuesday)|after (dinner|breakfast|three)|yesterday|today|now|next year|if she has time|because she works late|before a test|by noon)$/)
 if(m&&a===m[0].trim()+' '+goal.slice(0,-m[0].length))return true
 if(goal.includes('bread and cheese')&&a===goal.replace('bread and cheese','cheese and bread'))return true
 return ['usually','sometimes'].some(w=>goal.includes(' '+w+' ')&&[w+' '+goal.replace(w+' ',''),goal.replace(w+' ','')+' '+w].includes(a))
}
function play(){
 let x=r.q[r.i],done=r.answer!==null
 picked=done&&x.t===1?r.answer.pick.slice():(r.draft||[]).slice();historyUndo=r.undo||[]
 library=[]
 show('play','<header id=hud>'+hud()+'</header><section class="panel card"><div class=stage><img src="'+art[x.t===3?16:10+x.t]+'" alt=""><div><div class=tag>'+unit(x.l)+' • '+T[x.l]+'</div><h3>'+(r.n===-2?'Sürpriz Tekrar':modes[x.t])+'</h3></div></div>'+(x.article?'<article class=story>'+x.article.map(a=>a[0]).join(' ')+listen(x.article.map(a=>a[0]),'Metni dinle')+'</article>':'')+'<h2>'+esc(x.ask)+listen([x.t===1||!x.t&&x.rev?tur(x.ask):x.ask])+'</h2><small>'+['Doğru anlamı seç.','İngilizce cümleyi kur. Sözcüklere dokun veya sürükle. İki sözcük fazla.','En uygun cevabı seç.','Metne göre cevapla.'][x.t]+'</small>'+controls(questionSeq(x))+'<div id=board></div><div id=fb></div></section>',world(r.n<0?level(x.l):r.n)+2,false)
 board();if(done){feedback();speakAnswer()}else speak(questionSeq(x,true),1,true)
}
function board(){
 let x=r.q[r.i],done=!!r.answer
 if(x.t===1){tiles(x,done);$('words').insertAdjacentHTML('afterend','<div class=row>'+x.opts.map((w,i)=>listen([w],(i+1)+' ▷')).join('')+'</div>');return}
 $('board').innerHTML='<div class=answers>'+x.opts.map((o,j)=>'<div class=option><button style="--n:'+j+'" class="'+(done?o===x.right?'good':r.answer.pick===j?'bad':'':'')+'" '+(done?'disabled':'')+' onclick="submitQ('+j+',this)">'+esc(o)+'</button>'+listen([!x.t&&!x.rev?tur(o):o])+'</div>').join('')+'</div>'
}
function pickedText(x,pick){return x.t===1?pick.map(j=>x.opts[j]).join(' '):x.opts[pick]}
function explain(x,pick){
 let u=C[x.l]
 if(!x.t){let [e,t,ipa,pos,a,b]=u.w[x.i];return e+' • '+t+'<p>'+a+listen([a])+'<br>'+b+listen([tur(b)],'TR')+'</p>'}
 if(x.t===1){let g=u.g[x.i>=30?2:x.i%2],a=norm(pickedText(x,pick)).split(' '),b=norm(x.right).split(' '),i=b.findIndex((w,j)=>w!==a[j]);return (accept(x,a.join(' '))?'':i<0?'Fazladan sözcük var. ':('İlk fark '+(i+1)+'. sözcükte. Beklenen “'+b[i]+'”, senin cevabın “'+esc(a[i]||'—')+'”. '))+'<p>'+x.ask+'</p><b>'+g[1]+'</b><p>'+g[2]+'</p>'+u.g[2][2]}
 return x.why+listen([tur(x.why)],'TR')+(x.article?'<blockquote>“'+x.evidence+'” '+listen([x.evidence])+'</blockquote><details><summary>Türkçe çeviriyi göster</summary>'+x.article.map(a=>a[1]).join(' ')+controls(x.article.map(a=>tur(a[1])))+'</details>':'')
}
function feedback(){
 let x=r.q[r.i],{ok,pick}=r.answer
 $('fb').innerHTML='<div class=case><div class=tag style="color:'+(ok?'#73ffad':'#ff9588')+'">'+(ok?'Doğru':'Yanlış')+'</div><h3>'+esc(!x.t?C[x.l].w[x.i][0]:x.right)+'</h3>'+controls(answerSeq(x))+explain(x,pick)+'<div class=row>'+btn(r.i+1===r.q.length?'Sonuçları Gör':'Sonraki Soru','advance()','gold')+'</div></div>'
}
function cover(){show('cover',`<section class=entrance><div class=tag>Altın Kraliçe Şampiyonası</div><h1>Eylem'in İngilizce Kumarhane Macerası</h1><form class=panel onsubmit="join(event)"><label for=name>Oyuncu adı</label><input id=name required maxlength=32 value="Eylem"><button class=gold>Kapıları Aç</button><p>`+btn('İlerlemeyi İçe Aktar',"$('importer').click();return false",'tiny')+'</p><small>42 ders • 7 büyük mücadele • 1 final<br>Altınlar sanaldır. Para yatırılmaz, ödül paraya çevrilemez.</small></form></section>',0,false)}
function detail(n){
 tab=n;let {size,v,each}=config(n),l=lesson(n),normal=n<49&&n%7!==6
 show('detail','<div class=banner style="background-image:var(--a'+(n===49?9:world(n)+2)+')"><div class=tag>'+worlds[world(n)]+' • '+title(n)+'</div><h2>'+(normal?T[l]:n===49?'Altın Kraliçe • A1–A2':'Büyük Mücadele')+'</h2></div><section class=panel>'+badge(rank(n),86)+'<h3>'+state(n)+'</h3>'+cards({'Soru':size,'Doğru':'+'+v,'Yanlış':'−'+v/2,'Hedef':size*v*.6})+'<p>'+each+' kelime • '+each+' cümle • 10 diyalog • 2 okuma</p><p>Her soruyu tamamla. 60 puan bronz, 75 gümüş, 95 altın, 100 kusursuz zafer.</p><div class=row>'+(normal?btn('Derse Gir','study('+l+')','gold'):'')+btn(!allowed(n)?'Önceki bölümü tamamla':p.run?.n===n?'Devam Et':normal?'Ön İzlemeyi Atla ve Başla':'Oyuna Başla','start('+n+')',normal?'':'gold',!allowed(n))+btn('Dünya Haritası','map()')+'</div></section>',world(n)+2)
}
function catalog(){show('catalog','<h2>Ders Dizini</h2>'+C.map((u,l)=>'<div class=case><div class=tag>'+unit(l)+'</div><h3>'+u.name+'</h3>'+u.g[2][0]+'<p>'+btn('Dersi Aç','study('+l+')')+'</p></div>').join(''))}

let hide=false,autoCard=false
function study(l,k,j,auto=false){
 let u=C[l],n=level(l),d=p.study[l]??={mark:{},done:{},seen:{},k:0,j:0}
 k=d.k=k??d.k;j=d.j=j??d.j;save();library=[]
 let h='<div class=tag>'+unit(l)+'</div><h2>'+u.name+'</h2><div class=row>'+['Ders Hedefleri','Kelime Öğrenme','Dil Bilgisi','Örnek Diyalog','Alıştırma'].map((v,i)=>btn(v,'study('+l+','+i+')',i===k?'gold tiny':'tiny')).join('')+'</div><section class=panel>'
 if(!k)h+='<h3>'+u.g[2][0]+'</h3><p>'+u.g[2][2]+'</p><p>Bu dersten sonra “'+u.t[0][0]+'” sorusunu anlayabilecek ve “'+u.t[0][1]+'” gibi bir cevap verebileceksin.</p><div class=story>'+u.w.map(w=>w[0]).join(' • ')+'</div>'+u.g.map(g=>'<p>'+g[1]+'</p>').join('')
 if(k===1){
 let [e,t,ipa,pos,a,b]=u.w[j];d.seen[j]=(d.seen[j]||0)+1;save()
 let weak=range(20).filter(i=>i!==j).sort((a,b)=>(d.mark[a]||0)-(d.mark[b]||0)||(d.seen[a]||0)-(d.seen[b]||0))[0]
 h+='<div class=tag>'+(j+1)+' / 20 • '+pos+'</div><h1 class=word>'+e+listen([e])+'</h1><div>/'+ipa+'/</div><h3>'+(hide?'•••':t+listen([tur(t)],'TR'))+'</h3><article class=story>'+a+listen([a])+'<br><small>'+(hide?'':b+listen([tur(b)],'TR'))+'</small></article>'+controls([e,a])+'<div class=row>'+btn('Önceki','study('+l+',1,'+((j+19)%20)+',true)')+btn('Tekrarla','speak(library['+(library.push([e,e,a])-1)+'])')+btn('Sonraki','study('+l+',1,'+((j+1)%20)+',true)','gold')+'</div><div class=row>'+btn('Biliyorum','mark('+l+','+j+',1)',d.mark[j]===1?'gold':'')+btn('Tekrar lazım','mark('+l+','+j+',-1)',d.mark[j]===-1?'gold':'')+btn('Önce zor kelimeler','study('+l+',1,'+weak+',true)')+'</div>'+btn(hide?'Çeviriyi göster':'Çeviriyi gizle','hide=!hide;study('+l+')','tiny')+btn('Otomatik ses '+(autoCard?'açık':'kapalı'),'autoCard=!autoCard;study('+l+',1,'+j+',true)','tiny')
 }
 if(k===2)h+=u.g.map(([head,formula,note,err,ex],i)=>{
 let ix=i===2?Math.max(0,ex.findIndex(a=>a[0].toLowerCase().split(' ')[0]===err.toLowerCase().split(' ')[0])):0
 let good=ex[ix][0]
 return '<article class=story><h3>'+head+'</h3><b>'+formula+'</b><p>'+note+'</p>'+ex.map(([e,t])=>'<p>'+e+listen([e])+'<br><small>'+t+listen([tur(t)],'TR')+'</small></p>').join('')+'<details><summary>Yaygın hata</summary><del>'+err+'</del> → '+good+'</details><p>Doğru yapıyı seç.</p>'+shuffle([good,err]).map(v=>btn(v,'mini(this,'+(v===good)+','+l+','+i+')')).join('')+'<span hidden>'+listen([good],'Doğru cevabı dinle')+'</span>'+'<strong>'+(d.done[i]?' ✓':'')+'</strong></article>'
 }).join('')
 if(k===3)h+=btn(hide?'Türkçeyi göster':'Türkçeyi gizle','hide=!hide;study('+l+')')+u.d.map((a,i)=>'<article class=story><h3>Konuşma '+(i+1)+'</h3>'+controls(a.map(v=>v[0]))+a.map(([e,t],j)=>'<p class="line line'+j%2+'"><b>'+(j%2?'B':'A')+'</b>　'+e+listen([e])+'<br><small>'+(hide?'':t+listen([tur(t)],'TR'))+'</small></p>').join('')+'</article>').join('')
 if(k===4)h+='<p>Puanını etkilemez. İstediğin kadar dene.</p>'+draw(l,0,5).map(x=>'<article class=story><h3>'+x.ask+listen([x.rev?tur(x.ask):x.ask])+'</h3>'+x.opts.map(o=>btn(o,'mini(this,'+(o===x.right)+','+l+',-1)')+listen([x.rev?o:tur(o)])).join('')+'<strong></strong></article>').join('')
 h+='</section><div class=row>'+(k?btn('Geri','study('+l+','+(k-1)+')'):'')+(k<4?btn('Sonraki Adım','study('+l+','+(k+1)+',undefined,true)','gold'):btn('Yeniden Dene','study('+l+',4)'))+btn(allowed(n)?'Oyuna Başla':'Bölüm kilitli','start('+n+')','gold',!allowed(n))+btn('Ders Dizini','catalog()')+'</div>'
 show('study',h,world(n)+2);stageScene(n)
 if(k===1&&autoCard&&auto)speak([u.w[j][0],u.w[j][4]])
}
function mini(b,ok,l,i){let a=b.closest('article').querySelector('strong');a.textContent=ok?' ✓ Doğru':' Tekrar dene';b.style.borderColor=ok?'#48e99d':'salmon';if(ok&&i>=0){a.previousElementSibling.hidden=false;p.study[l].done[i]=true;save()}clack(ok?780:260)}
function mark(l,j,v){p.study[l].mark[j]=v;study(l,1,j)}
function select(id,labels,all='Tümü',change=''){return '<select id='+id+' onchange="'+change+'">'+[all,...labels].map((s,i)=>'<option value="'+(i-1)+'">'+s+'</option>').join('')+'</select>'}
function room(){show('room','<section class=panel><h2>Alıştırma Odası</h2><p>Altınların ve bölüm puanın değişmez.</p><div class=row>'+select('ls',T.slice(0,range(42).filter(l=>allowed(level(l))).length),'Açık üniteler')+select('tp',types,'Karışık')+btn('Başla','practiceSet()','gold')+btn('Hataları Çalış','bank()')+'</div></section>')}
function practiceSet(){if(p.luck.active)return lucky();let l=+$('ls').value,t=+$('tp').value,ls=l<0?range(42).filter(j=>allowed(level(j))):[l],q=[]
 if(t===3){r=init(-1,passages(ls));return play()}
 for(let y of (t<0?[0,1,2]:[t])){let n=y===t?20:7,chosen=shuffle(ls).slice(0,n);chosen.forEach((j,i)=>{let m=Math.floor(n/chosen.length)+(i<n%chosen.length?1:0);q.push(...draw(j,y,m));if(m>10&&y===2)q.push(...draw(j,y,m-10))})}r=init(-1,shuffle(q));play()}
let mistakes=[]
function bank(){show('bank','<section class=panel><h2>Hata Bankası</h2><div class=row>'+select('ls',T,'Tüm üniteler','listMiss()')+select('tp',types,'Tüm türler','listMiss()')+select('bk',worlds.slice(0,7),'Tüm dünyalar','listMiss()')+select('sort',['En yeni','En sık hata','Henüz öğrenilmedi'],'Önce zayıflar','listMiss()')+btn('Zayıf Konuları Çalış','redo()','gold')+'</div><p>Art arda üç doğru cevaptan sonra soru öğrenilmiş sayılır.</p><div id=miss></div></section>');listMiss()}
function listMiss(){let l=+$('ls').value,t=+$('tp').value;let w=+$('bk').value,s=+$('sort').value;mistakes=Object.values(p.miss).filter(({x,chain})=>(w<0||Math.floor(x.l/6)===w)&&(s!==2||chain<3)&&(l<0||x.l===l)&&(t<0||x.t===t)).sort((a,b)=>s===0?b.wrong.localeCompare(a.wrong):s===1?b.times-a.times:a.chain-b.chain||b.times-a.times);$('miss').innerHTML=mistakes.map(({x,pick,chain,times,wrong})=>'<article class=story><div class=tag>'+unit(x.l)+' • '+types[x.t]+' • '+date(wrong)+'</div><h3>'+esc(x.ask)+'</h3>'+(x.article?x.article.map(a=>a[0]).join(' '):'')+controls(questionSeq(x))+'Yanıtın: '+esc(pickedText(x,pick))+'<br>Doğru: '+esc(x.right)+listen(answerSeq(x))+'<p>Hata: '+times+' • Seri: '+chain+(chain>=3?' ✓ Öğrenildi':'')+'</p><details><summary>Açıklama</summary>'+explain(x,pick)+'</details></article>').join('')||'Kayıt yok.'}
function redo(){if(p.luck.active)return lucky();if(!mistakes.length)return notice('Tekrar edilecek soru yok.');r=init(-1,mistakes.map(({x})=>build(x.l,x.t,x.i,x.rev)));play()}
function stats(){
 let [c,n]=totals(false),[a,b]=totals(true),s=Object.values(p.study),u=priorities(),v=u.filter(x=>x.total).slice(0,3)
 show('stats','<section class=panel><h2>İstatistikler</h2>'+cards({'Süre':Math.floor(p.seconds/60)+' dk','Bölüm':clears()+'/50','Görülen kelime':sum(s.map(d=>Object.keys(d.seen).length))+'/840','Bilinen kelime':sum(s.map(d=>Object.values(d.mark).filter(z=>z===1).length)),'Dil bilgisi':sum(s.map(d=>Object.keys(d.done).length))+'/126','Toplam soru':n+b,'Hata':n+b-a-c,'En uzun seri':p.best,'Şans makinesi':p.luck.log.length})+collection()+'<p>Öncelikli tekrar: '+(v.map(x=>x.topic).join(' • ')||'Henüz veri yok')+'</p>'+table(['Tür','Oyun','Alıştırma'],types.map((t,i)=>[t,...[false,true].map(y=>pct(...totals(y,i)))]))+table(['Bölüm','Doğruluk','Deneme','En iyi'],range(50).map(n=>{let z=u.find(x=>level(x.l)===n),a=p.levels[n];return [z?z.topic:title(n),z?pct(z.total-z.errors,z.total):'—',a?.tries||0,a?.best??'—']}))+'<h3>Sürpriz tekrarlar</h3>'+table(['Ünite','Doğru','Yanlış','Altın','Tarih'],p.luck.log.map(v=>[unit(v.l),v.c,v.b,v.adjustment,date(v.at)]))+btn('Raporu İndir','report()')+extraStats()+'</section>')
}
function awards(){show('awards','<h2>Başarımlar</h2>'+collection()+'<section class="grid panel">'+honors()+moreAwards()+'</section>'+(p.cert?btn('Belgeyi Aç','cert()','gold'):''))}
function cert(){if(!p.cert)return;show('cert','<section class="panel cert"><img class=trophy src=crown.png><h2>Altın Kraliçe Şampiyonu</h2><h1>'+esc(p.cert.name)+'</h1><p>A1–A2 İngilizce macerasının 50 bölümünü tamamladı.</p><h3>'+date(p.cert.date)+' • '+p.cert.score+' puan</h3>'+collection()+cards({'Doğru':totals(false)[0],'Tamamlanan':p.history.length,'Altın':fmt(p.coins),'Kusursuz':perfect()})+'<p>Oyun başarı belgesidir. Resmî CEFR yeterlik belgesi değildir.</p>'+btn('Yazdır','print()')+'</section>',9);celebrate(8)}

function moreAwards(){return [[0,'İlk doğru cevap',totals(false)[0]>0],[2,'Arka arkaya beş doğru',p.best>=5],[7,'Tam puan',perfect()>0],[12,'Hatayı öğrendin',Object.values(p.miss).some(m=>m.chain>=3)],...worlds.slice(0,7).map((w,i)=>[10,w,passed(i*7+6)]),[8,'Altın Kraliçe Şampiyonu',passed(49)]].map(([i,t,b])=>'<div class=entry>'+icon(b?i:13,65)+'<br>'+t+'<br><small>'+(b?'Kazanıldı':'Kilitli')+'</small></div>').join('')}
function summary(){
 let u=p.luck,units=priorities().map(a=>({...a,weaknesses:Object.keys(a.misses||{}).map(i=>({answer:C[a.l].q[i][0],rule:C[a.l].g[i>=30?2:i%2][1],errors:a.misses[i]})),accuracy:pct(a.c||0,(a.c||0)+(a.b||0))}))
 let c=sum(units.map(x=>x.c||0)),b=sum(units.map(x=>x.b||0))
 return {medals:Object.fromEntries(names.map((v,i)=>[v,medalCounts()[i]])),officialLevels:range(50).map(n=>({name:title(n),medal:names[rank(n)],attempts:p.levels[n]?.tries||0,best:p.levels[n]?.best??null})),surpriseReview:{events:u.events,completed:u.log.length,spins:u.spins,correct:c,incorrect:b,accuracy:pct(c,c+b),longest:Math.max(...units.map(x=>x.best||0)),netCoins:100*(c-b),priorities:units.filter(a=>passed(level(a.l))).slice(0,5).map(a=>a.unit+' '+a.topic),units,history:u.log}}
}
function report(){download({...summary(),player:p.name,seconds:p.seconds,history:p.history,levels:p.levels,study:p.study,items:Object.entries(p.records).map(([k,s])=>{let [l,t,i]=k.split('-').map(Number),u=C[l];return {id:k,unit:unit(l),type:types[t],item:[u.w,u.q,u.t,u.r][t][i],official:{correct:s[0],errors:s[1]},practice:{correct:s[2],errors:s[3]},mistake:p.miss[k]}})},'Egitmen_Raporu.json')}
function extraStats(){
 let a=summary().surpriseReview
 let weak=(t,n)=>Object.values(p.miss).filter(m=>m.x.t===t).sort((x,y)=>y.times-x.times).slice(0,n).map(({x,times})=>[unit(x.l),x.t===1?x.right+' • '+C[x.l].g[x.i>=30?2:x.i%2][1]:C[x.l].w[x.i][0],times,pct(count(x)-times,count(x))])
 return btn('Yazdır / PDF','window.print()')+btn('Ders Dizini','catalog()')+table(['Dünya','Bölüm','Oyun','Alıştırma','Kelime'],books.map((b,w)=>[worlds[w],range(7).filter(i=>passed(w*7+i)).length+'/7',pct(...totals(false,-1,w)),pct(...totals(true,-1,w)),sum(range(6).map(j=>range(20).filter(i=>[0,1].some(rev=>count({l:6*w+j,t:0,i,rev}))).length))+'/120']))+'<h3>Öncelikli kelimeler</h3>'+table(['Ünite','Kelime','Hata','Doğruluk'],weak(0,20))+'<h3>Öncelikli yapılar</h3>'+table(['Ünite','Örnek','Hata','Doğruluk'],weak(1,10))+'<h3>Şans makinesi</h3>'+cards({'Etkinlik':a.events,'Tamamlanan':a.completed,'Doğru':a.correct,'Yanlış':a.incorrect,'Doğruluk':a.accuracy,'En uzun seri':a.longest,'Net altın':signed(a.netCoins)})+'<p>'+a.priorities.join(' • ')+'</p>'+table(['Ders','Çekiliş','Son tekrar','Doğru / Toplam','Doğruluk','Hatalar'],a.units.sort((x,y)=>x.l-y.l).map(x=>[x.topic,x.count||0,x.at?date(x.at):'—',(x.c||0)+' / '+((x.c||0)+(x.b||0)),x.accuracy,x.weaknesses.map(y=>y.answer+' × '+y.errors+'<br>'+y.rule).join('<br>')||'—']))+'<h3>Bölüm kayıtları</h3>'+table(['Bölüm','Madalya','Durum','Deneme','En iyi','Son','Altın'],range(50).map(n=>{let s=p.levels[n]||{};return [title(n),badge(rank(n),34)+names[rank(n)],state(n),s.tries||0,s.best??'—',s.recent??'—',s.high??'—']}))+'<h3>Puan geçmişi</h3>'+table(['Tarih','Bölüm','Puan','Doğruluk','Tekrar altını'],p.history.slice().reverse().map(s=>[date(s.at),title(s.n),s.s,pct(s.c,s.c+s.b),signed(s.reviewCoins||0)]))
}

function settings(){
 if(view!=='settings')back=view
 let s=p.settings
 show('settings','<section class=panel><h2>Ayarlar</h2>'+Object.entries({master:'Ana ses',music:'Müzik',effects:'Efektler',voiceVolume:'Konuşma',size:'Yazı boyutu'}).map(([k,v])=>'<label>'+v+' <input type=range min='+(k==='size'?80:0)+' max='+(k==='size'?145:100)+' value='+s[k]+' oninput="p.settings.'+k+'=+this.value;this.nextElementSibling.value=this.value;apply();save()"><output>'+s[k]+'</output></label>').join('')+Object.entries({mute:'Sessiz',motion:'Hareketi azalt',question:'Soruyu otomatik oku',options:'Seçenekleri otomatik oku',autoVoice:'Doğru cevabı otomatik oku',tr:'Türkçeyi otomatik oku',forcePack:'Türkçe için her zaman yedek sesi kullan'}).map(([k,v])=>'<label><input type=checkbox '+(s[k]?'checked':'')+' onchange="p.settings.'+k+'=this.checked;stopVoice();apply();save();settings()">'+v+'</label>').join('')+'<p>İngilizce kayıtlar ve Türkçe yedek sesler oyuna dahildir. Türkçe için önce cihazın Türkçe sesi kullanılır. Yedek ses yapaydır ve bazı sesleri farklı telaffuz edebilir.</p><p>Türkçe ses • <b>'+(s.forcePack?'Yedek ses':esc(findVoice(true)?.name||'Yedek ses'))+'</b></p><div class=row>'+listen(['Hello, Eylem. Welcome to your English course.'],'İngilizceyi Dene')+listen([tur('Merhaba Eylem. İngilizce dersine hoş geldin.')],'Türkçeyi Dene')+btn('Durdur','stopVoice()')+'</div><div class=row>'+btn('Tam Ekran','full()')+btn('Ana Ekrana Ekle','installGuide()')+btn('Geri',back==='play'&&r?'play()':'lobby()','gold')+'</div>'+tools()+btn('Tüm İlerlemeyi Sıfırla','resetAll()','tiny')+'</section>')
}
function installGuide(){alert('Önce siteyi tarayıcıda aç.\n\niPhone / iPad: Safari → Paylaş → Ana Ekrana Ekle.\nAndroid: Chrome → ⋮ → Ana ekrana ekle.\n\nKayıtlar bu tarayıcıya aittir. Cihaz değiştirirken önce dışa aktar.')}
function resetAll(){if(confirm('Tüm ilerlemen ve madalyaların silinsin mi?')){stopVoice();localStorage.removeItem(key);p=r=null;cover()}}
function check(o){
 if(o?.queen!==1||typeof o.name!=='string'||!o.study||!o.settings||!o.luck||!Array.isArray(o.history)||!o.miss||!o.records||!o.levels)throw Error()
 if(JSON.stringify(o).match(/[<>]/))throw Error()
 for(let a of [o.run,o.luck.active?.run])if(a&&(!Array.isArray(a.q)||!a.q[a.i]||!a.q.every(x=>C[x.l]&&Array.isArray(x.opts)&&typeof x.right==='string')||a.n!==-2&&!validLength(a)))throw Error()
 for(let k of ['question','options','tr'])o.settings[k]??=true
 return upgrade(o)
}
$('importer').onchange=async e=>{try{let o=check(JSON.parse(await e.target.files[0].text()));if(p&&!confirm('Mevcut ilerleme bu kayıtla değiştirilsin mi?'))return;p=o;save();lobby();notice('Kayıt yüklendi.')}catch{alert('Geçersiz kayıt. Altın Kraliçe oyunundan alınmış bir JSON dosyası seç.')}finally{e.target.value=''}}
try{if(p)p=check(p)}catch{p=null}
if(p)lobby();else cover()
