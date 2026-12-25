const SB='https://uleatcvnmsibdjybrmwo.supabase.co/rest/v1/board_items';
const KEY='sb_publishable_hJeg6_Rn-PmHSlxDpFnTbg_G7zjbitJ';
const IMGB='https://uleatcvnmsibdjybrmwo.supabase.co/storage/v1/object/public/wall-posts/';

function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}

export async function onRequest(context){
  const {request,env}=context;
  const res=await env.ASSETS.fetch(request);
  try{
    const url=new URL(request.url);
    const id=url.searchParams.get('post');
    if(!id||!/^[A-Za-z0-9_-]{1,64}$/.test(id))return res;
    const r=await fetch(SB+'?select=name,kind,data,created_at&limit=1&id=eq.'+encodeURIComponent(id),{headers:{apikey:KEY}});
    if(!r.ok)return res;
    const rows=await r.json();
    if(!rows||!rows.length){
      const h=new Headers(res.headers);
      h.set('X-Robots-Tag','noindex');
      return new Response(res.body,{status:404,headers:h});
    }
    const row=rows[0],d=row.data||{};
    const text=String(d.t||'').replace(/\s+/g,' ').trim();
    if(!text&&!d.img)return res;
    const name=(row.name&&String(row.name).trim())||'Anonymous';
    const title=name+' on The Wall';
    const snippet=text?(text.length>60?text.slice(0,57).trimEnd()+'\u2026':text):'Shared on The Wall';
    const pageTitle=snippet+' | The Wall';
    const desc=text?(text.length>200?text.slice(0,197).trimEnd()+'\u2026':text):'Shared on The Wall';
    const link=url.origin+'/?post='+encodeURIComponent(id);
    const ld={'@context':'https://schema.org','@type':'SocialMediaPosting','headline':snippet,'articleBody':text||snippet,'author':{'@type':'Person','name':name},'datePublished':row.created_at,'url':link,'isPartOf':{'@type':'WebSite','name':'The Wall','url':url.origin+'/'}};
    if(d.img&&String(d.img).indexOf(IMGB)===0)ld.image=d.img;
    const ldJson=JSON.stringify(ld).replace(/</g,'\\u003c');
    const block='<script type="application/ld+json">'+ldJson+'</script><noscript><article><h1>'+esc(name)+' on The Wall</h1><p>'+esc(text||snippet)+'</p></article></noscript>';
    const set=v=>({element(e){e.setAttribute('content',v)}});
    let rw=new HTMLRewriter()
      .on('meta[property="og:title"]',set(title))
      .on('meta[name="twitter:title"]',set(title))
      .on('meta[property="og:description"]',set(desc))
      .on('meta[name="twitter:description"]',set(desc))
      .on('meta[name="description"]',set(desc))
      .on('meta[property="og:url"]',set(link))
      .on('link[rel="canonical"]',{element(e){e.setAttribute('href',link)}})
      .on('title',{element(e){e.setInnerContent(pageTitle)}})
      .on('body',{element(e){e.prepend(block,{html:true})}});
    if(d.img&&String(d.img).indexOf(IMGB)===0){
      rw=rw.on('meta[property="og:image"]',set(d.img))
        .on('meta[name="twitter:image"]',set(d.img))
        .on('meta[property="og:image:width"]',{element(e){e.remove()}})
        .on('meta[property="og:image:height"]',{element(e){e.remove()}});
    }
    return rw.transform(res);
  }catch(e){
    return res;
  }
}
