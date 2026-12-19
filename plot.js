function plot(title,series,min,max,left,right,unit,height,mask=false){
 $('charts').insertAdjacentHTML('beforeend','<article><div class=row><b>'+title+'</b><small>'+unit+'</small></div><canvas style="height:'+height+'px"></canvas></article>')
 let el=$('charts').lastChild.querySelector('canvas'),W=el.clientWidth,H=height,c=el.getContext('2d')
 el.width=W*2;el.height=H*2;c.scale(2,2)
 let X=f=>68+(W-96)*(f-left)/(right-left),Y=v=>12+(H-40)*(max-v)/(max-min)
 if(mask){
 for(let [bands,lo,hi,color] of [[target.pass,-target.g,0,'#a6e6cd'],[target.stop,min,-target.r,'#ffe2c3']]){
 c.fillStyle=color;for(let [a,b] of bands)c.fillRect(X(a),Y(hi),Math.max(2,X(b)-X(a)),Math.max(2,Y(lo)-Y(hi)))
 }}
 c.font='11px sans-serif';c.fillStyle='#64687b';c.strokeStyle='#e0e3eb'
 for(let i=0;i<=4;i++){
 let f=left+(right-left)*i/4,v=min+(max-min)*i/4
 c.textAlign='right';c.fillText(+v.toPrecision(4),60,Y(v)+4)
 c.textAlign='center';c.fillText(+f.toPrecision(6),X(f),H-6)
 c.beginPath();c.moveTo(X(f),Y(min));c.lineTo(X(f),Y(max));c.moveTo(X(left),Y(v));c.lineTo(X(right),Y(v));c.stroke()
 }
 series.forEach((a,i)=>{
 let raw=series.length===2&&!i
 c.strokeStyle=raw?'#968bc6':'#5144b1';c.lineWidth=raw?1.4:1.9;c.setLineDash(raw?[5,3]:[]);c.beginPath()
 a.forEach((v,j)=>c.lineTo(X(left+j*(right-left)/(a.length-1)),Y(v)));c.stroke()
 })
}
function code(){
 put('charts','<article><button id=py>Python · SciPy</button> <button id=ino>Arduino Uno R3</button><h3>'+(uno?'Arduino Uno R3':'Python')+'</h3><p>'+(uno?'합성 전용 · 센서 연결 없음 · CSV는 Fs/25와 Fs/5 대체 신호. 실물 보드 미검증. float32 극 안정성만 확인하며 반올림으로 노치 깊이와 이득이 달라질 수 있습니다. 115200 baud · 최대 20행/초 · 표본 번호, 출력, 누적 초과 횟수. 송신 공간 부족 시 출력 생략, 기한 초과 시 재동기화.':'NumPy와 SciPy 필요 · 실행 폴더의 filtered.csv에 저장합니다. 원본 표본이 코드에 포함되므로 복사 및 공유에 주의하세요.')+'</p><textarea readonly aria-label="생성 코드"></textarea><button id=copy>복사</button> <button id=save>다운로드</button></article>')
 $('py').onclick=()=>{uno=false;code()};$('ino').onclick=()=>{uno=true;code()}
 let box=document.querySelector('textarea')
 try{box.value=generate(uno)}catch(e){box.value=e.message;$('copy').disabled=$('save').disabled=true;return}
 $('copy').onclick=async()=>{try{await navigator.clipboard.writeText(box.value);put('copy','복사 완료')}catch{box.select();put('copy','Ctrl/Cmd + C로 복사')}}
 $('save').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([box.value],{type:'text/plain'}));a.download=uno?'WaveLab.ino':'wave_lab.py';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
}
window.onresize=()=>{if(tab!==3)render()}
loadSignal()
