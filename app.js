(() => {
  'use strict';
  const cfg = window.SHOOZ_CONFIG || {};
  const configured = window.supabase && cfg.supabaseUrl && cfg.supabaseAnonKey && !cfg.supabaseUrl.startsWith('YOUR_') && !cfg.supabaseAnonKey.startsWith('YOUR_');
  const db = configured ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey) : null;
  const phone = cfg.whatsappNumber || '60116392328';
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const money = value => 'RM ' + Number(value || 0).toFixed(2);
  const demo = [
    {id:'demo-1',name:'Pace Runner',category:'Running',price:189,sizes:['36','37','38','39','40','41'],tag:'New season',image_url:'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=900&q=85',description:'Light, versatile comfort for everyday miles.',active:true},
    {id:'demo-2',name:'Street Form',category:'Lifestyle',price:159,sizes:['36','37','38','39','40'],tag:'Everyday',image_url:'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85',description:'A clean classic made for daily rotation.',active:true},
    {id:'demo-3',name:'Court One',category:'Lifestyle',price:179,sizes:['37','38','39','40','41'],tag:'Shooz pick',image_url:'https://images.unsplash.com/photo-1495555961986-6d4c1ecb7be3?auto=format&fit=crop&w=900&q=85',description:'Easy-going shape with all-day comfort.',active:true},
    {id:'demo-4',name:'Motion Flex',category:'Training',price:209,sizes:['37','38','39','40','41','42'],tag:'Move freely',image_url:'https://images.unsplash.com/photo-1460353581641-37baddab0fa2?auto=format&fit=crop&w=900&q=85',description:'Flexible support for your training routine.',active:true}
  ];
  let products = [], cart = readCart(), activeCategory = 'All', adminUser = null;
  function readCart(){try{return JSON.parse(localStorage.getItem('shooz-cart-v2')||'[]')}catch{return[]}}
  function saveCart(){localStorage.setItem('shooz-cart-v2',JSON.stringify(cart));renderBag()}
  function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2600)}
  function openModal(id){$(id).classList.add('open')}
  function closeModal(id){$(id).classList.remove('open')}
  function openBag(){ $('#bag-drawer').classList.add('open');$('#bag-drawer').setAttribute('aria-hidden','false');$('#drawer-backdrop').classList.add('open');renderBag() }
  function closeBag(){ $('#bag-drawer').classList.remove('open');$('#bag-drawer').setAttribute('aria-hidden','true');$('#drawer-backdrop').classList.remove('open') }
  async function loadProducts(){
    if(!db){products=demo;renderProducts();showSetupWarning();return}
    const {data,error}=await db.from('products').select('id,name,category,price,sizes,tag,image_url,description,active,colors,video_url,spin_images,out_of_stock').eq('active',true).order('created_at',{ascending:false});
    if(error){products=demo;renderProducts();toast('Could not load store catalogue. Check the Supabase setup.');return}
    products=data||[];renderProducts();afterLoad();
  }
  function afterLoad(){
    try{
      const base=location.origin+location.pathname;
      const ld={'@context':'https://schema.org','@graph':products.map(p=>({'@type':'Product',name:p.name,description:p.description||'',image:[p.image_url].filter(Boolean),category:p.category||'',offers:{'@type':'Offer',priceCurrency:'MYR',price:Number(p.price||0).toFixed(2),availability:(p.sizes||[]).some(s=>!(p.out_of_stock||[]).includes(s))?'https://schema.org/InStock':'https://schema.org/OutOfStock',url:base+'#product-'+encodeURIComponent(p.id)}}))};
      let el=document.getElementById('ld-products');
      if(!el){el=document.createElement('script');el.type='application/ld+json';el.id='ld-products';document.head.appendChild(el)}
      el.textContent=JSON.stringify(ld);
    }catch(e){}
    const m=location.hash.match(/^#product-(.+)$/);
    if(m){const p=products.find(x=>String(x.id)===decodeURIComponent(m[1]));if(p&&window.openProductView)openProductView({...p,badge:p.tag});}
  }
  function showSetupWarning(){const host=$('#product-grid');const warning=document.createElement('p');warning.className='setup-warning';warning.style.gridColumn='1/-1';warning.innerHTML='Preview mode: connect the Supabase project in <code>config.js</code> to publish products, save orders and enable administrator controls. See <code>README.md</code>.';host.prepend(warning)}
  function renderProducts(){
    const grid=$('#product-grid');let list=products.filter(p=>activeCategory==='All'||p.category===activeCategory);
    const sort=$('#sort-products').value;if(sort==='price-low')list.sort((a,b)=>a.price-b.price);if(sort==='price-high')list.sort((a,b)=>b.price-a.price);if(sort==='name')list.sort((a,b)=>a.name.localeCompare(b.name));
    if(!list.length){grid.innerHTML='<div class="empty-products">No shoes in this collection yet. Check back soon.</div>';return}
    grid.innerHTML=list.map(p=>`<article class="product-card"><div class="product-image-wrap">${p.image_url?`<img class="product-image" src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy">`:'<div class="product-placeholder" aria-hidden="true">✳</div>'}<span class="product-tag">${esc(p.tag||p.category||'Shooz pick')}</span><button class="product-add" type="button" data-add="${esc(p.id)}" aria-label="Add ${esc(p.name)} to bag">+</button></div><div class="product-meta"><div class="product-meta-top"><h3>${esc(p.name)}</h3><span class="product-price">${money(p.price)}</span></div><span class="product-category">${esc(p.category||'Shooz collection')}</span><select class="product-size-select" aria-label="Choose size for ${esc(p.name)}" data-size="${esc(p.id)}"><option value="">SELECT SIZE</option>${(p.sizes||[]).map(size=>`<option value="${esc(size)}"${(p.out_of_stock||[]).includes(size)?' disabled':''}>EU ${esc(size)}${(p.out_of_stock||[]).includes(size)?' (sold out)':''}</option>`).join('')}</select></div></article>`).join('');
    $$('[data-add]',grid).forEach(btn=>btn.addEventListener('click',()=>{const id=btn.dataset.add,size=$(`[data-size="${CSS.escape(id)}"]`,grid)?.value;if(!size){toast('Choose your size first');$(`[data-size="${CSS.escape(id)}"]`,grid)?.focus();return}cart.push({id,size});saveCart();toast('Added to your bag')}));
  }
  function renderBag(){
    $('#bag-count').textContent=cart.length;$('#drawer-count').textContent=`(${cart.length})`;
    const rows=cart.map((item,index)=>({item,index,product:products.find(p=>String(p.id)===String(item.id))})).filter(x=>x.product);
    $('#bag-items').innerHTML=rows.length?rows.map(({item,index,product:p})=>`<div class="bag-row"><img class="bag-thumb" src="${esc(p.image_url||'')}" alt=""><div><h3>${esc(p.name)}</h3><p>${item.color?esc(item.color)+' · ':''}EU ${esc(item.size)} · ${money(p.price)}</p><button class="remove-item" data-remove="${index}" type="button">REMOVE</button></div><strong>${money(p.price)}</strong></div>`).join(''):'<p class="bag-empty">Your bag is waiting for its first pair.</p>';
    const total=rows.reduce((sum,row)=>sum+Number(row.product.price||0),0);$('#bag-total').textContent=money(total);
    $$('[data-remove]').forEach(btn=>btn.addEventListener('click',()=>{cart.splice(Number(btn.dataset.remove),1);saveCart()}));
  }
  function orderItems(){return cart.map(item=>{const p=products.find(product=>String(product.id)===String(item.id));return p?{product_id:p.id,name:p.name,size:item.size,color:item.color||'',price:Number(p.price),quantity:1}:null}).filter(Boolean)}
  async function submitOrder(event){
    event.preventDefault();if(!cart.length){toast('Your bag is empty');return}
    const form=new FormData(event.currentTarget),items=orderItems();if(!items.length){toast('Your bag needs refreshing. Please add your shoes again.');return}
    const order={customer_name:String(form.get('customer_name')).trim(),phone:String(form.get('phone')).trim(),address:String(form.get('address')).trim(),payment_method:String(form.get('payment_method')),items,total:items.reduce((sum,item)=>sum+item.price*item.quantity,0),status:'new'};
    if(db){const {error}=await db.from('orders').insert(order);if(error){toast('Order could not be saved. Please contact us on WhatsApp.');return}}
    const message=`Hello Shooz.coMalaysia! I sent an order request${db?' on your website':''}.\n\nName: ${order.customer_name}\nPhone: ${order.phone}\nDelivery: ${order.address}\n\n${items.map(i=>`• ${i.name}${i.color?' ('+i.color+')':''} — EU ${i.size} — ${money(i.price)}`).join('\n')}\n\nSubtotal: ${money(order.total)}\nPreferred payment: ${order.payment_method}\n\nPlease confirm stock, delivery fee and secure payment instructions.`;
    cart=[];saveCart();event.currentTarget.reset();closeModal('#checkout-modal');closeBag();window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`,'_blank','noopener');toast('Order request sent to WhatsApp');
  }
  function loginView(message=''){return `<div class="login-card">${message?`<div class="setup-warning">${esc(message)}</div>`:''}<p>Sign in with the administrator account configured for this store.</p><form id="login-form" class="admin-login-form"><label>Email<input type="email" name="email" autocomplete="username" required></label><label>Password<input type="password" name="password" autocomplete="current-password" required></label><button class="button button-dark full-button" type="submit">SIGN IN <span>→</span></button></form><p class="form-disclaimer">Admin accounts are created securely in Supabase. There is no public admin sign-up.</p></div>`}
  function adminShell(){return `<div class="admin-layout"><aside class="admin-sidebar"><p>Signed in as<br><strong>${esc(adminUser?.email||'Store admin')}</strong></p><button class="admin-nav-button active" data-admin-tab="products" type="button">Products</button><button class="admin-nav-button" data-admin-tab="orders" type="button">Order requests</button><button class="admin-nav-button" id="admin-signout" type="button">Sign out</button></aside><div class="admin-main" id="admin-main"></div></div>`}
  async function isAdmin(user){if(!user||!db)return false;const {data,error}=await db.from('admin_users').select('user_id').eq('user_id',user.id).maybeSingle();return !error&&!!data}
  async function openAdmin(){openModal('#admin-modal');const area=$('#admin-content');if(!db){area.innerHTML=loginView('Supabase is not configured. Complete the setup in README.md before administrator sign-in is available.');return}area.innerHTML='<p class="admin-empty">Checking administrator access…</p>';const {data:{session}}=await db.auth.getSession();if(session&&await isAdmin(session.user)){adminUser=session.user;area.innerHTML=adminShell();bindAdmin();showAdminProducts()}else{if(session)await db.auth.signOut();area.innerHTML=loginView()};bindLogin()}
  function bindLogin(){const form=$('#login-form');if(!form)return;form.addEventListener('submit',async e=>{e.preventDefault();const fd=new FormData(form);const {data,error}=await db.auth.signInWithPassword({email:fd.get('email'),password:fd.get('password')});if(error){$('#admin-content').innerHTML=loginView('Sign-in failed. Check your credentials and that this account has been added as a store administrator.');bindLogin();return}if(!await isAdmin(data.user)){await db.auth.signOut();$('#admin-content').innerHTML=loginView('This account is not authorized as a Shooz administrator.');bindLogin();return}adminUser=data.user;$('#admin-content').innerHTML=adminShell();bindAdmin();showAdminProducts()})}
  function bindAdmin(){$$('[data-admin-tab]').forEach(btn=>btn.addEventListener('click',()=>{$$('[data-admin-tab]').forEach(b=>b.classList.toggle('active',b===btn));btn.dataset.adminTab==='products'?showAdminProducts():showAdminOrders()}));$('#admin-signout')?.addEventListener('click',async()=>{await db.auth.signOut();adminUser=null;$('#admin-content').innerHTML=loginView();bindLogin()})}
  async function showAdminProducts(){
    const host=$('#admin-main');host.innerHTML='<p class="admin-empty">Loading products…</p>';const {data,error}=await db.from('products').select('*').order('created_at',{ascending:false});if(error){host.innerHTML=`<p class="setup-warning">Could not load products: ${esc(error.message)}</p>`;return}
    products=data||[];host.innerHTML=`<div class="admin-topline"><div><span class="kicker">CATALOGUE CONTROL</span><h3>Products <small>(${products.length})</small></h3></div><div class="admin-actions"><button class="small-button" id="admin-refresh" type="button">REFRESH</button><button class="small-button dark" id="new-product" type="button">+ ADD PRODUCT</button></div></div><form class="admin-product-form" id="admin-product-form" hidden><input type="hidden" name="id"><label>Product name<input name="name" required maxlength="120"></label><label>Category<select name="category"><option>Lifestyle</option><option>Running</option><option>Training</option><option>Other</option></select></label><label>Price (MYR)<input name="price" type="number" min="0" step="0.01" required></label><label>Sizes, comma separated<input name="sizes" placeholder="36, 37, 38, 39" required></label><label>Badge<input name="tag" maxlength="40" placeholder="New season"></label><input name="existing_image" type="hidden"><label class="wide">Description<textarea name="description" rows="2" maxlength="500"></textarea></label><label>Video link (YouTube or .mp4)<input name="video_url" placeholder="https://..."></label><label>Or upload a video file (MP4, up to 50 MB)<input name="video_file" type="file" accept="video/mp4,video/webm"></label><label class="wide">Out of stock sizes, comma separated<input name="out_of_stock" placeholder="39, 42"></label><div class="wide"><strong class="cb-title">Colours, photos and sizes</strong><p class="form-disclaimer">Up to 6 photos per colour (photo 1 is also the small colour window). The rotation video turns when the mouse moves over it.</p><div id="color-blocks"></div><button class="small-button" id="add-color" type="button">+ ADD COLOUR</button></div><div class="form-actions wide"><button class="small-button dark" type="submit">SAVE PRODUCT</button><button class="small-button" id="cancel-product" type="button">CANCEL</button></div></form><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>PHOTO</th><th>PRODUCT</th><th>PRICE</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>${products.length?products.map(p=>`<tr><td>${p.image_url?`<img src="${esc(p.image_url)}" alt="">`:'—'}</td><td><strong>${esc(p.name)}</strong><br>${esc(p.category||'')} · Sizes ${(p.sizes||[]).map(esc).join(', ')}</td><td>${money(p.price)}</td><td><span class="status-pill ${p.active?'':'off'}">${p.active?'LIVE':'HIDDEN'}</span></td><td><div class="admin-actions"><button class="small-button" data-edit-product="${esc(p.id)}" type="button">EDIT</button><button class="small-button" data-toggle-product="${esc(p.id)}" type="button">${p.active?'HIDE':'PUBLISH'}</button><button class="small-button" data-delete-product="${esc(p.id)}" type="button">DELETE</button></div></td></tr>`).join(''):'<tr><td colspan="5" class="admin-empty">No products yet. Add your first product.</td></tr>'}</tbody></table></div>`;
    $('#admin-refresh').onclick=showAdminProducts;$('#new-product').onclick=()=>{const f=$('#admin-product-form');f.hidden=false;f.reset();f.elements.id.value='';f.elements.existing_image.value='';renderColorBlocks([{name:'',images:[]}]);f.scrollIntoView({behavior:'smooth',block:'center'})};$('#cancel-product').onclick=()=>$('#admin-product-form').hidden=true;$('#admin-product-form').onsubmit=saveProduct;bindColorBlocks();
    $$('[data-edit-product]').forEach(b=>b.onclick=()=>{const p=products.find(x=>String(x.id)===b.dataset.editProduct),f=$('#admin-product-form');if(!p)return;f.hidden=false;f.elements.id.value=p.id;f.elements.name.value=p.name;f.elements.category.value=p.category||'Lifestyle';f.elements.price.value=p.price;f.elements.sizes.value=(p.sizes||[]).join(', ');f.elements.tag.value=p.tag||'';f.elements.description.value=p.description||'';f.elements.video_url.value=p.video_url||'';f.elements.out_of_stock.value=(p.out_of_stock||[]).join(', ');f.elements.existing_image.value=p.image_url||'';renderColorBlocks(Array.isArray(p.colors)&&p.colors.length?p.colors:[{name:'',images:p.image_url?[p.image_url]:[]}]);f.scrollIntoView({behavior:'smooth',block:'center'})});
    $$('[data-toggle-product]').forEach(b=>b.onclick=async()=>{const p=products.find(x=>String(x.id)===b.dataset.toggleProduct);if(!p)return;const {error}=await db.from('products').update({active:!p.active}).eq('id',p.id);if(error)toast(error.message);else{toast(p.active?'Product hidden':'Product published');await showAdminProducts();await loadProducts()}});
    $$('[data-delete-product]').forEach(b=>b.onclick=async()=>{const p=products.find(x=>String(x.id)===b.dataset.deleteProduct);if(!p||!confirm(`Delete “${p.name}” permanently?`))return;const {error}=await db.from('products').delete().eq('id',p.id);if(error)toast(error.message);else{toast('Product deleted');await showAdminProducts();await loadProducts()}});
  }
  async function uploadImage(file){
    if(file.size>8*1024*1024){toast('Choose an image smaller than 8 MB');return null}
    const ext=(file.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg',path=`${crypto.randomUUID()}.${ext}`;
    const {error}=await db.storage.from('product-images').upload(path,file,{upsert:true,contentType:file.type});
    if(error){toast('Photo upload failed: '+error.message);return null}
    return db.storage.from('product-images').getPublicUrl(path).data.publicUrl;
  }
  async function uploadMany(files){const out=[];for(const f of files){if(!f||!f.size)continue;const u=await uploadImage(f);if(!u)return null;out.push(u)}return out}
  function colorBlock(c){
    const imgs=c.images||[];
    return `<div class="color-block"><div class="cb-head"><input class="cb-name" placeholder="Colour name, e.g. Black" value="${esc(c.name||'')}"><button type="button" class="small-button cb-remove">REMOVE COLOUR</button></div><div class="cb-slots">${[0,1,2,3,4,5].map(i=>`<label class="cb-slot${imgs[i]?' has':''}" data-url="${esc(imgs[i]||'')}">${imgs[i]?`<img src="${esc(imgs[i])}" alt="">`:'<span>+</span>'}<small>Photo ${i+1}</small><input type="file" accept="image/*" hidden></label>`).join('')}</div><label class="cb-video${c.spin_video?' has':''}" data-url="${esc(c.spin_video||'')}"><span>${c.spin_video?'✓ Rotation video uploaded (choose a file to replace)':'+ Rotation video (MP4) for the top-right window'}</span><input type="file" accept="video/mp4,video/webm" hidden></label></div>`;
  }
  function renderColorBlocks(list){const h=$('#color-blocks');if(h)h.innerHTML=list.map(colorBlock).join('')}
  function bindColorBlocks(){
    const host=$('#color-blocks');if(!host)return;
    host.addEventListener('change',e=>{
      const inp=e.target;if(inp.type!=='file'||!inp.files[0])return;
      if((inp.accept||'').startsWith('video')){const l=inp.closest('.cb-video');l.querySelector('span').textContent='✓ '+inp.files[0].name;l.classList.add('has');return}
      const slot=inp.closest('.cb-slot');
      slot.querySelector('img')?.remove();slot.querySelector('span')?.remove();
      const im=document.createElement('img');im.src=URL.createObjectURL(inp.files[0]);im.alt='';slot.prepend(im);slot.classList.add('has');
    });
    host.addEventListener('click',e=>{const r=e.target.closest('.cb-remove');if(r)r.closest('.color-block').remove()});
    $('#add-color').onclick=()=>host.insertAdjacentHTML('beforeend',colorBlock({name:'',images:[]}));
  }
  async function uploadVideo(file){
    if(file.size>50*1024*1024){toast('Video must be smaller than 50 MB');return null}
    const ext=(file.name.split('.').pop()||'mp4').toLowerCase().replace(/[^a-z0-9]/g,'')||'mp4',path=`${crypto.randomUUID()}.${ext}`;
    const {error}=await db.storage.from('product-images').upload(path,file,{upsert:true,contentType:file.type||'video/mp4'});
    if(error){toast('Video upload failed: '+error.message);return null}
    return db.storage.from('product-images').getPublicUrl(path).data.publicUrl;
  }
  async function saveProduct(event){
    event.preventDefault();const f=event.currentTarget,fd=new FormData(f),id=fd.get('id');
    const old=products.find(x=>String(x.id)===String(id))||{};
    toast('Saving… please wait');
    const colors=[];
    for(const block of $$('.color-block',f)){
      const name=$('.cb-name',block).value.trim(),images=[];
      for(const slot of $$('.cb-slot',block)){
        const file=$('input',slot).files[0];let url=slot.dataset.url||'';
        if(file){url=await uploadImage(file);if(!url)return}
        if(url)images.push(url);
      }
      const vlab=$('.cb-video',block);let spinUrl=vlab?vlab.dataset.url||'':'';const vfile=vlab?$('input',vlab).files[0]:null;
      if(vfile){toast('Uploading video…');spinUrl=await uploadVideo(vfile);if(!spinUrl)return}
      if(images.length)colors.push({name:name||'Default',images,...(spinUrl?{spin_video:spinUrl}:{})});
    }
    let videoUrl=String(fd.get('video_url')).trim()||old.video_url||null;
    const vf=fd.get('video_file');
    if(vf&&vf.size){videoUrl=await uploadVideo(vf);if(!videoUrl)return}
    const record={name:String(fd.get('name')).trim(),category:String(fd.get('category')),price:Number(fd.get('price')),sizes:String(fd.get('sizes')).split(',').map(x=>x.trim()).filter(Boolean),tag:String(fd.get('tag')).trim(),description:String(fd.get('description')).trim(),image_url:(colors[0]?.images||[])[0]||old.image_url||'',colors,video_url:videoUrl,out_of_stock:String(fd.get('out_of_stock')||'').split(',').map(x=>x.trim()).filter(Boolean),spin_images:old.spin_images||[],active:true};
    if(!record.sizes.length){toast('Add at least one size');return}
    const result=id?await db.from('products').update(record).eq('id',id):await db.from('products').insert(record);
    if(result.error){toast('Could not save product: '+result.error.message);return}
    toast('Product saved');await showAdminProducts();await loadProducts();
  }
  async function showAdminOrders(){const host=$('#admin-main');host.innerHTML='<div class="admin-topline"><div><span class="kicker">CUSTOMER REQUESTS</span><h3>Order requests</h3></div><button class="small-button" id="orders-refresh" type="button">REFRESH</button></div><p class="admin-empty">Loading order requests…</p>';$('#orders-refresh').onclick=showAdminOrders;const {data,error}=await db.from('orders').select('*').order('created_at',{ascending:false}).limit(100);if(error){host.innerHTML+=`<p class="setup-warning">Could not load orders: ${esc(error.message)}</p>`;return}const cards=(data||[]).map(o=>`<article class="order-card"><div class="order-card-head"><div><h4>Order ${esc(String(o.id).slice(0,8))} · ${esc(o.customer_name)}</h4><p>${esc(o.phone)} · ${new Date(o.created_at).toLocaleString()}</p></div><select data-order-status="${esc(o.id)}" aria-label="Order status"><option ${o.status==='new'?'selected':''}>new</option><option ${o.status==='confirmed'?'selected':''}>confirmed</option><option ${o.status==='fulfilled'?'selected':''}>fulfilled</option><option ${o.status==='cancelled'?'selected':''}>cancelled</option></select></div><p><strong>Delivery:</strong> ${esc(o.address)}<br><strong>Payment:</strong> ${esc(o.payment_method)}<br><strong>Total:</strong> ${money(o.total)}</p><ul>${(o.items||[]).map(i=>`<li>${esc(i.name)}${i.color?' ('+esc(i.color)+')':''} — EU ${esc(i.size)} × ${esc(i.quantity)} (${money(i.price)})</li>`).join('')}</ul></article>`).join('');const old=host.querySelector('.admin-topline');host.innerHTML='';host.append(old);host.querySelector('#orders-refresh').onclick=showAdminOrders;host.insertAdjacentHTML('beforeend',cards||'<p class="admin-empty">No order requests yet.</p>');$$('[data-order-status]',host).forEach(select=>select.onchange=async()=>{const {error:updateError}=await db.from('orders').update({status:select.value}).eq('id',select.dataset.orderStatus);toast(updateError?'Could not update order status':'Order status updated')})}
  $('#bag-open').addEventListener('click',openBag);$('#drawer-backdrop').addEventListener('click',closeBag);$$('[data-close-drawer]').forEach(b=>b.addEventListener('click',closeBag));$('#checkout-open').addEventListener('click',()=>{if(!cart.length){toast('Your bag is empty');return}closeBag();openModal('#checkout-modal')});$('#checkout-form').addEventListener('submit',submitOrder);$('#admin-open').addEventListener('click',openAdmin);$$('[data-close-modal]').forEach(b=>b.addEventListener('click',()=>closeModal('#checkout-modal')));$$('[data-close-admin]').forEach(b=>b.addEventListener('click',()=>closeModal('#admin-modal')));$$('.modal-backdrop').forEach(backdrop=>backdrop.addEventListener('click',e=>{if(e.target===backdrop)backdrop.classList.remove('open')}));document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeBag();$$('.modal-backdrop.open').forEach(el=>el.classList.remove('open'))}});$('#sort-products').addEventListener('change',renderProducts);$$('.filter-chip').forEach(btn=>btn.addEventListener('click',()=>{$$('.filter-chip').forEach(b=>b.classList.toggle('active',b===btn));activeCategory=btn.dataset.category;renderProducts()}));$('#year').textContent=new Date().getFullYear();
  $('#product-grid').addEventListener('click',e=>{
    if(e.target.closest('.product-add,.product-size-select'))return;
    const card=e.target.closest('.product-card');if(!card)return;
    const p=products.find(x=>String(x.id)===card.querySelector('[data-add]')?.dataset.add);
    if(p&&window.openProductView)openProductView({...p,badge:p.tag});
  });
  document.addEventListener('pv-add',e=>{
    const {product,size,color}=e.detail;
    cart.push({id:product.id,size,color});saveCart();toast('Added to your bag');
  });
  loadProducts();renderBag();
})();
