function generate(uno){
 const {s,mode,edges,count,Q}=model
 let desc=mode==='N'?'Notch Q='+Q:'Butterworth '+mode+' order='+count*(mode==='BP'?2:1)
 desc+=' Hz='+edges.join(',')+' Fs='+F
 if(!uno)return `# ${desc}
# Forward only, zero initial conditions. Input samples included locally.
import numpy as np
from scipy.signal import sosfilt
fs = ${F}
sos = np.array(${JSON.stringify(s)},dtype=float)
x = np.array(${JSON.stringify(x)},dtype=float)
y, final_state = sosfilt(sos, x, zi=np.zeros((len(sos),2)))
np.savetxt("filtered.csv", np.column_stack((np.arange(len(x))/fs,x,y)),delimiter=",",header="seconds,input,output",comments="")
`
 let rounded=s.map(row=>row.map(Math.fround)),period=Math.round(1e6/F)
 check(stable(rounded)&&rounded.every(r=>r.every(Number.isFinite)),"float32에서 계수가 불안정해 Uno 출력을 제한합니다.")
 check(F>=1&&F<=500&&Math.abs(period*F-1e6)<1e-6,"Uno 예제는 정수 µs 주기와 1 ~ 500 Hz만 지원합니다.")
 let waves=idx===3?[[100,F/25],[100,F/5]]:sets[idx]
 return `// ${desc}
// Uno R3 synthetic demo only. No sensors. Hardware timing unverified.
// float32 changes gain and notch depth. Reset to clear state.
// CSV designs use replacement test tones. Output at most 20 lines/s.
// 115200 8N1, skip busy UART. Overrun pauses the sample sequence.
#include <Arduino.h>
const uint32_t periodUs=${period}UL;
const float sos[][6]={${rounded.map(r=>'{'+r.map(a=>a.toExponential(9)+'f').join(',')+'}').join(',\n')}};
float z[${s.length}][2]={};
uint32_t due, sampleNo=0, overruns=0;
void setup(){Serial.begin(115200);due=micros();}
void loop(){
 uint32_t now=micros();
 if((int32_t)(now-due)<0)return;
 due+=periodUs;
 if((int32_t)(now-due)>=0){++overruns;due=now+periodUs;}
 float t=(sampleNo%${idx===3?25:2500}UL)/${F.toExponential(9)}f;
 float y=${waves.map(([a,f])=>a+'.0f*sinf(6.283185307f*'+f.toExponential(9)+'f*t)').join('+')};
 for(byte i=0;i<${s.length};++i){
  const float *b=sos[i];
  float out=b[0]*y+z[i][0];
  z[i][0]=b[1]*y-b[4]*out+z[i][1];
  z[i][1]=b[2]*y-b[5]*out;
  y=out;
 }
 if(sampleNo%${Math.ceil(F/20)}UL==0 && Serial.availableForWrite()>=48){
  Serial.print(sampleNo);Serial.print(',');Serial.print(y,5);
  Serial.print(',');Serial.println(overruns);
 }
 ++sampleNo;
}
`
}
