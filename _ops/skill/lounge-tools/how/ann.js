// injected into page: window.ANN(spec) draws dim overlay + highlights + arrows + labels on top of everything
window.ANN=function(S){
 var old=document.getElementById('annO');if(old)old.remove();
 var W=innerWidth,H=innerHeight,NS='http://www.w3.org/2000/svg';
 function R(h){if(h.el){var e=document.querySelector(h.el);if(!e)throw new Error('no '+h.el);var r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height];}var q=h.r;return [q[0]*W,q[1]*H,q[2]*W,q[3]*H];}
 function P(p){return [p[0]<=1.001&&p[0]>=0?p[0]*W:p[0],p[1]<=1.001&&p[1]>=0?p[1]*H:p[1]];}
 var d=document.createElement('div');d.id='annO';d.style.cssText='position:fixed;inset:0;z-index:2147483000;pointer-events:none;font-family:system-ui,"Noto Sans KR",sans-serif';
 var acc='#ffd23f',holes='',rings='';
 (S.holes||[]).forEach(function(h){var r=R(h),p=h.pad==null?6:h.pad,x=r[0]-p,y=r[1]-p,w=r[2]+2*p,hh=r[3]+2*p,rr=h.round==null?12:h.round;
   if(h.circle){var cx=x+w/2,cy=y+hh/2,rad=Math.max(w,hh)/2;holes+='<circle cx="'+cx+'" cy="'+cy+'" r="'+rad+'" fill="black"/>';rings+='<circle cx="'+cx+'" cy="'+cy+'" r="'+rad+'" fill="none" stroke="'+acc+'" stroke-width="3"/>';}
   else{holes+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+hh+'" rx="'+rr+'" fill="black"/>';rings+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+hh+'" rx="'+rr+'" fill="none" stroke="'+acc+'" stroke-width="3"/>';}
 });
 var arrows='';
 (S.arrows||[]).forEach(function(a){var pts=a.pts.map(P),dd='M'+pts[0].join(',');
   if(pts.length===3)dd+=' Q'+pts[1].join(',')+' '+pts[2].join(',');else for(var i=1;i<pts.length;i++)dd+=' L'+pts[i].join(',');
   arrows+='<path d="'+dd+'" fill="none" stroke="#1b1400" stroke-width="'+((a.w||7)+5)+'" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#ahB)" opacity=".55"/>'+
     '<path d="'+dd+'" fill="none" stroke="'+(a.col||acc)+'" stroke-width="'+(a.w||7)+'" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#ah)"'+(a.dash?' stroke-dasharray="2 14"':'')+'/>';
   if(a.both){var q=pts.slice().reverse(),d2='M'+q[0].join(',');if(q.length===3)d2+=' Q'+q[1].join(',')+' '+q[2].join(',');else for(var j=1;j<q.length;j++)d2+=' L'+q[j].join(',');arrows+='<path d="'+d2+'" fill="none" stroke="'+(a.col||acc)+'" stroke-width="'+(a.w||7)+'" stroke-linecap="round" marker-end="url(#ah)"/>';}
 });
 var svg='<svg xmlns="'+NS+'" width="'+W+'" height="'+H+'" style="position:absolute;inset:0"><defs>'+
  '<marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="'+acc+'"/></marker>'+
  '<marker id="ahB" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#1b1400"/></marker>'+
  '<mask id="m"><rect width="'+W+'" height="'+H+'" fill="white"/>'+holes+'</mask></defs>'+
  '<rect width="'+W+'" height="'+H+'" fill="rgba(4,7,12,'+(S.dim==null?.62:S.dim)+')" mask="url(#m)"/>'+rings+arrows+'</svg>';
 d.innerHTML=svg;
 // gesture icons
 (S.touch||[]).forEach(function(t){var p=P(t);var e=document.createElement('div');e.style.cssText='position:absolute;left:'+(p[0]-22)+'px;top:'+(p[1]-22)+'px;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.85);border:4px solid '+acc+';box-shadow:0 0 0 8px rgba(255,210,63,.28),0 2px 8px rgba(0,0,0,.5)';d.appendChild(e);});
 (S.cursor||[]).forEach(function(t){var p=P(t);var e=document.createElement('div');e.style.cssText='position:absolute;left:'+(p[0]-4)+'px;top:'+(p[1]-2)+'px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.6))';
   e.innerHTML='<svg width="34" height="46" viewBox="0 0 17 23"><path d="M1 1 L1 18 L5.5 14 L9 21.5 L12 20 L8.6 12.8 L14.5 12.5 Z" fill="white" stroke="#111" stroke-width="1.3" stroke-linejoin="round"/></svg>'+(t[2]?'<div style="position:absolute;left:22px;top:-10px;background:#fff;color:#111;font:800 12px sans-serif;border-radius:6px;padding:2px 5px;white-space:nowrap">'+t[2]+'</div>':'');d.appendChild(e);});
 (S.keys||[]).forEach(function(k){var p=P(k);var e=document.createElement('div');e.style.cssText='position:absolute;left:'+p[0]+'px;top:'+p[1]+'px;transform:translate(-50%,-50%);display:flex;gap:6px';
   e.innerHTML=k[2].split(' ').map(function(x){return '<span style="min-width:38px;height:38px;padding:0 9px;display:grid;place-items:center;background:#f4f4f4;color:#111;border-radius:8px;border-bottom:4px solid #9a9a9a;font:800 17px sans-serif;box-shadow:0 2px 6px rgba(0,0,0,.5)">'+x+'</span>';}).join('');d.appendChild(e);});
 (S.labels||[]).forEach(function(l){var p=P(l);var e=document.createElement('div');var a=l[3]||'c';
   var tx=a.indexOf('l')>=0?'0':a.indexOf('r')>=0?'-100%':'-50%',ty=a.indexOf('t')>=0?'0':a.indexOf('b')>=0?'-100%':'-50%';
   e.style.cssText='position:absolute;left:'+p[0]+'px;top:'+p[1]+'px;transform:translate('+tx+','+ty+');background:'+acc+';color:#1b1400;font-weight:800;font-size:'+(S.fs||19)+'px;line-height:1.25;padding:7px 12px;border-radius:10px;box-shadow:0 3px 10px rgba(0,0,0,.55);white-space:pre;text-align:center;max-width:'+(W*.9)+'px';
   e.textContent=l[2];d.appendChild(e);});
 (S.nums||[]).forEach(function(l){var p=P(l);var e=document.createElement('div');e.style.cssText='position:absolute;left:'+(p[0]-17)+'px;top:'+(p[1]-17)+'px;width:34px;height:34px;border-radius:50%;background:'+acc+';color:#1b1400;font:900 19px sans-serif;display:grid;place-items:center;box-shadow:0 2px 6px rgba(0,0,0,.5)';e.textContent=l[2];d.appendChild(e);});
 document.body.appendChild(d);
};
