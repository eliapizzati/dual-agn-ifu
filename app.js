// Noise-free, pedagogical IFU simulation; not a calibrated NIRSpec observation simulator.
(() => {
  const root=document.getElementById('dual-ifu'),el=id=>root.querySelector('#d-'+id);
  const state={preset:'ideal',sep:.13,dv:1444,ratio:.91,channel:61,ix:12,iy:12,imageMode:'integrated'};
  const n=25,nv=121,step=.05,extent=.625,coord=i=>(i-12)*step,vel=Array.from({length:nv},(_,k)=>-3000+50*k);
  const A='var(--viz-series-1)',B='var(--viz-series-2)',F='var(--foreground)';
  const gauss=(x,s)=>Math.exp(-.5*(x/s)**2),sum=a=>a.reduce((s,v)=>s+v,0),norm=a=>{const s=sum(a);return Float64Array.from(a,x=>x/s);};
  let model;
  function build(){
    const broad=state.preset==='ubler',same=state.preset==='same',wa=broad?2920:900,wb=broad?430:(same?900:700);
    const ma=broad?110:-state.dv/2,mb=broad?110+state.dv:state.dv/2;
    const sa=Math.hypot(wa,299792.458/2700)/2.35482,sb=Math.hypot(wb,299792.458/2700)/2.35482;
    const fa=norm(vel.map(v=>gauss(v-ma,sa))),fb=Float64Array.from(norm(vel.map(v=>gauss(v-mb,sb))),x=>x*state.ratio);
    const dx=state.sep*Math.cos(Math.PI/7)/2,dy=state.sep*Math.sin(Math.PI/7)/2;
    const ps=.2/2.35482;
    const pa=norm(Array.from({length:n*n},(_,p)=>gauss(coord(p%n)+dx,ps)*gauss(coord(Math.floor(p/n))+dy,ps)));
    const pb=norm(Array.from({length:n*n},(_,p)=>gauss(coord(p%n)-dx,ps)*gauss(coord(Math.floor(p/n))-dy,ps)));
    const cube=vel.map((v,k)=>Float64Array.from(pa,(a,p)=>fa[k]*a+fb[k]*pb[p]));
    const pv=cube.map(m=>Float64Array.from({length:n},(_,ix)=>{let f=0;for(let iy=0;iy<n;iy++)f+=m[iy*n+ix];return f;}));
    const centroids=cube.map(m=>centroid(m));
    const localPeak=Math.max(...cube.map(m=>Math.max(...m)))*1.06;
    const integrated=Float64Array.from(pa,(a,p)=>a+state.ratio*pb[p]);
    model={wa,wb,ma,mb,fa,fb,pa,pb,cube,pv,centroids,dx,dy,localPeak,integrated};
  }
  function centroid(m){let s=0,x=0,y=0;for(let p=0;p<m.length;p++){s+=m[p];x+=coord(p%n)*m[p];y+=coord(Math.floor(p/n))*m[p];}return{x:x/s,y:y/s};}
  const line=(x1,y1,x2,y2,color='var(--border)',attrs='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" ${attrs}/>`;
  const text=(x,y,s,anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" class="text-small">${s}</text>`;
  function plotSpectrum(target,a,b,h,fixedPeak){
    const w=Math.max(280,target.clientWidth),l=43,r=w-14,t=12,base=h-43,peak=fixedPeak||Math.max(...a.map((v,k)=>v+b[k]))*1.06;
    const x=k=>l+k/(nv-1)*(r-l),y=v=>base-v/peak*(base-t);
    const path=arr=>Array.from(arr,(v,k)=>(k?'L':'M')+x(k).toFixed(2)+','+y(v).toFixed(2)).join(' ');
    const total=Float64Array.from(a,(v,k)=>v+b[k]);
    let s=`<title>AGN A, AGN B and their sum, all on the same flux scale</title><rect x="${x(state.channel)-(r-l)/(nv-1)/2}" y="${t}" width="${(r-l)/(nv-1)}" height="${base-t}" fill="${F}" opacity=".12"/>`;
    s+=`<path d="${path(total)}" fill="none" stroke="${F}" stroke-width="1.5"/><path d="${path(a)}" fill="none" stroke="${A}" stroke-width="2.5"/><path d="${path(b)}" fill="none" stroke="${B}" stroke-width="2.5" stroke-dasharray="6 4"/>`;
    s+=line(x(state.channel),t,x(state.channel),base,F,'stroke-dasharray="3 3"')+line(l,base,r,base)+line(l,t,l,base);
    [-3000,0,3000].forEach(v=>{s+=text(l+(v+3000)/6000*(r-l),base+17,String(v));});
    s+=text((l+r)/2,h-3,'Velocity (km/s)')+`<text transform="translate(13 ${(t+base)/2}) rotate(-90)" text-anchor="middle" class="text-small">Flux / channel (a.u.)</text>`;
    target.setAttribute('viewBox',`0 0 ${w} ${h}`);target.innerHTML=s;
  }
  function map(target,image,peak,color,type){
    const w=Math.max(280,target.clientWidth),h=type==='sum'?330:(w<350?235:245),size=Math.min(w-66,h-47),l=(w-size)/2+12,t=10;
    const x=v=>l+(v+extent)/(2*extent)*size,y=v=>t+size-(v+extent)/(2*extent)*size;
    let s='<title>Two-dimensional spatial contribution at the selected IFU wavelength</title>';
    for(let p=0;p<image.length;p++){const ix=p%n,iy=Math.floor(p/n);s+=`<rect x="${l+ix/n*size}" y="${t+(n-1-iy)/n*size}" width="${size/n+.1}" height="${size/n+.1}" fill="${color}" opacity="${(image[p]/peak)**.55}"/>`;}
    const c=centroid(image),cx=x(c.x),cy=y(c.y);
    s+=line(cx-6,cy,cx+6,cy,F,'stroke-width="2"')+line(cx,cy-6,cx,cy+6,F,'stroke-width="2"');
    s+=`<circle cx="${l+size-25}" cy="${t+24}" r="${.1/(2*extent)*size}" fill="none" stroke="${F}" stroke-dasharray="2 3" opacity=".6"/>`;
    if(type==='sum'){
      const sx=l+state.ix/n*size,sy=t+(n-1-state.iy)/n*size,cell=size/n;
      s+=`<rect x="${sx-1}" y="${sy-1}" width="${cell+2}" height="${cell+2}" fill="none" stroke="var(--background)" stroke-width="5"/><rect x="${sx-1}" y="${sy-1}" width="${cell+2}" height="${cell+2}" fill="none" stroke="${B}" stroke-width="2.5"/>`;
    }
    s+=line(l,t+size,l+size,t+size)+line(l,t,l,t+size);
    [-.5,0,.5].forEach(v=>{s+=text(x(v),t+size+16,String(v));s+=text(l-7,y(v)+4,String(v),'end');});
    s+=text(l+size/2,t+size+34,'Sky x (arcsec)')+`<text transform="translate(${l-34} ${t+size/2}) rotate(-90)" text-anchor="middle" class="text-small">Sky y (arcsec)</text>`;
    target.setAttribute('viewBox',`0 0 ${w} ${h}`);target.innerHTML=s;
    if(type==='sum')target.onclick=e=>{const r=target.getBoundingClientRect(),px=(e.clientX-r.left)*w/r.width,py=(e.clientY-r.top)*h/r.height;if(px<l||px>l+size||py<t||py>t+size)return;state.ix=Math.min(n-1,Math.floor((px-l)/size*n));state.iy=n-1-Math.min(n-1,Math.floor((py-t)/size*n));render();save();};
  }
  function drawPV(){
    const target=el('pv'),w=Math.max(280,target.clientWidth),h=220,l=43,r=w-13,t=10,b=h-43,peak=Math.max(...model.pv.flatMap(a=>Array.from(a)));
    const x=k=>l+(k+.5)/nv*(r-l),y=v=>b-(v+extent)/(2*extent)*(b-t);
    let s='<title>Combined IFU cube projected into sky x and velocity, with centroid curve</title>';
    for(let k=0;k<nv;k++)for(let i=0;i<n;i++)s+=`<rect x="${l+k/nv*(r-l)}" y="${b-(i+1)/n*(b-t)}" width="${(r-l)/nv+.1}" height="${(b-t)/n+.1}" fill="${F}" opacity="${(model.pv[k][i]/peak)**.55}"/>`;
    s+=`<path d="${model.centroids.map((c,k)=>(k?'L':'M')+x(k)+','+y(c.x)).join(' ')}" fill="none" stroke="${B}" stroke-width="2"/>`;
    s+=line(x(state.channel),t,x(state.channel),b,F,'stroke-dasharray="3 3"')+line(l,b,r,b)+line(l,t,l,b);
    [-3000,0,3000].forEach(v=>{s+=text(l+(v+3000)/6000*(r-l),b+17,String(v));});
    [-.5,0,.5].forEach(v=>{s+=text(l-7,y(v)+4,String(v),'end');});
    s+=text((l+r)/2,h-3,'Velocity (km/s)')+`<text transform="translate(12 ${(t+b)/2}) rotate(-90)" text-anchor="middle" class="text-small">Sky x (arcsec)</text>`;
    target.setAttribute('viewBox',`0 0 ${w} ${h}`);target.innerHTML=s;
  }
  function render(){
    const k=state.channel,a=model.fa[k],b=model.fb[k],af=a/(a+b),v=vel[k];
    el('sep-value').textContent=state.sep.toFixed(3)+'″';el('dv-value').textContent=Math.round(state.dv)+' km/s';el('ratio-value').textContent=state.ratio.toFixed(3);
    el('widths').textContent=`Intrinsic FWHM: A ${model.wa} km/s · B ${model.wb} km/s; both convolved with the instrumental line spread.`;
    el('channel-value').textContent=`${v>0?'+':''}${v} km/s · λ ≈ ${(0.65628*6*(1+v/299792.458)).toFixed(4)} μm`;
    el('a-fraction').textContent=`${(af*100).toFixed(1)}% of light in this channel`;
    el('b-fraction').textContent=`${((1-af)*100).toFixed(1)}% of light in this channel`;
    const ia=Float64Array.from(model.pa,p=>p*a),ib=Float64Array.from(model.pb,p=>p*b),combined=model.cube[k],peak=Math.max(...combined);
    map(el('map-a'),ia,peak,A,'a');map(el('map-b'),ib,peak,B,'b');
    const sky=state.imageMode==='integrated'?model.integrated:combined;
    map(el('map-sum'),sky,Math.max(...sky),F,'sum');
    plotSpectrum(el('spectrum'),model.fa,model.fb,220);
    const p=state.iy*n+state.ix;
    plotSpectrum(el('local'),Float64Array.from(model.fa,f=>f*model.pa[p]),Float64Array.from(model.fb,f=>f*model.pb[p]),330,model.localPeak);
    el('local-label').textContent=`x = ${coord(state.ix).toFixed(2)}″, y = ${coord(state.iy).toFixed(2)}″`;
    const localA=model.pa[p],localB=state.ratio*model.pb[p];
    el('local-share').textContent=`Total Hα flux in this spaxel: A ${(100*localA/(localA+localB)).toFixed(1)}% · B ${(100*localB/(localA+localB)).toFixed(1)}%`;
    el('x').value=coord(state.ix).toFixed(2);el('y').value=coord(state.iy).toFixed(2);el('image').value=state.imageMode;
    drawPV();
    const c=model.centroids[k];
    el('status').textContent=`Selected-channel centroid (${(c.x*1000).toFixed(1)}, ${(c.y*1000).toFixed(1)}) mas. `+(state.sep===0?'The sources coincide spatially: spectral differences alone do not provide a spatial separation.':state.preset==='same'&&state.dv===0?'The A/B mixture is constant with wavelength, so this centroid test carries no separation information.':'As the A/B flux mixture changes with wavelength, the combined centroid moves between the source positions.');
  }
  function setControls(){el('preset').value=state.preset;['sep','dv','ratio','channel'].forEach(k=>el(k).value=state[k]);}
  function update(){build();render();}
  function save(){try{localStorage.setItem('dual-agn-ifu-state',JSON.stringify({modelContent:{dualIFU:{...state}}}));}catch{ /* The viewer also works when browser storage is unavailable. */ }}
  function restore(s){const q=s?.modelContent?.dualIFU;if(q){if(['ideal','ubler','same'].includes(q.preset))state.preset=q.preset;if(['integrated','channel'].includes(q.imageMode))state.imageMode=q.imageMode;for(const [k,lo,hi] of [['sep',0,.35],['dv',0,1800],['ratio',.05,2],['channel',0,120],['ix',0,24],['iy',0,24]])if(Number.isFinite(q[k])&&q[k]>=lo&&q[k]<=hi)state[k]=['channel','ix','iy'].includes(k)?Math.round(q[k]):q[k];}setControls();update();}
  el('image').addEventListener('change',()=>{state.imageMode=el('image').value;render();save();});
  for(const [axis,key] of [['x','ix'],['y','iy']])el(axis).addEventListener('change',()=>{const value=Number(el(axis).value);if(Number.isFinite(value)){state[key]=Math.min(24,Math.max(0,Math.round(value/.05)+12));render();save();}});
  el('preset').addEventListener('change',()=>{state.preset=el('preset').value;if(state.preset==='ubler')Object.assign(state,{sep:.03,dv:118,ratio:1.03/4.80,channel:64});else if(state.preset==='same')Object.assign(state,{sep:.12,dv:0,ratio:.7,channel:60});else Object.assign(state,{sep:.12,dv:1200,ratio:.7,channel:60});setControls();update();save();});
  ['sep','dv','ratio'].forEach(k=>{el(k).addEventListener('input',()=>{state[k]=Number(el(k).value);update();});el(k).addEventListener('change',save);});
  el('channel').addEventListener('input',()=>{state.channel=Number(el('channel').value);render();});el('channel').addEventListener('change',save);
  
  let saved;try{saved=JSON.parse(localStorage.getItem('dual-agn-ifu-state'));}catch{}
  restore(saved);new ResizeObserver(render).observe(root);
})();
