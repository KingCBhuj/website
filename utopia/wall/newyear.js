(function(){
var n=new Date();if(n<new Date(2027,0,1)||n>=new Date(2027,0,8))return;
function go(){
var col=document.querySelector('.col'),hd=document.querySelector('.col .head');if(!col||!hd)return;
document.body.classList.add('ny-on');
var s=document.createElement('div');s.className='ny';s.setAttribute('role','note');
s.appendChild(document.createTextNode('\uD83C\uDF89 Happy New Year from The Wall \u00B7 '));
var b=document.createElement('b');b.textContent='2027';s.appendChild(b);
col.insertBefore(s,hd);
var rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
try{if(sessionStorage.getItem('ny_cf'))return;sessionStorage.setItem('ny_cf','1')}catch(e){}
if(rm)return;
var c=document.createElement('canvas');c.id='ny-cf';c.setAttribute('aria-hidden','true');document.body.appendChild(c);
var x=c.getContext('2d'),W=c.width=innerWidth,H=c.height=innerHeight,cols=['#c1121f','#f2c14e','#1a1a1a','#e9c9a0'],P=[],i;
for(i=0;i<90;i++)P.push({x:Math.random()*W,y:-Math.random()*H*0.6,w:5+Math.random()*6,h:8+Math.random()*8,vy:1.5+Math.random()*2.5,vx:-1+Math.random()*2,r:Math.random()*6,vr:-.2+Math.random()*.4,c:cols[i%4]});
var t0=Date.now();
function f(){x.clearRect(0,0,W,H);var alive=false;P.forEach(function(p){p.y+=p.vy;p.x+=p.vx;p.r+=p.vr;if(p.y<H+20)alive=true;x.save();x.translate(p.x,p.y);x.rotate(p.r);x.fillStyle=p.c;x.fillRect(-p.w/2,-p.h/2,p.w,p.h);x.restore()});
if(alive&&Date.now()-t0<7000)requestAnimationFrame(f);else c.remove()}
requestAnimationFrame(f)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go()
})();
