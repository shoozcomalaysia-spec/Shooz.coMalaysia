/*
  Full-screen photo viewer.
  1. Add before </body>:  <script src="fullscreen-viewer.js"></script>
  2. Add data-viewer to the box that holds one product's photos:
     <div data-viewer> <img src="side.jpg"> <img src="top.jpg"> </div>
  Optional: <img src="small.jpg" data-full="large.jpg">
*/
(() => {
  const css = `
  .fv{position:fixed;inset:0;width:100%;height:100vh;height:100dvh;max-width:none;max-height:none;
    margin:0;padding:0;border:0;background:#fff;overflow:hidden}
  .fv[open]{display:grid;grid-template-rows:minmax(0,1fr) auto}
  .fv-stage{overflow:hidden;min-height:0}
  .fv-main{display:block;width:100%;height:100%;object-fit:contain;transition:transform .15s}
  .fv-stage:hover .fv-main{cursor:zoom-in}
  .fv-thumbs{display:flex;gap:4px;padding:6px;overflow-x:auto;justify-content:safe center}
  .fv-thumbs button{flex:none;width:70px;height:74px;padding:0;background:none;border:0;
    border-bottom:4px solid transparent;cursor:pointer}
  .fv-thumbs button[aria-current=true]{border-bottom-color:#000}
  .fv-thumbs img{width:100%;height:100%;object-fit:contain}
  .fv-btn{position:absolute;width:48px;height:48px;background:#fff;color:#000;border:1px solid #000;
    border-radius:0;font:24px/1 sans-serif;cursor:pointer}
  .fv-close{top:8px;right:16px}
  .fv-prev{left:8px;top:calc(50% - 24px)}
  .fv-next{right:16px;top:calc(50% - 24px)}`;
  document.head.appendChild(document.createElement('style')).textContent = css;

  const box = document.createElement('dialog');
  box.className = 'fv';
  box.setAttribute('aria-label', 'Product photos');
  box.innerHTML = `<div class="fv-stage"><img class="fv-main" alt=""></div><div class="fv-thumbs"></div>
    <button class="fv-btn fv-close" aria-label="Close">×</button>
    <button class="fv-btn fv-prev" aria-label="Previous photo">←</button>
    <button class="fv-btn fv-next" aria-label="Next photo">→</button>`;
  document.body.appendChild(box);

  const main = box.querySelector('.fv-main');
  const thumbs = box.querySelector('.fv-thumbs');
  let list = [], i = 0, oldOverflow = '';

  function show(n) {
    i = (n + list.length) % list.length;
    main.style.transform = '';
    main.src = list[i].src;
    main.alt = list[i].alt;
    [...thumbs.children].forEach((t, k) => t.setAttribute('aria-current', k === i));
    thumbs.children[i].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function open(photos, start = 0) {
    list = photos;
    thumbs.replaceChildren(...list.map((p, k) => {
      const b = document.createElement('button');
      const img = document.createElement('img');
      img.src = p.src;
      img.alt = 'Photo ' + (k + 1);
      b.appendChild(img);
      b.onclick = () => show(k);
      return b;
    }));
    oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    box.showModal();
    show(start);
  }

  box.querySelector('.fv-close').onclick = () => box.close();
  box.querySelector('.fv-prev').onclick = () => show(i - 1);
  box.querySelector('.fv-next').onclick = () => show(i + 1);
  box.addEventListener('close', () => { document.body.style.overflow = oldOverflow; });
  box.addEventListener('click', e => e.stopPropagation());
  box.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'ArrowLeft') show(i - 1);
    if (e.key === 'ArrowRight') show(i + 1);
  });

  // Mouse zoom: the photo follows the cursor. Change 2.2 to zoom more or less.
  const stage = box.querySelector('.fv-stage');
  stage.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = stage.getBoundingClientRect();
    main.style.transformOrigin = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`;
    main.style.transform = 'scale(2.2)';
  });
  stage.addEventListener('pointerleave', () => { main.style.transform = ''; });

  let x = null;
  main.addEventListener('touchstart', e => { x = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  main.addEventListener('touchend', e => {
    if (x === null) return;
    const d = e.changedTouches[0].clientX - x;
    if (Math.abs(d) > 50) show(i + (d < 0 ? 1 : -1));
  }, { passive: true });

  // Capture phase, so this runs instead of an existing popup on the same image
  document.addEventListener('click', e => {
    const img = e.target.closest('[data-viewer] img, .pv-photos img');
    if (!img) return;
    e.preventDefault();
    e.stopPropagation();
    const imgs = [...img.closest('[data-viewer], .pv-photos').querySelectorAll('img')];
    open(imgs.map(m => ({ src: m.dataset.full || m.src, alt: m.alt })), imgs.indexOf(img));
  }, true);

  window.openViewer = open; // openViewer([{src:'a.jpg', alt:''}], 0)
})();
