"use strict";
const {sin,cos,tan,atan,PI,sqrt,hypot,log10,ceil}=Math,T=2*PI;
function check(ok,msg="입력값과 범위를 확인하세요."){if(!ok)throw Error(msg)}
function num(v){
 check(/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(String(v).trim())&&Number.isFinite(+v),"빈칸이나 숫자가 아닌 값이 있습니다.")
 return +v
}
function csv(raw,col,time,unit,rate){
 let lines=raw.replace(/\r\n?/g,"\n").replace(/\n$/,"").split("\n"),head=lines.shift().split(",").map(x=>x.trim())
 check(head.every(Boolean)&&new Set(head).size===head.length&&!raw.includes('"'),"고유한 열 이름과 따옴표 없는 단순 CSV가 필요합니다.")
 let i=head.indexOf(col.trim()),j=head.indexOf(time.trim()),prev,dt
 check(i>=0&&(!time.trim()||j>=0&&j!==i),"열 이름을 확인하세요.")
 check(lines.length>=16&&lines.length<=65536,"16 ~ 65,536개 표본만 지원합니다.")
 let x=lines.map((line,k)=>{
 let row=line.split(",");check(row.length===head.length&&row.every(a=>a.trim()),(k+2)+"행에 누락된 값이 있습니다.")
 if(j>=0){let t=num(row[j])*unit
 if(k===1)dt=t-prev
 if(k)check(t>prev&&Math.abs(t-prev-dt)<=dt*1e-5,"시간이 중복되거나 간격이 일정하지 않습니다.")
 prev=t}
 let v=num(row[i]);check(Math.abs(v)<=1e10,"신호 절댓값 한도는 10¹⁰입니다.");return v})
 let fs=j>=0?1/dt:num(rate);check(fs>=1&&fs<=1e6,"Fs 범위는 1 ~ 10⁶ Hz입니다.");return {x,fs}
}
function gain(s,f,F){
 let w=T*f/F
 function mag(a,b,c){return hypot((a+c)*cos(w)+b,(a-c)*(f===F/2?0:sin(w)))}
 return s.reduce((r,[a,b,c,d,e,g])=>r+20*log10(mag(a,b,c)/mag(d,e,g)),0)
}
function stable(s){return s.every(([,,,a,b,c])=>Math.abs(c)<1&&1+c>Math.abs(b))}
function design(F,type,n,edges,Q){
 let [l,h]=edges,bp=type==="BP",hp=type==="HP"
 check(edges.every(f=>f>0&&f<F/2)&&edges.length===(bp?2:1)&&(!bp||l<h),"차단 주파수는 0과 Fs/2 사이에서 오름차순으로 입력하세요.")
 if(type==="N"){
 check(Q>=1&&Q<=500,"Q 범위는 1 ~ 500입니다.")
 let b=tan(PI*l/F/Q),a=1/(1+b),c=-2*a*cos(T*l/F)
 let rows=[[a,c,a,1,c,(1-b)*a]];check(stable(rows),"노치가 수치적으로 불안정합니다.");return rows
 }
 check(Number.isInteger(n)&&n>=1&&n<=16,"원형 차수는 1 ~ 16의 정수여야 합니다.")
 let L=tan(PI*l/F),H=tan(PI*h/F),s=[]
 // Analog prototype poles, band transformation, then bilinear transform.
 function add(x,y,single=false){
 let d=(1-x)**2+y*y,u=(1-x*x-y*y)/d,v=2*y/d
 let a=single?-u:-2*u,b=single?0:u*u+v*v
 let k=bp?1:((1+(hp?-a:a)+b)/(single?2:4))
 s.push([k,bp?0:(hp?-1:1)*(single?1:2)*k,bp?-k:single?0:k,1,a,b])
 }
 for(let i=0;i<n;i++){
 let t=PI*(2*i+1)/(2*n),x=-sin(t),y=cos(t)
 if(!bp){if(2*i+1<=n)add(x*L,y*L,2*i+1===n);continue}
 x*=(H-L)/2;y*=(H-L)/2
 let a=x*x-y*y-L*H,b=2*x*y,r=hypot(a,b),u=sqrt(Math.max(0,(r+a)/2)),v=Math.sign(b)*sqrt(Math.max(0,(r-a)/2))
 if(2*i+1===n){
 if(a>=0){let p=(1+x+u)/(1-x-u),q=(1+x-u)/(1-x+u);s.push([1,0,-1,1,-p-q,p*q])}
 else add(x,sqrt(-a))
 }else if(y>0){add(x+u,y+v);add(x-u,y-v)}
 }
 if(bp){
 let k=10**(-gain(s,atan(sqrt(L*H))*F/PI,F)/20/n)
 for(let z of s){z[0]=k;z[2]=-k}
 }
 s.reverse();check(stable(s),"수치적으로 불안정합니다.");return s
}
function order(F,type,p,w,g,r){
 let warp=f=>tan(PI*f/F),[a,b]=p.map(warp),[c,d]=w.map(warp),bp=type==="BP",hp=type==="HP"
 let ratio=bp?Math.min(...[c,d].map(z=>Math.abs((z*z-a*b)/(z*(b-a))))):hp?a/c:c/a
 let e=10**(g/10)-1,n=ceil(log10((10**(r/10)-1)/e)/(2*log10(ratio))),k=e**(-.5/n),B=(b-a)*k
 return [n,(bp?[-1,1].map(i=>(sqrt(B*B+4*a*b)+i*B)/2):[hp?a/k:a*k]).map(t=>atan(t)*F/PI)]
}
function run(s,x){
 let y=x.slice()
 for(let [a,b,c,,d,e] of s){
 let u=0,v=0
 y=y.map(t=>{let o=a*t+u;u=b*t-d*o+v;v=c*t-e*o;return o})
 }
 check(y.every(Number.isFinite));return y
}
function fft(x){
 // 2500 = 2² × 5⁴. Preserve the exact frequency grid of the lessons.
 if(x.length===2500){
  function mixed(v){
   let n=v.length
   if(n===1)return [[v[0],0]]
   let r=n%2?5:2,m=n/r,parts=Array.from({length:r},(_,j)=>mixed(v.filter((_,i)=>i%r===j)))
   return v.map((_,k)=>{
    let a=0,b=0
    for(let j=0;j<r;j++){
     let [u,w]=parts[j][k%m],t=-T*j*k/n
     a+=u*cos(t)-w*sin(t);b+=u*sin(t)+w*cos(t)
    }
    return [a,b]
   })
  }
  return mixed(x).slice(0,1251).map(([a,b],i)=>hypot(a,b)/2500*(i&&i<1250?2:1))
 }
 let N=2**ceil(Math.log2(x.length)),a=new Float64Array(N),b=new Float64Array(N);a.set(x)
 for(let i=1,j=0;i<N;i++){
 let k=N>>1;while(j&k){j^=k;k>>=1}j^=k
 if(i<j)[a[i],a[j]]=[a[j],a[i]]
 }
 for(let m=2;m<=N;m*=2)for(let i=0;i<N;i+=m)for(let j=0;j<m/2;j++){
 let p=i+j,q=p+m/2,t=-T*j/m,u=a[q]*cos(t)-b[q]*sin(t),v=a[q]*sin(t)+b[q]*cos(t)
 a[q]=a[p]-u;b[q]=b[p]-v;a[p]+=u;b[p]+=v
 }
 return Array.from(a.slice(0,N/2+1),(v,i)=>hypot(v,b[i])/x.length*(i&&i<N/2?2:1))
}
