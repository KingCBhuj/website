const BAD=/^(localhost|.*\.(local|internal|localdomain|lan|home|corp|intranet))$/i;
function okHost(h){h=String(h||'').toLowerCase();if(!h||h.indexOf('.')<0||BAD.test(h))return false;if(/^\d+\.\d+\.\d+\.\d+$/.test(h)||h.indexOf(':')>-1||h.charAt(0)==='[')return false;return true}
function okUrl(u){return(u.protocol==='http:'||u.protocol==='https:')&&!u.username&&!u.password&&(u.port===''||u.port==='80'||u.port==='443')&&okHost(u.hostname)}
function clean(s,n){s=String(s||'').replace(/\s+/g,' ').trim();return s.length>n?s.slice(0,n-1).trimEnd()+'\u2026':s}
function dec(s){return String(s||'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;|&#x27;|&apos;/g,"'").replace(/&amp;/g,'&')}
function out(o,s,c){return new Response(JSON.stringify(o),{status:s||200,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':c||'no-store'}})}

export async function onRequest(context){
  const request=context.request;
  const sfs=request.headers.get('Sec-Fetch-Site');
  if(sfs&&sfs!=='same-origin'&&sfs!=='same-site')return out({error:'forbidden'},403);
  let u;
  try{u=new URL(new URL(request.url).searchParams.get('url')||'')}catch(e){return out({error:'bad url'},400)}
  if(!okUrl(u))return out({error:'bad url'},400);
  const cache=caches.default;
  const key=new Request('https://di-wall.com/__lp?u='+encodeURIComponent(u.href));
  const hit=await cache.match(key);
  if(hit)return hit;
  try{
    let cur=u,res=null;
    for(let i=0;i<4;i++){
      res=await fetch(cur.href,{redirect:'manual',signal:AbortSignal.timeout(5000),headers:{'User-Agent':'Mozilla/5.0 (compatible; TheWallBot/1.0; +https://di-wall.com)','Accept':'text/html,application/xhtml+xml'}});
      const loc=res.headers.get('location');
      if(res.status>=300&&res.status<400&&loc){
        cur=new URL(loc,cur);
        if(!okUrl(cur))return out({error:'blocked'},400);
        continue;
      }
      break;
    }
    if(!res||!res.ok)return out({error:'unavailable'},502,'public, max-age=300');
    const ct=res.headers.get('content-type')||'';
    if(ct.indexOf('html')<0)return out({error:'not html'},415,'public, max-age=3600');
    const reader=res.body.getReader();
    const td=new TextDecoder();
    let text='',n=0;
    while(n<262144){
      const r=await reader.read();
      if(r.done)break;
      n+=r.value.length;
      text+=td.decode(r.value,{stream:true});
    }
    try{reader.cancel()}catch(e){}
    const m={};
    let tt='';
    const rw=new HTMLRewriter()
      .on('meta',{element(e){const k=(e.getAttribute('property')||e.getAttribute('name')||'').toLowerCase(),v=e.getAttribute('content');if(k&&v&&!m[k])m[k]=v}})
      .on('title',{text(t){if(tt.length<300)tt+=t.text}});
    await rw.transform(new Response(text,{headers:{'content-type':'text/html'}})).text();
    const title=clean(m['og:title']||m['twitter:title']||dec(tt),140);
    const desc=clean(m['og:description']||m['twitter:description']||m['description'],200);
    let image='';
    const im=m['og:image']||m['og:image:url']||m['twitter:image'];
    if(im){try{const iu=new URL(im,cur);if(iu.protocol==='https:'&&okHost(iu.hostname))image=iu.href}catch(e){}}
    const site=clean(m['og:site_name']||cur.hostname.replace(/^www\./,''),60);
    const resp=out({url:u.href,site:site,title:title,description:desc,image:image},200,'public, max-age=86400');
    await cache.put(key,resp.clone());
    return resp;
  }catch(e){
    return out({error:'failed'},502,'public, max-age=300');
  }
}
