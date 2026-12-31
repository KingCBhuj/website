const BAD=/^(localhost|.*\.(local|internal|localdomain|lan|home|corp|intranet))$/i;
function okHost(h){h=String(h||'').toLowerCase();if(!h||h.indexOf('.')<0||BAD.test(h))return false;if(/^\d+\.\d+\.\d+\.\d+$/.test(h)||h.indexOf(':')>-1||h.charAt(0)==='[')return false;return true}
function okUrl(u){return(u.protocol==='http:'||u.protocol==='https:')&&!u.username&&!u.password&&(u.port===''||u.port==='80'||u.port==='443')&&okHost(u.hostname)}
function clean(s,n){s=String(s||'').replace(/\s+/g,' ').trim();return s.length>n?s.slice(0,n-1).trimEnd()+'\u2026':s}
function dec(s){return String(s||'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;|&#x27;|&apos;/g,"'").replace(/&amp;/g,'&')}
function out(o,s,c){return new Response(JSON.stringify(o),{status:s||200,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':c||'no-store'}})}
function ytId(u){var h=u.hostname.replace(/^www\.|^m\./,''),id='';if(h==='youtu.be')id=u.pathname.slice(1).split('/')[0];else if(h==='youtube.com'||h==='music.youtube.com'){if(u.pathname==='/watch')id=u.searchParams.get('v')||'';else{var m=/^\/(shorts|live|embed)\/([\w-]{11})/.exec(u.pathname);if(m)id=m[2]}}return /^[\w-]{11}$/.test(id)?id:''}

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
  const yid=ytId(u);
  if(yid){
    let yt='',ya='';
    try{
      const r=await fetch('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent('https://www.youtube.com/watch?v='+yid),{signal:AbortSignal.timeout(4000)});
      if(r.ok){const j=await r.json();yt=clean(j.title,140);ya=clean(j.author_name,80)}
    }catch(e){}
    const yresp=out({url:u.href,site:'YouTube',kind:'video',title:yt||'YouTube video',description:ya,image:'https://i.ytimg.com/vi/'+yid+'/hqdefault.jpg'},200,'public, max-age=86400');
    await cache.put(key,yresp.clone());
    return yresp;
  }
  const ih=u.hostname.replace(/^www\./,'');
  const isIg=ih==='instagram.com'||ih==='instagr.am';
  const ip=u.pathname;
  const igLabel=/^\/(reel|reels)\//.test(ip)?'Instagram Reel':/^\/p\//.test(ip)?'Instagram post':/^\/tv\//.test(ip)?'Instagram video':'Instagram';
  const igFallback=function(){return out({url:u.href,site:'Instagram',kind:'social',title:igLabel,description:'Tap to open on Instagram',image:''},200,'public, max-age=3600')};
  const ua=isIg?'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)':'Mozilla/5.0 (compatible; TheWallBot/1.0; +https://di-wall.com)';
  try{
    let cur=u,res=null;
    for(let i=0;i<4;i++){
      res=await fetch(cur.href,{redirect:'manual',signal:AbortSignal.timeout(5000),headers:{'User-Agent':ua,'Accept':'text/html,application/xhtml+xml'}});
      const loc=res.headers.get('location');
      if(res.status>=300&&res.status<400&&loc){
        cur=new URL(loc,cur);
        if(!okUrl(cur))return out({error:'blocked'},400);
        continue;
      }
      break;
    }
    if(!res||!res.ok)return isIg?igFallback():out({error:'unavailable'},502,'public, max-age=300');
    const ct=res.headers.get('content-type')||'';
    if(ct.indexOf('html')<0)return isIg?igFallback():out({error:'not html'},415,'public, max-age=3600');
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
    let title=clean(m['og:title']||m['twitter:title']||dec(tt),140);
    const desc=clean(m['og:description']||m['twitter:description']||m['description'],200);
    let image='';
    const im=m['og:image']||m['og:image:url']||m['twitter:image'];
    if(im){try{const iu=new URL(im,cur);if(iu.protocol==='https:'&&okHost(iu.hostname))image=iu.href}catch(e){}}
    let site=clean(m['og:site_name']||cur.hostname.replace(/^www\./,''),60),kind='';
    if(isIg){
      site='Instagram';
      kind=/^\/(reel|reels|tv)\//.test(ip)?'video':'social';
      if(/^instagram$/i.test(title))title='';
      if(!title&&!image)return igFallback();
      if(!title)title=igLabel;
    }
    const resp=out({url:u.href,site:site,kind:kind,title:title,description:desc,image:image},200,'public, max-age=86400');
    await cache.put(key,resp.clone());
    return resp;
  }catch(e){
    return isIg?igFallback():out({error:'failed'},502,'public, max-age=300');
  }
}
