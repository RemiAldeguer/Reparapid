const publicOrigin='https://reparapid.fr';

export default {
  fetch(request){
    const url=new URL(request.url);
    const api=url.pathname==='/api'||url.pathname.startsWith('/api/');
    if(api||!['GET','HEAD'].includes(request.method)){
      const body=JSON.stringify({error:'Cette adresse de service n’est plus disponible.',publicUrl:publicOrigin});
      return new Response(request.method==='HEAD'?null:body,{status:410,headers:{
        'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',
      }});
    }
    // Replace the origin directly: a pathname beginning with // stays a path.
    url.protocol='https:';url.host='reparapid.fr';url.port='';
    url.username='';url.password='';url.hash='';
    return Response.redirect(url.href,308);
  },
  scheduled(){},
};
