(function(){
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let root,lb,lbList=[],lbI=0;
function showLb(){lb.querySelector('img').src=lbList[lbI];const v=lbList.length>1?'visible':'hidden';lb.querySelector('.pv-lb-prev').style.visibility=v;lb.querySelector('.pv-lb-next').style.visibility=v;}
function openLb(list,i){lbList=list;lbI=i;showLb();lb.classList.add('open');}
function closeLb(){lb.classList.remove('open');}
function stepLb(d){lbI=(lbI+d+lbList.length)%lbList.length;showLb();}
function ensure(){
  if(root)return;
  root=document.createElement('div');
  root.className='pv-backdrop';
  root.innerHTML='<div class="pv-card" role="dialog" aria-modal="true"></div>';
  document.body.appendChild(root);
  root.addEventListener('click',e=>{if(e.target===root||e.target.closest('[data-pv-close]'))close();});
  lb=document.createElement('div');lb.className='pv-lb';
  lb.innerHTML='<button class="pv-lb-x" type="button" aria-label="Close">×</button><button class="pv-lb-prev" type="button" aria-label="Previous">‹</button><img alt="" draggable="false"><button class="pv-lb-next" type="button" aria-label="Next">›</button>';
  document.body.appendChild(lb);
  lb.addEventListener('click',e=>{if(e.target.closest('.pv-lb-x')||e.target===lb)closeLb();else if(e.target.closest('.pv-lb-prev'))stepLb(-1);else if(e.target.closest('.pv-lb-next'))stepLb(1);});
  let sx=null;lb.addEventListener('pointerdown',e=>{sx=e.clientX;});
  lb.addEventListener('pointerup',e=>{if(sx!=null&&Math.abs(e.clientX-sx)>50)stepLb(e.clientX<sx?1:-1);sx=null;});
  document.addEventListener('keydown',e=>{
    if(lb.classList.contains('open')){if(e.key==='Escape')closeLb();else if(e.key==='ArrowLeft')stepLb(-1);else if(e.key==='ArrowRight')stepLb(1);return;}
    if(e.key==='Escape')close();
  });
}
function close(){if(root){root.classList.remove('open');root.querySelectorAll('video').forEach(v=>v.pause());try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}}}
function video(url){
  const yt=String(url).match(/(?:youtu\.be\/|v=)([\w-]{11})/);
  return yt?`<iframe src="https://www.youtube.com/embed/${yt[1]}" allowfullscreen loading="lazy"></iframe>`
           :`<video src="${esc(url)}" controls playsinline preload="metadata"></video>`;
}
function spin(el){
  const imgs=[...el.querySelectorAll('img')],n=imgs.length;
  let pos=0,x0=null,p0=0;
  const show=v=>{pos=((v%n)+n)%n;const i=Math.floor(pos),j=(i+1)%n,f=pos-i;
    imgs.forEach((im,k)=>im.style.opacity=k===i?1-f:k===j?f:0);};
  show(0);
  el.addEventListener('pointerdown',e=>{x0=e.clientX;p0=pos;el.setPointerCapture(e.pointerId);});
  el.addEventListener('pointermove',e=>{if(x0!==null)show(p0-(e.clientX-x0)/el.clientWidth*n);});
  const end=()=>{x0=null;};
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
}
/* Видео вращения: крутится само, а при движении мыши кадры листаются вручную */
function scrub(box){
  const v=box.querySelector('video');if(!v)return;
  v.muted=true;v.loop=true;v.playsInline=true;
  const play=()=>v.play().catch(()=>{});
  v.addEventListener('loadeddata',play);play();
  let target=null,raf=0;
  const apply=()=>{raf=0;if(target==null)return;
    if(v.duration&&!v.seeking){v.currentTime=target;target=null;}else raf=requestAnimationFrame(apply);};
  const at=e=>{const r=box.getBoundingClientRect();return Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));};
  const move=e=>{v.pause();if(v.duration){target=at(e)*v.duration*0.999;if(!raf)raf=requestAnimationFrame(apply);}};
  box.addEventListener('pointermove',move);
  box.addEventListener('pointerdown',move);
  ['pointerleave','pointerup','pointercancel'].forEach(ev=>box.addEventListener(ev,play));
}
window.openProductView=function(p){
  ensure();
  try{history.replaceState(null,'','#product-'+encodeURIComponent(p.id))}catch(e){}
  const oos=Array.isArray(p.out_of_stock)?p.out_of_stock:[];
  const colors=(Array.isArray(p.colors)&&p.colors.length)?p.colors:[{name:'',images:[p.image_url||p.image].filter(Boolean)}];
  const sizes=Array.isArray(p.sizes)?p.sizes:String(p.sizes||'').split(',').map(s=>s.trim()).filter(Boolean);
  const frames=Array.isArray(p.spin_images)?p.spin_images:[];
  let ci=0,size='';
  const card=root.querySelector('.pv-card');
  function render(){
    const c=colors[ci],imgs=(c.images||[]).slice(0,6);
    const photos=imgs.length?imgs.map((u,i)=>`<div class="pv-photo" data-i="${i}"><img src="${esc(u)}" alt="${esc(p.name)}" draggable="false" loading="${i?'lazy':'eager'}" decoding="async"></div>`).join(''):'<div class="pv-photo"><div class="product-placeholder">👟</div></div>';
    const spinCell=c.spin_video?`<div class="pv-cell pv-spinvideo"><video src="${esc(c.spin_video)}" muted loop playsinline autoplay preload="auto"></video></div>`:'';
    const linkCell=p.video_url?`<div class="pv-cell pv-linkvideo">${video(p.video_url)}</div>`:'';
    const right=(spinCell||linkCell)?`<div class="pv-right">${spinCell}${linkCell}</div>`:'';
    card.innerHTML=`<button class="close-button pv-x" data-pv-close type="button" aria-label="Close">×</button>
    <div class="pv-top"><div class="pv-media ${right?'':'noright'}"><div class="pv-photos-wrap"><div class="pv-photos">${photos}</div>${imgs.length>1?'<button class="pv-arrow pv-prev" type="button" aria-label="Previous photo">‹</button><button class="pv-arrow pv-next" type="button" aria-label="Next photo">›</button><span class="pv-count"></span>':''}</div>${right}</div>
    <div class="pv-info">
      <span class="kicker">${esc(p.category)}</span>
      ${p.badge?`<span class="pv-badge">${esc(p.badge)}</span>`:''}
      <h2>${esc(p.name)}</h2>
      <strong class="pv-price">RM ${Number(p.price||0).toFixed(2)}</strong>
      <p>${esc(p.description)}</p>
      ${colors.length>1?`<h4>Colours${c.name?': '+esc(c.name):''}</h4><div class="pv-colors">${colors.map((x,k)=>`<button type="button" data-color="${k}" class="${k===ci?'on':''}" aria-label="${esc(x.name)}"><img src="${esc((x.images||[])[0]||'')}" alt="${esc(x.name)}"></button>`).join('')}</div>`:''}
      ${sizes.length?`<h4>Sizes</h4><div class="pv-sizes">${sizes.map(s=>`<button type="button" data-size="${esc(s)}" class="${s===size?'on':''}${oos.includes(s)?' out':''}"${oos.includes(s)?' disabled':''}>${esc(s)}</button>`).join('')}</div>`:''}
      <button class="button button-dark full-button" data-add type="button">ADD TO BAG <span>+</span></button>
      <button class="pv-share" data-share type="button">COPY LINK</button>
    </div></div>
    ${frames.length>1?`<section class="pv-spin-wrap"><span class="kicker">DRAG TO ROTATE</span><div class="pv-spin">${frames.map(u=>`<img src="${esc(u)}" alt="" draggable="false">`).join('')}</div></section>`:''}`;
    const sp=card.querySelector('.pv-spin');if(sp)spin(sp);
    const sv=card.querySelector('.pv-spinvideo');if(sv)scrub(sv);
    if(matchMedia('(hover: hover)').matches){
      card.querySelectorAll('.pv-photo[data-i]').forEach(box=>{
        const im=box.querySelector('img');if(!im)return;
        box.addEventListener('mousemove',e=>{const r=box.getBoundingClientRect();im.style.transformOrigin=((e.clientX-r.left)/r.width*100)+'% '+((e.clientY-r.top)/r.height*100)+'%';im.style.transform='scale(1.9)';});
        box.addEventListener('mouseleave',()=>{im.style.transform='';});
      });
    }
    const ph=card.querySelector('.pv-photos'),cnt=card.querySelector('.pv-count');
    if(ph&&cnt){
      const n=ph.children.length,step=()=>(ph.children[0].offsetWidth||ph.clientWidth)+(innerWidth>900?2:0);
      const vis=()=>Math.max(1,Math.round(ph.clientWidth/step()));
      const upd=()=>{const i=Math.round(ph.scrollLeft/step()),v=vis();cnt.textContent=v>1?`${i+1}–${Math.min(n,i+v)} / ${n}`:`${i+1} / ${n}`;};
      ph.addEventListener('scroll',upd,{passive:true});upd();
      if(n<=vis()){card.querySelectorAll('.pv-arrow,.pv-count').forEach(x=>x.style.display='none');}
      card.querySelector('.pv-prev').addEventListener('click',()=>ph.scrollBy({left:-step(),behavior:'smooth'}));
      card.querySelector('.pv-next').addEventListener('click',()=>ph.scrollBy({left:step(),behavior:'smooth'}));
    }
  }
  card.onclick=e=>{
    const pho=e.target.closest('.pv-photo[data-i]');
    if(pho&&!e.target.closest('button')){openLb((colors[ci].images||[]).slice(0,6),+pho.dataset.i);return;}
    const t=e.target.closest('button');if(!t)return;
    if(t.dataset.color!==undefined){ci=+t.dataset.color;render();}
    else if(t.dataset.size!==undefined){size=t.dataset.size;render();}
    else if(t.hasAttribute('data-share')){
      const url=location.origin+location.pathname+'#product-'+encodeURIComponent(p.id);
      (navigator.clipboard?navigator.clipboard.writeText(url):Promise.reject()).then(()=>{t.textContent='LINK COPIED ✓';},()=>{prompt('Copy this link:',url);});
    }
    else if(t.hasAttribute('data-add')){
      if(sizes.length&&!size){alert('Please choose a size');return;}
      document.dispatchEvent(new CustomEvent('pv-add',{detail:{product:p,size,color:colors[ci].name}}));
      close();
    }
  };
  render();root.classList.add('open');card.scrollTop=0;
};
})();
