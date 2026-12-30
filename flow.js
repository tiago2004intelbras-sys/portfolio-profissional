'use strict';
// Progressively enhanced native disclosures: no JavaScript required for reading.
(() => {
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 document.querySelectorAll('[data-flow]').forEach(flow=>{
  const panels=[...flow.querySelectorAll('[data-flow-detail]')],nodes=[...flow.querySelectorAll('[data-flow-node]')];
  const controls=flow.querySelector('.flow-controls'),prev=flow.querySelector('[data-flow-prev]'),next=flow.querySelector('[data-flow-next]'),status=flow.querySelector('[data-flow-status]');
  if(!panels.length||!controls)return;
  let active=0;controls.hidden=false;flow.classList.add('flow-enhanced');
  const stage=document.createElement('div');stage.className='flow-stage';stage.setAttribute('role','region');stage.setAttribute('aria-label','Explicação da etapa selecionada');controls.before(stage);
  function select(index, animate=true){
   active=Math.max(0,Math.min(index,panels.length-1));
   panels.forEach((panel,i)=>{panel.open=i===active;panel.classList.toggle('is-active',i===active);if(i===active)panel.querySelector('summary').setAttribute('aria-current','step');else panel.querySelector('summary').removeAttribute('aria-current');});
   nodes.forEach(node=>node.classList.toggle('is-active',Number(node.dataset.flowNode)===active));
   stage.replaceChildren(panels[active].querySelector('.flow-detail-body').cloneNode(true));
   status.textContent=String(active+1).padStart(2,'0')+' / '+String(panels.length).padStart(2,'0');
   prev.disabled=active===0;next.disabled=active===panels.length-1;
   const motionTarget=matchMedia('(min-width:701px)').matches?stage:panels[active].querySelector('.flow-detail-body');
   if(animate&&!reduce.matches&&motionTarget?.animate)motionTarget.animate([{opacity:.6,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:220,easing:'ease-out'});
  }
  panels.forEach((panel,index)=>{
   panel.querySelector('summary').addEventListener('click',e=>{e.preventDefault();select(index);});
   panel.querySelector('summary').addEventListener('keydown',e=>{
    const map={ArrowLeft:index-1,ArrowUp:index-1,ArrowRight:index+1,ArrowDown:index+1,Home:0,End:panels.length-1};
    if(!(e.key in map))return;e.preventDefault();select(map[e.key]);panels[active].querySelector('summary').focus();
   });
  });
  prev.addEventListener('click',()=>select(active-1));next.addEventListener('click',()=>select(active+1));
  select(Math.max(0,panels.findIndex(x=>x.open)),false);
 });
})();
