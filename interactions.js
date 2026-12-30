'use strict';
// Progressive enhancement: case links, content, details and videos work without JS.
(function(){
 const root=document.documentElement, reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const progress=document.querySelector('.reading-progress');
 if(progress){let queued=false;const update=()=>{queued=false;const extent=root.scrollHeight-innerHeight;progress.style.width=(extent>0?Math.min(100,Math.max(0,100*scrollY/extent)):0)+'%';};addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(update)}},{passive:true});addEventListener('resize',update,{passive:true});update()}
 const filter=document.querySelector('.filter-bar');
 if(filter){filter.hidden=false;const buttons=[...filter.querySelectorAll('[data-filter]')], cards=[...document.querySelectorAll('.project[data-category]')];buttons.forEach(btn=>btn.addEventListener('click',()=>{let count=0;buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));cards.forEach(card=>{const visible=btn.dataset.filter==='all'||card.dataset.category===btn.dataset.filter;card.hidden=!visible;if(visible)count++});filter.querySelector('.filter-count').textContent=`${count} projeto${count===1?'':'s'}`;}))}
 const states={unknown:['—','Valor não confirmado. Não é zero.'],zero:['R$ 0,00','Valor conhecido: nenhuma comissão.'],known:['R$ 12,34','Valor conhecido, exemplo sintético do checkpoint.']};
 document.querySelectorAll('.state-demo').forEach(demo=>{const buttons=[...demo.querySelectorAll('[data-state]')];const output=demo.querySelector('[data-state-output]');buttons.forEach(btn=>{btn.disabled=false;btn.addEventListener('click',()=>{const state=states[btn.dataset.state];if(!state)return;buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));output.textContent=state[0];const detail=document.createElement('small');detail.textContent=state[1];output.append(detail)})})});
 const comparison=document.querySelector('[data-comparison]'), range=document.querySelector('[data-compare-range]');if(comparison&&range){range.disabled=false;const update=()=>{comparison.style.setProperty('--cut',range.value+'%');document.querySelector('[data-compare-value]').textContent=range.value+'%'};range.addEventListener('input',update);update()}
 // Native gallery: previous/next, arrow keys, Escape and focus restoration.
 if(typeof HTMLDialogElement!=='undefined'&&typeof HTMLDialogElement.prototype.showModal==='function'){
  const images=[...document.querySelectorAll('.detail figure.media>img')];
  if(images.length){
   const dialog=document.createElement('dialog');dialog.className='media-dialog gallery-dialog';dialog.setAttribute('aria-label','Galeria de evidências ampliada');
   const toolbar=document.createElement('div');toolbar.className='gallery-toolbar';const close=document.createElement('button');close.type='button';close.textContent='Fechar ×';const count=document.createElement('span');count.className='gallery-count';count.setAttribute('aria-live','polite');toolbar.append(count,close);
   const image=document.createElement('img');image.alt='';const caption=document.createElement('p');
   const controls=document.createElement('div');controls.className='gallery-navigation';
   const prev=document.createElement('button'),next=document.createElement('button');prev.type=next.type='button';prev.textContent='← Anterior';next.textContent='Próxima →';prev.setAttribute('aria-label','Imagem anterior');next.setAttribute('aria-label','Próxima imagem');controls.append(prev,next);
   dialog.append(toolbar,image,caption,controls);document.body.append(dialog);
   let trigger=null,index=0;const show=(n)=>{index=(n+images.length)%images.length;const img=images[index];image.src=img.currentSrc||img.src;image.alt=img.alt;const fig=img.closest('figure');caption.textContent=fig?.querySelector('figcaption')?.textContent||img.alt;count.textContent='Evidência '+(index+1)+' de '+images.length;};
   prev.disabled=next.disabled=images.length<2;
   prev.addEventListener('click',()=>show(index-1));next.addEventListener('click',()=>show(index+1));close.addEventListener('click',()=>dialog.close());
   dialog.addEventListener('keydown',e=>{if(images.length<2)return;if(e.key==='ArrowLeft'){show(index-1);e.preventDefault()}else if(e.key==='ArrowRight'){show(index+1);e.preventDefault()}});
   dialog.addEventListener('click',ev=>{if(ev.target===dialog){const rect=dialog.getBoundingClientRect();if(ev.clientX<rect.left||ev.clientX>rect.right||ev.clientY<rect.top||ev.clientY>rect.bottom)dialog.close()}});
   dialog.addEventListener('close',()=>{image.removeAttribute('src');if(trigger)trigger.focus()});
   images.forEach((img,i)=>{const button=document.createElement('button');button.type='button';button.className='zoom-trigger';button.setAttribute('aria-label','Ampliar: '+img.alt);img.before(button);button.append(img);button.addEventListener('click',()=>{trigger=button;show(i);dialog.showModal();close.focus()})});
  }
 }
 if(!reduced.matches&&'IntersectionObserver' in window){document.body.classList.add('motion-ready');const observer=new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('reveal');observer.unobserve(e.target)}})},{threshold:.15});document.querySelectorAll('.sectionhead,.project,.case-grid article,.method-proof,.about>div').forEach(e=>observer.observe(e))}
})();
