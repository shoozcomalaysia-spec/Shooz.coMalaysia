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
  let ci=0,ii=0,size='';
  const card=root.querySelector('.pv-card');
  function bindGallery(){
    const imgs=colors[ci].images||[];
    imgs.forEach(u=>{const im=new Image();im.src=u;});
    const main=card.querySelector('.pv-main'),thumbs=[...card.querySelectorAll('.pv-thumbs button')];
    const set=k=>{
      if(k===ii||!imgs[k])return;
      ii=k;
      const im=main.querySelector('img');if(im)im.src=imgs[k];
      thumbs.forEach((b,j)=>b.classList.toggle('on',j===k));
      if(thumbs[k])thumbs[k].scrollIntoView({block:'nearest',inline:'nearest'});
    };
    thumbs.forEach((b,k)=>b.addEventListener('mouseenter',()=>set(k)));
    main.addEventListener('mousemove',e=>{
      if(imgs.length<2)return;
      const r=main.getBoundingClientRect();
      set(Math.max(0,Math.min(imgs.length-1,Math.floor((e.clientX-r.left)/r.width*imgs.length))));
    });
  }
  function render(){
    const c=colors[ci],imgs=c.images||[];
    card.innerHTML=`<button class="close-button pv-x" data-pv-close type="button" aria-label="Close">×</button>
    <div class="pv-top"><div class="pv-gallery">
      <div class="pv-main">${imgs[ii]?`<img src="${esc(imgs[ii])}" alt="${esc(p.name)}">`:'<div class="product-placeholder">👟</div>'}</div>
      <div class="pv-thumbs">${imgs.map((u,k)=>`<button type="button" data-img="${k}" class="${k===ii?'on':''}"><img src="${esc(u)}" alt=""></button>`).join('')}</div>
    </div>
    <div class="pv-info">
      <span class="kicker">${esc(p.category)}</span>
      ${p.badge?`<span class="pv-badge">${esc(p.badge)}</span>`:''}
      <h2>${esc(p.name)}</h2>
      <strong class="pv-price">RM ${Number(p.price||0).toFixed(2)}</strong>
      <p>${esc(p.description)}</p>
      ${colors.length>1?`<h4>Colours${c.name?': '+esc(c.name):''}</h4><div class="pv-colors">${colors.map((x,k)=>`<button type="button" data-color="${k}" class="${k===ci?'on':''}"><img src="${esc((x.images||[])[0]||'')}" alt="${esc(x.name)}"></button>`).join('')}</div>`:''}
      ${sizes.length?`<h4>Size</h4><div class="pv-sizes">${sizes.map(s=>`<button type="button" data-size="${esc(s)}" class="${s===size?'on':''}">${esc(s)}</button>`).join('')}</div>`:''}
      <button class="button button-dark full-button" data-add type="button">ADD TO BAG <span>+</span></button>
    </div></div>
    ${p.video_url?`<section class="pv-video">${video(p.video_url)}</section>`:''}
    ${frames.length>1?`<section class="pv-spin-wrap"><span class="kicker">DRAG TO ROTATE</span><div class="pv-spin">${frames.map(u=>`<img src="${esc(u)}" alt="" draggable="false">`).join('')}</div></section>`:''}`;
    const sp=card.querySelector('.pv-spin');if(sp)spin(sp);
    bindGallery();
  }
  card.onclick=e=>{
    const t=e.target.closest('button');if(!t)return;
    if(t.dataset.img!==undefined){ii=+t.dataset.img;render();}
    else if(t.dataset.color!==undefined){ci=+t.dataset.color;ii=0;render();}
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
