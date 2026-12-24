const SB='https://uleatcvnmsibdjybrmwo.supabase.co/rest/v1/board_items';
const KEY='sb_publishable_hJeg6_Rn-PmHSlxDpFnTbg_G7zjbitJ';
const IMGB='https://uleatcvnmsibdjybrmwo.supabase.co/storage/v1/object/public/wall-posts/';

export async function onRequest(context){
  const {request,env}=context;
  const res=await env.ASSETS.fetch(request);
  try{
    const url=new URL(request.url);
    const id=url.searchParams.get('post');
    if(!id||!/^[A-Za-z0-9_-]{1,64}$/.test(id))return res;
    const r=await fetch(SB+'?select=name,kind,data&limit=1&id=eq.'+encodeURIComponent(id),{headers:{apikey:KEY}});
    if(!r.ok)return res;
    const rows=await r.json();
    if(!rows||!rows.length)return res;
    const row=rows[0],d=row.data||{};
    const text=String(d.t||'').replace(/\s+/g,' ').trim();
    if(!text&&!d.img)return res;
    const name=(row.name&&String(row.name).trim())||'Anonymous';
    const title=name+' on The Wall';
    const desc=text?(text.length>200?text.slice(0,197).trimEnd()+'\u2026':text):'Shared on The Wall';
    const link=url.origin+'/?post='+encodeURIComponent(id);
    const set=v=>({element(e){e.setAttribute('content',v)}});
    let rw=new HTMLRewriter()
      .on('meta[property="og:title"]',set(title))
      .on('meta[name="twitter:title"]',set(title))
      .on('meta[property="og:description"]',set(desc))
      .on('meta[name="twitter:description"]',set(desc))
      .on('meta[name="description"]',set(desc))
      .on('meta[property="og:url"]',set(link))
      .on('title',{element(e){e.setInnerContent(title)}});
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
