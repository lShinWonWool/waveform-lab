"use strict";
const $=id=>document.getElementById(id),val=id=>$(id).value,put=(id,s)=>$(id).innerHTML=s,
fmt=a=>Number(a.toPrecision(7)),sets=[[[100,10],[100,50]],[[70,.5],[100,10]],[[100,10],[50,60]]]
let x,F,idx,stage,model,y,target,tab,offset,uno=false
function safe(fn){return async()=>{put('error','');try{await fn()}catch(e){$('error').textContent=e.message}}}
function reset(){
 model=y=null;tab=offset=0;$('result').hidden=true;put('error','');render()
}
function page(k){
 stage=k;['observe','goal','designBox'].forEach((id,i)=>$(id).hidden=i!==k)
 put('step',['01　/　원본 관찰','02　/　목표 설정','03　/　필터 설계'][k])
 put('title',['어떤 성분을 남길까?','경계와 허용 오차','설계 파라미터'][k]);reset()
}
function loadSignal(){
 idx=$('example').selectedIndex;$('files').hidden=idx!==3
 $('start').disabled=idx===3
 if(idx===3){x=null;put('meta','파일을 선택하고 읽기를 누르세요.')}
 else{
 F=250;x=Array.from({length:2500},(_,i)=>sets[idx].reduce((r,[a,f])=>r+a*sin(T*f*i/F),0))
 }
 page(0)
}
$('example').onchange=loadSignal
$('files').oninput=loadSignal
$('read').onclick=safe(async()=>{
 let f=$('file').files[0];check(f&&f.size<=5000000,"5 MB 이하의 CSV 파일을 선택하세요.")
 let raw=await f.text();if(idx!==3||f!==$('file').files[0])return
 let data=csv(raw,val('col'),val('time'),+val('unit'),val('rate'));x=data.x;F=data.fs;$('start').disabled=false;page(0)
})
$('start').onclick=()=>page(1)
$('back').onclick=()=>page(1)
$('kind').onchange=()=>{
 put('hint',({LP:'0부터 보존 경계까지 살리고 저지 경계 이상을 줄입니다.',HP:'보존 경계 이상을 살리고 0부터 저지 경계까지 줄입니다.',BP:'각 칸에 하한,상한을 입력하세요. 보존 구간 바깥 양쪽에 저지 경계를 둡니다.',N:'보존 구간은 하한,상한으로 입력하고 그 밖의 제거 주파수 한 개를 지정하세요.'})[val('kind')])
 $('pass').value=$('stopHz').value=''
}
$('kind').onchange()
$('sample').onclick=()=>{
 let [p,w]=({LP:[30,50],HP:[20,8],BP:['10,40','5,60'],N:['1,30',50]})[val('kind')]
 $('pass').value=p;$('stopHz').value=w;$('loss').value=.5;$('reject').value=30
}
function list(id){let a=val(id).split(',').map(num);check(a.every((v,i)=>v>0&&v<F/2&&(!i||v>a[i-1])),"경계는 0과 Fs/2 사이에서 오름차순으로 입력하세요.");return a}
$('next').onclick=safe(()=>{
 let k=val('kind'),p=list('pass'),w=list('stopHz'),g=num(val('loss')),r=num(val('reject'))
 check(g>=.001&&g<r&&r<=120,"0.001 ≤ 허용 손실 < 최소 감쇠 ≤ 120 dB")
 check(p.length===(['BP','N'].includes(k)?2:1)&&w.length===(k==='BP'?2:1)&&({LP:p[0]<w[0],HP:p[0]>w[0],BP:w[0]<p[0]&&w[1]>p[1],N:w[0]<p[0]||w[0]>p[1]})[k],"보존과 저지 경계의 개수 및 순서를 확인하세요.")
 let pass=k==='LP'?[[0,p[0]]]:k==='HP'?[[p[0],F/2]]:[p],stop=k==='N'?[[w[0],w[0]]]:k==='LP'?[[w[0],F/2]]:k==='HP'?[[0,w[0]]]:[[0,w[0]],[w[1],F/2]]
 target={k,p,w,g,r,pass,stop}
 put('summary','보존 '+pass.map(a=>a.map(fmt).join('–')).join(', ')+' Hz · 손실 ≤ '+g+' dB<br>저지 '+stop.map(a=>a.map(fmt).join('–')).join(', ')+' Hz · 감쇠 ≥ '+r+' dB')
 page(2);$('type').value=k;$('type').onchange()
})
$('type').onchange=()=>{
 let k=val('type'),notch=k==='N'
 $('quality').hidden=!notch;$('butter').hidden=notch
 put('cutLabel',notch?'중심 Hz':k==='BP'?'차단 Hz (하,상)':'차단 Hz')
 $('n').value=2;$('cut').value=k===target.k?(notch?target.w:target.p):'';reset()
}
$('auto').onclick=safe(()=>{
 let {k,p,w,g,r}=target;check(k===val('type'),"목표 대역 형태와 일치하는 필터를 선택하세요.")
 let [n,e]=order(F,k,p,w,g,r);reset();$('n').value=n;$('cut').value=e;check(n<=16,"필요 차수가 16을 넘습니다. 목표를 완화하세요.")
})
$('designBox').oninput=reset
$('apply').onclick=safe(()=>{
 reset()
 let mode=val('type'),count=mode==='N'?2:num(val('n')),edges=list('cut'),Q=mode==='N'?num(val('q')):0
 let s=design(F,mode,count,edges,Q),{pass,stop,g,r}=target
 // Butterworth extrema occur at interval endpoints or the BP peak. Include notch null.
 let center=mode==='BP'?F/PI*atan(sqrt(tan(PI*edges[0]/F)*tan(PI*edges[1]/F))):edges[0]
 let rows='',ok=true
 for(let [bands,isPass] of [[pass,true],[stop,false]])for(let [a,b] of bands){
 let points=[...new Set([a,b,...(center>a&&center<b?[center]:[])])]
 for(let f of points){
 let d=mode==='N'&&f===center?-Infinity:gain(s,f,F)
 let good=isPass?d>=-g-1e-7:d<=-r+1e-7;ok&&=good
 rows+='<div class=row><span>'+(isPass?'보존 ':'저지 ')+fmt(f)+' Hz</span><span class='+(good?'ok':'fail')+'>'+(d===-Infinity?'−∞':d.toFixed(5))+' dB '+(good?'✓':'✕')+'</span></div>'
 }}
 y=run(s,x);model={mode,count,edges,Q,s};$('result').hidden=false
 put('result','<b class='+(ok?'ok':'fail')+'>'+(ok?'목표 통과':'목표 미달')+'</b>　'+(mode==='BP'?count*2:count)+'차 · SOS '+s.length+'개<br>'+edges.map(fmt).join(', ')+' Hz'+rows+'<small>이론 응답 · 경계 및 내부 극값 포함<br>판정 여유 10⁻⁷ dB · −∞는 이론상 0</small><hr><button onclick="show(2)">응답 확인</button> <button onclick="show(3)">코드 보기</button>')
 render()
})
function show(i){tab=i;render()}
function render(){
 put('tabs','');put('charts','');if(!x)return
 put('meta',fmt(F)+' Hz　 /　'+x.length.toLocaleString()+' 표본　 /　나이퀴스트 '+fmt(F/2)+' Hz')
 put('tabs',(model?['시간','주파수','응답','코드']:['원본 관찰','주파수']).map((t,i)=>'<button class="'+(i===tab?'go':'')+'" onclick="show('+i+')">'+t+'</button>').join('')+(model?'<small>┄ 원본　<span class=ink>━ 적용 후</span></small>':''))
 if(tab===3)return code()
 if(tab===0){
 let N=Math.min(x.length,Math.max(16,Math.min(4000,Math.round(.25*F)+1))),a=offset
 let z=[x,...(y?[y]:[])].map(v=>v.slice(a,a+N))
 let m=Math.max(...z.flat().map(Math.abs))||1
 plot(y?'동일 구간 · 적용 전후':'원본 시간 파형',z,-m*1.1,m*1.1,a*1000/F,(a+N-1)*1000/F,'ms',y?320:195)
 $('charts').lastChild.insertAdjacentHTML('beforeend','<label>시작 '+fmt(a*1000/F)+' ms<input aria-label="시간 이동" type=range min=0 max='+(x.length-N)+' value='+a+' onchange="offset=+this.value;render()"><button onclick="offset=0;render()">처음</button></label>'+(y?'<p>초기 상태 0 · 첫 표본부터 과도 응답 포함 · 순방향 1회, 주파수별 지연 보정 없음. 슬라이더로 후반부와 비교하세요.</p>':''))
 }
 if(tab===1||(!model&&tab===0)){
 let z=[x,...(y?[y]:[])].map(fft),m=Math.max(...z.map(v=>Math.max(...v)))||1
 plot('주파수 성분 · 단측 진폭',z,0,m*1.2,0,F/2,'Hz',tab?330:175)
 let peaks=v=>v.map((a,i)=>[a,i]).filter(([a,i])=>a>m*.01&&a>=(v[i-1]??0)&&a>=(v[i+1]??0)).sort((a,b)=>b[0]-a[0]).slice(0,3).map(([a,i])=>fmt(i*F/(2*v.length-2))+' Hz × '+fmt(a)).join('　')||'공통 최댓값의 1% 이하'
 $('charts').lastChild.insertAdjacentHTML('beforeend','<p>'+z.map((v,i)=>(i?'적용 후':'원본')+' 상위 봉우리　'+peaks(v)).join('<br>')+'</p><p>전체 '+x.length+'점 직사각 창 · '+(2*z[0].length-2)+'점 FFT (필요 시 영 채움) · |X|/표본 수, DC와 나이퀴스트 외 ×2. 과도와 누설로 실제 성분과 차이가 날 수 있습니다.</p>')
 }
 if(tab===2){
 let min=-Math.max(60,target.r+10)
 plot('필터 주파수 응답 · dB',[Array.from({length:4097},(_,i)=>Math.max(min,gain(model.s,i*F/8192,F)))],min,3,0,F/2,'Hz',350,true)
 $('charts').lastChild.insertAdjacentHTML('beforeend','<p>초록은 보존 허용 영역, 주황은 저지 허용 영역입니다. 좁은 노치는 표시 간격보다 작을 수 있습니다.</p><label>주파수 Hz<input id=probe value='+target.w[0]+'><b id=db></b></label>')
 $('probe').oninput=()=>{let f=+val('probe');put('db',val('probe')&&f>=0&&f<=F/2?(model.mode==='N'&&f===model.edges[0]?'-∞':gain(model.s,f,F).toFixed(6))+' dB':'범위 확인')};$('probe').oninput()
 }
}

