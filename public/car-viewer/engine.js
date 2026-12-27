// 배기 파동 모델로 엔진 소리를 실시간 계산한다. 실린더 폭발이 배기관과 머플러를 지나 배기구로 나오는 과정을 엔진 형식별로 따라간다
const CARS=[
{id:"halcyon",n:16,ang:[0,45,90,135,180,225,270,315,360,405,450,495,540,585,630,675],bank:[0,1,1,0,0,1,1,0,1,0,0,1,1,0,0,1],len:[.52,.60,.70,.55,.46,.74,.63,.50,.58,.66,.49,.71,.75,.53,.61,.68],pipeR:1.9,colL:2.4,tailL:.95,mufA:6.,mufL:.62,mufLP:1900,steep:.8,idle:750,red:6750,up:19000,down:3600,fr:.18,crankv:190,cyl0:.13,noise:.30,intake:.35,mech:.30,turbo:1.0,whine:.05,whineOrd:24,pop:.05,sat:.9,mode:[95,240,620,1450],cross:.22},
{id:"torrent",n:8,ang:[0,90,180,270,360,450,540,630],bank:[0,1,0,1,1,0,1,0],len:[.78,.86,.70,.92,.81,.74,.88,.67],pipeR:1.7,colL:2.9,tailL:1.0,mufA:4.2,mufL:.60,mufLP:2300,steep:1.1,idle:620,red:6600,up:14000,down:3300,fr:.2,crankv:210,cyl0:.15,noise:.24,intake:.38,mech:.34,turbo:0,whine:.02,whineOrd:21,pop:.085,sat:1.15,mode:[85,210,540,1300],cross:.10},
{id:"uxr01",n:10,ang:[0,72,144,216,288,360,432,504,576,648],bank:[0,1,0,1,0,1,0,1,0,1],len:[.44,.45,.43,.46,.44,.45,.43,.46,.445,.44],pipeR:2.1,colL:.95,tailL:0,mufA:0,mufL:0,mufLP:9000,steep:1.6,idle:3800,red:13000,up:52000,down:19000,fr:.16,crankv:420,cyl0:.16,noise:.10,intake:.6,mech:.35,turbo:0,whine:.09,whineOrd:17,pop:.10,sat:1.5,mode:[160,420,980,2300],cross:.0},
{id:"nocturne",n:8,ang:[0,90,180,270,360,450,540,630],bank:[0,1,0,1,0,1,0,1],len:[.47,.53,.44,.50,.55,.46,.52,.43],pipeR:1.8,colL:1.35,tailL:0,mufA:0,mufL:0,mufLP:9000,steep:1.9,idle:1100,red:8500,up:22000,down:5000,fr:.18,crankv:230,cyl0:.14,noise:.24,intake:.4,mech:.36,turbo:.75,whine:.04,whineOrd:23,pop:.12,sat:1.25,mode:[110,300,760,1700],cross:.12}];
const ASY=[.38,.30,.62,.55],PR=[.26,.20,.10,.34],PA=[3.0,2.8,1.6,1.7],PW=[.0034,.0042,.0008,.0013],PK=[.22,.16,.5,.16],SP=[.75,.62,1.9,1.15],LOPE=[.04,.42,.12,.10],TBV=[2.6,0,0,.8],BOV=[3.2,0,0,1.6];
const PI=Math.PI,DL=2048,cl=(x,a,b)=>x<a?a:x>b?b:x;
const mk=()=>({b:new Float32Array(DL),w:0});
const put=(d,x)=>{d.w=(d.w+1)&(DL-1);d.b[d.w]=x;};
const get=(d,n)=>{n=n<1?1:n>DL-3?DL-3:n;const i=n|0,f=n-i,a=(d.w-i)&(DL-1),p=d.b[a];return p+(d.b[(a-1)&(DL-1)]-p)*f;};
const nb=()=>({b0:0,b1:0,b2:0,a1:0,a2:0,x1:0,x2:0,y1:0,y2:0});
const bq=(q,x)=>{const y=q.b0*x+q.b1*q.x1+q.b2*q.x2-q.a1*q.y1-q.a2*q.y2+1e-20;q.x2=q.x1;q.x1=x;q.y2=q.y1;q.y1=y;return y;};
export const ENGINES=CARS.map(c=>({id:c.id,idle:c.idle,red:c.red}));
export function makeEngine(ci_,SR){
  const c=CARS[ci_],A=c.ang,cs=560;let rs=(777+ci_*991+(Date.now()&65535))|1;
  const rnd=()=>{rs^=rs<<13;rs^=rs>>>17;rs^=rs<<5;return (rs>>>0)/2147483648-1;};
  const bp=(q,f,Q)=>{const w=2*PI*f/SR,a=Math.sin(w)/(2*Q),n=1/(1+a);q.b0=a*n;q.b1=0;q.b2=-a*n;q.a1=-2*Math.cos(w)*n;q.a2=(1-a)*n;return q;};
  const lp=(q,f,Q)=>{const w=2*PI*f/SR,a=Math.sin(w)/(2*Q),n=1/(1+a),k=Math.cos(w);q.b0=(1-k)/2*n;q.b1=(1-k)*n;q.b2=q.b0;q.a1=-2*k*n;q.a2=(1-a)*n;return q;};
  const hp=(q,f,Q)=>{const w=2*PI*f/SR,a=Math.sin(w)/(2*Q),n=1/(1+a),k=Math.cos(w);q.b0=(1+k)/2*n;q.b1=-(1+k)*n;q.b2=q.b0;q.a1=-2*k*n;q.a2=(1-a)*n;return q;};
  const k0=1-Math.exp(-2*PI*14/SR),k1=1-Math.exp(-2*PI*30/SR),k2=1-Math.exp(-2*PI*6/SR),k3=1-Math.exp(-2*PI*7000/SR),k4=1-Math.exp(-2*PI*6500/SR),k5=1-Math.exp(-2*PI*11000/SR),k6=1-Math.exp(-2*PI*2600/SR),k7=1-Math.exp(-2*PI*90/SR),k8=1-Math.exp(-2*PI*3600/SR),k9=1-Math.exp(-2*PI*60/SR),k10=1-Math.exp(-2*PI*40/SR);
  const f16=()=>new Float64Array(16),stat=f16(),amp=f16(),ph=f16(),since=f16().fill(1),popa=f16(),tr=f16().fill(1),dly=f16(),nlp=f16(),SA=f16(),FI=f16(),OU=[0,0],jl=[0,0];
  const B=[0,1].map(()=>({f:Array.from({length:8},mk),b:Array.from({length:8},mk),cf:mk(),cb:mk(),mf:mk(),mb:mk(),tf:mk(),tb:mk(),lv:f16(),lj:f16(),dc:0,ec:0,em:0,et:0,em2:0,rad:0,id:[],n:0,L:[]}));
  for(let i=0;i<c.n;i++){const b=B[c.bank[i]];b.id.push(i);b.L.push(c.len[i]/cs*SR);b.n++;stat[i]=1+.06*rnd();}
  const md=c.mode.map((f,i)=>bp(nb(),f,i?3.5:2.2)),in1=bp(nb(),c.mode[1]*.9,1.6),in2=bp(nb(),c.mode[2]*1.1,1.8),in3=bp(nb(),c.mode[3]*1.2,1.5),tick1=bp(nb(),3100,5),tick2=bp(nb(),5200,6),jet=[bp(nb(),900,.45),bp(nb(),1050,.45)],hpo=[0,1].map(()=>hp(nb(),34,.7)),hpo2=[0,1].map(()=>hp(nb(),38,.7)),lpo=[0,1].map(()=>lp(nb(),14000,.7)),bov=bp(nb(),2600,.8),sta1=bp(nb(),480,3),sta2=bp(nb(),1150,4),sta3=bp(nb(),2300,3),tu1=[nb(),nb()];
  let burst=0,rpm=0,crank=0,thr=0,boost=0,wander=0,wsl=0,sPh=0,tPh=0,wPh=0,bo=0,boE=0,cut=0,tickE=0,tick2E=0,vo=0,fl0=.75,fireLoad=0,run=0,sGain=0,sSpd=0,air=0,s=0;
  const O={on:false,bn:false,st:false,thr:0,rpm:0,load:0,boost:0,run:0,pops:[]};
  O.render=(L_,R_,N)=>{
  for(let q_=0;q_<N;q_++,s++){let t=s/SR;
    if(!(s&1023)){if(burst>0)burst-=1024/SR;else if(rnd()>.72)burst=.05+.22*Math.abs(rnd());}
    let on=O.on,bn=O.bn,st=O.st,want=O.thr;
    let pthr=thr;(thr+=(k0)*((want)-thr));
    if(!(s&7)){wsl+=.00035*rnd()-.004*wsl;wander+=wsl*.4-.004*wander;}
    
    if(on&&run)fl0*=1-1/(SR*.35);else fl0=.75;
    if(on&&rpm>c.crankv*.75)run=1; if(!on)run=0;
    let idl=run?cl(c.fr*c.down/c.up*1.5+(c.idle*(1+.10*wander+fl0)-rpm)/c.idle*1.1,.0,.5):0;
    let load=run?Math.max(thr,idl):0; if(rpm>c.red)cut=ci_==2?.016:.030; if(cut>0){cut-=1/SR;load=0;}
    let x=rpm/c.red,tor=.62+.75*x-.42*x*x*x; if(rpm<c.idle*1.1)tor*=1.1;
    let bst=c.turbo>0?.62+.38*boost:1;
    let acc=run?c.up*(load*tor*bst):0; acc-=c.down*(c.fr+(1-c.fr)*x)*(rpm>1?1:0)*(run?1:1.0);
    if(!run&&!st)acc-=c.down*.35*(rpm>20);
    let comp=Math.sin(crank*PI/180*c.n/2.);
    if(st&&rpm<c.crankv*1.5)acc+=(c.crankv-rpm)*45+comp*c.crankv*9*(rpm<c.crankv*1.3);
    else if(!run&&rpm<c.idle*.6)acc+=comp*rpm*8;
    
    if(bn&&acc>0)acc*=.42*(1+.35*Math.sin(2*PI*3.1*t+Math.sin(t*4.7)*1.5)*x);if(bn&&run){let tg=.885+.085*Math.sin(2*PI*.42*t+ci_)+.035*Math.sin(2*PI*1.35*t+ci_*2);acc=Math.min(acc,(tg-x)*c.red*4.5);} rpm+=acc/SR; if(rpm<0)rpm=0; 
    let dth=rpm*6/SR;crank+=dth;if(crank>=720)crank-=720;
    let om=rpm*6; 
    (boost+=((6.2832*(load>boost?.55:.35)/SR))*((cl(load*1.25,0,1)*cl((x-.12)*2.6,0,1))-boost));
    (fireLoad+=(k1)*((load)-fireLoad));
    (vo+=(k2)*((cl(load*1.6-.15,0,1)*cl(x*2.2-.3,0,1))-vo)); let blk=0,inn=0,srcA=SA;
    for(let i=0;i<c.n;i++){let p=crank-A[i];if(p<0)p+=720;
      if(p<ph[i]-360){ 
        let vr=run?(.025+.13*Math.exp(-load*7)):.03;
        let fire=run&&cut<=0?1:0; let a=fire?(c.cyl0+(1-c.cyl0)*Math.pow(load,.85)*(c.turbo>0?.75+.35*boost:1)):.03+.13*x;
        if(run&&fire&&load<.25&&rpm<c.idle*1.35){a*=1+LOPE[ci_]*(Math.sin(2*PI*2.1*t+i*.9)*.8+.5*rnd());if(rnd()>1-LOPE[ci_]*.5)a*=.4;}
        amp[i]=a*stat[i]*(1+vr*rnd());since[i]=0;popa[i]=0;tr[i]=1+.25*rnd();
        let over=thr<.06&&rpm>c.red*.2; if(run&&((over&&rnd()*.5+.5<PR[ci_]*(burst>0?2.4:.45)*Math.min(1,air*2.2)*c.n/8.*(ci_==0?.5:1))||(cut>0&&rnd()>.78))){popa[i]=(.45+1.*Math.abs(rnd()))*(over?PA[ci_]:.8);dly[i]=.0012+.004*Math.abs(rnd());O.pops.push(t,c.bank[i],popa[i]);}
        tickE+=.55+.45*Math.abs(rnd());
      }
      let q=p-370;if(q>=0&&q<250){let h=Math.sin(PI*q/250);inn-=h*h*(.25+.75*fireLoad);}
      if(ph[i]<700&&p>=700)tick2E+=.5+.4*Math.abs(rnd());
      ph[i]=p;since[i]+=1/SR;let ts=since[i];
      let tdr=1/(1/.0021+om/62.),trr=.00022*tr[i]+.4/Math.max(om,900)*2.2;trr=Math.min(trr,tdr*.6);
      let bl=p<330?(1-Math.exp(-ts/trr))*Math.exp(-ts/tdr):0; let hump=p<235?Math.sin(PI*p/235)*.16:0;
      let src=amp[i]*(bl*1.35+hump);
      if(popa[i]>0){let tp=ts-dly[i];if(tp>0)src+=popa[i]*(1-Math.exp(-tp/.00009))*Math.exp(-tp/PW[ci_])*(1+.6*rnd());}
      let nz=(nlp[i]+=(k3)*((rnd())-nlp[i]));src+=nz*c.noise*src*(.55+.5*(1-load));
      srcA[i]=src;
      
      let pc=p-560;if(pc<0)pc+=720;let tc=pc/Math.max(om,60);if(run)blk+=amp[i]*Math.exp(-tc/.0011)*(1-Math.exp(-tc/.00018));
    }
    (air+=((6.2832*(thr>.4?3.:PK[ci_])/SR))*((thr>.4?1:0)-air));
    let out=OU;OU[0]=OU[1]=0;
    for(let z=0;z<2;z++){let b=B[z];let sum=0,fi=FI;let n=b.n;
      for(let j=0;j<n;j++){let i=b.id[j];let bk=get(b.b[j],b.L[j]);let lift=ph[i]<235?Math.sin(PI*ph[i]/235):0;
        let rv=.82-.56*lift;let o=(b.lv[j]+=(k4)*((bk)-b.lv[j]))*rv+srcA[i];put(b.f[j],o);
        let g=get(b.f[j],b.L[j]*(1-.05*c.steep*cl(b.lj[j],-1,1.6)));b.lj[j]=g;fi[j]=g*.985;sum+=fi[j];}
      let bc=get(b.cb,c.colL/cs*SR);let pj=2*(sum+c.pipeR*bc)/(n+c.pipeR);
      for(let j=0;j<n;j++)put(b.b[j],pj-fi[j]);
      put(b.cf,pj-bc);let ci=get(b.cf,c.colL/cs*SR*(1-.035*c.steep*cl(b.rad,-1,2)));b.rad=ci;ci=(b.ec+=(k5)*((ci)-b.ec));
      let tail;
      if(c.mufL>0){let r=c.mufA;let mb=get(b.mb,c.mufL/cs*SR);let pa=2*(ci+r*mb)/(1+r);put(b.cb,(pa-ci)*.80);put(b.mf,pa-mb);
        let mi=(b.em+=((6.2832*(c.mufLP)/SR))*((get(b.mf,c.mufL/cs*SR))-b.em));let tb=get(b.tb,c.tailL/cs*SR);let pb=2*(r*mi+1.15*tb)/(r+1.15);
        put(b.mb,(b.em2+=((6.2832*(c.mufLP)/SR))*((pb-mi)-b.em2)));put(b.tf,pb-tb);tail=get(b.tf,c.tailL/cs*SR);
        let re=-.70*(b.et+=(k6)*((tail)-b.et));put(b.tb,re);tail+=re;
        
        tail=tail*(1-.35*vo)+(.08+.62*vo)*(ci-.8*(b.dc+=(k7)*((ci)-b.dc)));
      }else{let re=-.72*(b.et+=(k8)*((ci)-b.et));put(b.cb,re);tail=ci+re;}
      let fl=(jl[z]+=(k9)*((Math.abs(tail))-jl[z]));
      out[z]=tail+bq(jet[z],rnd())*fl*(1.0+1.3*cl(tail,-.7,2))*(.30+.25*fireLoad);
    }
    out[1]*=ASY[ci_];let o0=out[0]*(1-.12)+(.12+c.cross)*out[1]*1.4,o1=.72*out[0]+out[1]*(1+c.cross);
    let intk=inn*(1+.08*rnd()*fireLoad);intk=(bq(in1,intk)*1.5+bq(in2,intk)*2.2+bq(in3,intk)*2.4)*(.12+fireLoad);
    let bm=0;for(let i=0;i<4;i++)bm+=bq(md[i],blk)*(i==0?1.6:i==1?1.2:i==2?.9:.7);
    tickE*=Math.exp(-1/(SR*.0009));tick2E*=Math.exp(-1/(SR*.0006));let tk=(bq(tick1,rnd()*tickE)+bq(tick2,rnd()*tick2E))*(.10+.18*x)*(rpm>40);
    wPh+=rpm/60*c.whineOrd/SR;if(wPh>1)wPh-=1;let wh=(Math.sin(2*PI*wPh)+.5*Math.sin(4*PI*wPh+.6)+.25*Math.sin(6*PI*wPh))*c.whine*.3*(.15+x)*(1+.3*Math.sin(crank*PI/90));
    let mc=(bm*.42+tk*.6+wh*.5)*c.mech*1.5;
    let tb=0;if(c.turbo>0){let fq=2600+7600*boost;if(!(s&31)){bp(tu1[0],fq,26);bp(tu1[1],fq*.52,9);}tPh+=fq/SR;if(tPh>1)tPh-=1;let q=boost*boost;tb=(bq(tu1[0],rnd())*1.0+bq(tu1[1],rnd())*.8+Math.sin(2*PI*tPh)*.018)*q*c.turbo*.12*TBV[ci_];
      if(pthr-thr>6e-5*96000/SR&&boost>.35&&boE<.02&&thr<.5){bo=boost;boE=1;}
      if(boE>.02){boE*=Math.exp(-1/(SR*.16));let fl=.6+.4*Math.sin(2*PI*24*t);tb+=bq(bov,rnd())*bo*boE*(1-Math.exp(-(1-boE)*30))*fl*.22*c.turbo*BOV[ci_];}else boE*=.9999;}
    
    (sGain+=((6.2832*(st?25:12)/SR))*((st&&rpm<c.crankv*1.6?1:0)-sGain));(sSpd+=(k10)*((rpm)-sSpd));let so=0;
    if(sGain>.001){sPh+=sSpd/60*138*.42/SR*2*SP[ci_];if(sPh>1)sPh-=1;let sw=2*sPh-1;let v=sw*.8+.5*Math.sin(2*PI*sPh*2)+.35*rnd();so=(bq(sta1,v)+bq(sta2,v)*1.1+bq(sta3,v)*.7)*sGain*(1-.38*comp)*.045;}
    let g=c.sat;let L=Math.tanh(g*bq(hpo[0],o0)*.62)/g,R=Math.tanh(g*bq(hpo[1],o1)*.62)/g;
    let ms=mc+intk*c.intake*.75+so;
    L_[q_]=bq(lpo[0],bq(hpo2[0],L*1.5+R*.25+ms*.9+tb));R_[q_]=bq(lpo[1],bq(hpo2[1],R*1.5+L*.25+ms+tb*.9));O.rpm=rpm;O.load=load;O.boost=boost;O.run=run;
  }

  };
  return O;
}
// 시동 순서와 페달을 다룬다. 오디오 스레드와 화면 스레드가 같은 코드를 쓴다
export class Driver{
  constructor(i,SR){this.e=makeEngine(i,SR);this.SR=SR;this.t=0;this.state='off';this.pedal=0;this.g=0;this.held=0;this.crank=[1.0,1.15,.65,.75][i];}
  start(){if(this.state==='off'||this.state==='dying'){this.state='crank';this.t=0;}}
  stop(){if(this.state!=='off'){this.state='dying';this.t=0;}}
  render(L,R,n){const e=this.e,dt=n/this.SR;this.t+=dt;
    if(this.state==='crank'){e.st=this.t<this.crank+.2;e.on=this.t>this.crank;if(!e.st&&e.run)this.state='on';else if(this.t>3){this.t=0;}}
    if(this.state==='dying'){e.on=e.st=false;if(e.rpm<5&&this.t>1.5)this.state='off';}
    const want=this.state==='on'?this.pedal:0;this.g+=(want-this.g)*Math.min(1,dt*(want>this.g?5:16));this.held=want>.05?this.held+dt:0;e.thr=this.g<.01?0:this.g;e.bn=this.held>.28;
    if(this.state==='off'){L.fill(0);R.fill(0);return;}
    e.render(L,R,n);}
}
if(typeof registerProcessor==='function')registerProcessor('engine',class extends AudioWorkletProcessor{
  constructor(o){super();this.d=null;this.k=0;this.port.onmessage=({data:m})=>{if(m.car!==undefined)this.d=new Driver(m.car,sampleRate);if(!this.d)return;if(m.start)this.d.start();if(m.stop)this.d.stop();if(m.pedal!==undefined)this.d.pedal=m.pedal;};}
  process(_,[o]){const d=this.d;if(!d)return true;d.render(o[0],o[1]||o[0],o[0].length);
    if(++this.k%4===0){const e=d.e;this.port.postMessage([d.state,e.rpm,e.load,e.boost,e.pops.splice(0)]);}return true;}
});
