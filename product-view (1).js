(function(){
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let root;
function ensure(){
  if(root)return;
  root=document.createElement('div');
  root.className='pv-backdrop';
  root.innerHTML='<div class="pv-card" role="dialog" aria-modal="true"></div>';
  document.body.appendChild(root);
  root.addEventListener('click',e=>{if(e.target===root||e.target.closest('[data-pv-close]'))close();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
}
function close(){if(root){root.classList.remove('open');root.querySelectorAll('video').forEach(v=>v.pause());}}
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
window.openProductView=function(p){
  ensure();
  const colors=(Array.isArray(p.colors)&&p.colors.length)?p.colors:[{name:'',images:[p.image_url||p.image].filter(Boolean)}];
  const sizes=Array.isArray(p.sizes)?p.sizes:String(p.sizes||'').split(',').map(s=>s.trim()).filter(Boolean);
  const frames=Array.isArray(p.spin_images)?p.spin_images:[];
  let ci=0,ai=0,size='';
  const card=root.querySelector('.pv-card');
  function bindAngles(){
    (colors[ci].images||[]).forEach(u=>{const im=new Image();im.src=u;});
    const box=card.querySelector('.pv-angle');if(!box)return;
    const imgs=[...box.querySelectorAll('img')],n=imgs.length;
    const show=v=>{const i=Math.floor(v),j=Math.min(i+1,n-1),f=v-i;imgs.forEach((im,k)=>im.style.opacity=k===i?(i===j?1:1-f):k===j?f:0)};
    show(0);
    if(n<2)return;
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const speed=(n-1)/3000; /* один проход за 3 секунды, туда и обратно 6 секунд */
    let pos=0,dir=1,hover=false,last=0;
    const at=e=>{const r=box.getBoundingClientRect();return Math.max(0,Math.min(n-1,(e.clientX-r.left)/r.width*(n-1)))};
    box.addEventListener('pointermove',e=>{hover=true;pos=at(e);show(pos)});
    box.addEventListener('pointerdown',e=>{hover=true;pos=at(e);show(pos)});
    ['pointerleave','pointerup','pointercancel'].forEach(ev=>box.addEventListener(ev,()=>{hover=false}));
    const tick=t=>{
      if(!box.isConnected||!root.classList.contains('open'))return;
      if(!hover&&!reduce){
        pos+=dir*speed*Math.min(t-last,50);
        if(pos>=n-1){pos=n-1;dir=-1}else if(pos<=0){pos=0;dir=1}
        show(pos);
      }
      last=t;requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  function render(){
    const c=colors[ci],imgs=c.images||[],angles=imgs.slice(1);
    const photos=!imgs.length?'<div class="pv-photo"><div class="product-placeholder">👟</div></div>'
      :`<div class="pv-photo"><img src="${esc(imgs[0])}" alt="${esc(p.name)}"></div>${angles.length?`<div class="pv-photo pv-angle">${angles.map(u=>`<img src="${esc(u)}" alt="${esc(p.name)}" draggable="false">`).join('')}</div>`:''}`;
    card.innerHTML=`<button class="close-button pv-x" data-pv-close type="button" aria-label="Close">×</button>
    <div class="pv-top"><div class="pv-photos ${angles.length?'two':'one'}">${photos}</div>
    <div class="pv-info">
      <span class="kicker">${esc(p.category)}</span>
      ${p.badge?`<span class="pv-badge">${esc(p.badge)}</span>`:''}
      <h2>${esc(p.name)}</h2>
      <strong class="pv-price">RM ${Number(p.price||0).toFixed(2)}</strong>
      <p>${esc(p.description)}</p>
      ${colors.length>1?`<h4>Colours${c.name?': '+esc(c.name):''}</h4><div class="pv-colors">${colors.map((x,k)=>`<button type="button" data-color="${k}" class="${k===ci?'on':''}" aria-label="${esc(x.name)}"><img src="${esc((x.images||[])[0]||'')}" alt="${esc(x.name)}"></button>`).join('')}</div>`:''}
      ${sizes.length?`<h4>Sizes</h4><div class="pv-sizes">${sizes.map(s=>`<button type="button" data-size="${esc(s)}" class="${s===size?'on':''}">${esc(s)}</button>`).join('')}</div>`:''}
      <button class="button button-dark full-button" data-add type="button">ADD TO BAG <span>+</span></button>
    </div></div>
    ${p.video_url?`<section class="pv-video">${video(p.video_url)}</section>`:''}
    ${frames.length>1?`<section class="pv-spin-wrap"><span class="kicker">DRAG TO ROTATE</span><div class="pv-spin">${frames.map(u=>`<img src="${esc(u)}" alt="" draggable="false">`).join('')}</div></section>`:''}`;
    const sp=card.querySelector('.pv-spin');if(sp)spin(sp);
    bindAngles();
  }
  card.onclick=e=>{
    const t=e.target.closest('button');if(!t)return;
    if(t.dataset.color!==undefined){ci=+t.dataset.color;ai=0;render();}
    else if(t.dataset.size!==undefined){size=t.dataset.size;render();}
    else if(t.hasAttribute('data-add')){
      if(sizes.length&&!size){alert('Please choose a size');return;}
      document.dispatchEvent(new CustomEvent('pv-add',{detail:{product:p,size,color:colors[ci].name}}));
      close();
    }
  };
  render();root.classList.add('open');card.scrollTop=0;
};
})();
