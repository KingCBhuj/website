const SB='https://uleatcvnmsibdjybrmwo.supabase.co/rest/v1/board_items';
const KEY='sb_publishable_hJeg6_Rn-PmHSlxDpFnTbg_G7zjbitJ';

export async function onRequest(){
  let rows=[];
  try{
    const r=await fetch(SB+'?select=id,kind,created_at,data&order=created_at.desc&limit=1000',{headers:{apikey:KEY}});
    if(r.ok)rows=await r.json();
  }catch(e){}
  const urls=(rows||[])
    .filter(x=>x&&x.id&&(x.kind==='note'||x.kind==='post')&&x.data&&(x.data.t||x.data.img)&&/^[A-Za-z0-9_-]{1,64}$/.test(String(x.id)))
    .map(x=>'<url><loc>https://di-wall.com/?post='+encodeURIComponent(x.id)+'</loc><lastmod>'+String(x.created_at).slice(0,10)+'</lastmod></url>');
  const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.join('')+'</urlset>';
  return new Response(xml,{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, max-age=3600'}});
}
