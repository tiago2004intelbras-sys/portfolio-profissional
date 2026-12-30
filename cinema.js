'use strict';
// No media source is installed before an explicit user interaction.
// Native controls keep captions, playback, fullscreen and keyboard behavior available.
(() => {
 const clock = (n) => {
  if (!Number.isFinite(n) || n < 0) return '00:00';
  const sec=Math.floor(n), hours=Math.floor(sec/3600), minutes=Math.floor((sec%3600)/60);
  return (hours ? String(hours).padStart(2,'0')+':' : '')+String(minutes).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');
 };
 const seconds = (s) => {
  const parts=s.replace(',','.').split(':').map(Number);
  return parts.reduce((a,b)=>a*60+b,0);
 };
 const parseVtt = (text) => {
  return text.replace(/^\uFEFF/,'').replace(/\r/g,'').split(/\n\s*\n/).flatMap(block=>{
   const lines=block.split('\n'), i=lines.findIndex(line=>line.includes('-->'));
   if(i<0 || /^NOTE/.test(block))return [];
   const match=lines[i].match(/(\d+:\d\d(?:[:.]\d+)*[.,]\d+)\s*-->\s*(\d+:\d\d(?:[:.]\d+)*[.,]\d+)/);
   if(!match)return [];
   const start=seconds(match[1]),end=seconds(match[2]),label=lines.slice(i+1).join(' ').replace(/<[^>]*>/g,'').trim();
   return Number.isFinite(start)&&Number.isFinite(end)&&end>start&&label?[{start,end,label}]:[];
  }).sort((a,b)=>a.start-b.start);
 };
 const loadCues = async (url) => {
  const response=await fetch(url,{cache:'force-cache',credentials:'same-origin'});
  if(!response.ok) throw Error('Arquivo de legenda indisponível');
  const source=await response.text();
  if(!/^\uFEFF?WEBVTT|^WEBVTT/.test(source))throw Error('Arquivo não é WebVTT');
  return parseVtt(source);
 };
 const plainClick = (e)=>!(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey);
 document.querySelectorAll('[data-cinema]').forEach(cinema=>{
  const video=cinema.querySelector('[data-player]'),poster=cinema.querySelector('[data-poster]'),feedback=cinema.querySelector('[data-media-status]'),timeline=cinema.querySelector('[data-chapter-list]'),bar=cinema.querySelector('[data-film-progress]'),time=cinema.querySelector('[data-media-time]');
  const choices=[...cinema.querySelectorAll('[data-video-choice]')];
  let mode=null,currentSrc='',fallback=false,pendingSeek=0,cues=[],cueButtons=[],requestId=0;
  // The transcript is read from the same caption file used for the playing edition.
  const transcript=document.createElement('details');transcript.className='cinema-transcript';transcript.hidden=true;
  const summary=document.createElement('summary');summary.textContent='Ler transcrição da versão selecionada';const transcriptBody=document.createElement('div');transcriptBody.className='caption-transcript-body';transcript.append(summary,transcriptBody);cinema.append(transcript);
  const showTranscript=async(url,id)=>{
   transcript.hidden=true;transcriptBody.replaceChildren();if(!url)return;
   try{const items=await loadCues(url);if(id!==requestId||!items.length)return;
    const ol=document.createElement('ol');for(const cue of items){const li=document.createElement('li'),t=document.createElement('time'),text=document.createElement('span');t.textContent=clock(cue.start);text.textContent=cue.label;li.append(t,text);ol.append(li);}transcriptBody.append(ol);transcript.hidden=false;
   }catch(e){/* Native video remains available and feedback labels fallback honestly. */}
  };
  const removeTracks=()=>{video.querySelectorAll('track,source').forEach(x=>x.remove());};
  const installTracks=(captionUrl,includeChapters)=>{
   removeTracks();
   if(captionUrl){const track=document.createElement('track');track.kind='captions';track.srclang='pt-BR';track.label='Português (Brasil)';track.src=captionUrl;track.default=true;video.append(track);}
   if(includeChapters&&cinema.dataset.chapters){const track=document.createElement('track');track.kind='chapters';track.srclang='pt-BR';track.label='Capítulos';track.src=cinema.dataset.chapters;video.append(track);}
  };
  function updateActive(){
   const duration=video.duration,pos=video.currentTime;
   if(mode&&time)time.textContent=clock(pos)+' / '+clock(duration);
   if(bar)bar.style.width=Number.isFinite(duration)&&duration>0?(Math.min(100,100*pos/duration))+'%':'0%';
   cueButtons.forEach((button,i)=>{
    const active=mode==='full'&&!fallback&&pos>=cues[i].start&&pos<cues[i].end;
    if(active)button.setAttribute('aria-current','true');else button.removeAttribute('aria-current');
   });
  }
  const startNative=()=>{
   const promise=video.play();
   if(promise&&typeof promise.catch==='function')promise.catch(()=>{
    if(mode)feedback.textContent=(fallback?'Edição histórica disponível. ':'Vídeo carregado. ')+'Toque em reproduzir no controle do vídeo.';
   });
  };
  function activate(nextMode,seek=null){
   const src=nextMode==='teaser'?cinema.dataset.teaser:cinema.dataset.full;
   const caption=nextMode==='teaser'?cinema.dataset.teaserCaptions:cinema.dataset.fullCaptions;
   if(!src)return;
   if(mode===nextMode&&!fallback&&currentSrc===src&&video.readyState>=1){
    if(seek!==null||video.ended)video.currentTime=Math.min(seek??0,Number.isFinite(video.duration)?video.duration:(seek??0));
    startNative();return;
   }
   requestId+=1;const id=requestId;
   video.pause();fallback=false;mode=nextMode;pendingSeek=seek??0;currentSrc=src;
   choices.forEach(a=>{if(a.classList.contains('cinema-choice'))a.toggleAttribute('data-selected',a.dataset.videoChoice===nextMode);});
   poster.hidden=true;video.hidden=false;video.setAttribute('tabindex','0');
   feedback.textContent='Carregando '+(nextMode==='teaser'?'versão compacta':'filme completo')+'…';
   if(time)time.textContent='Carregando…';if(bar)bar.style.width='0%';
   installTracks(caption,nextMode==='full');
   video.src=src;video.load();showTranscript(caption,id);
   startNative();video.focus({preventScroll:true});updateActive();
  }
  choices.forEach(a=>a.addEventListener('click',e=>{
   if(!plainClick(e))return;e.preventDefault();activate(a.dataset.videoChoice);
  }));
  video.addEventListener('loadedmetadata',()=>{
   if(pendingSeek){try{video.currentTime=Math.min(pendingSeek,Math.max(0,video.duration-.05));}catch(e){}pendingSeek=0;}
   feedback.textContent=fallback?'Edição histórica sem narração; a minutagem é diferente.':(mode==='teaser'?'Versão compacta':'Filme completo')+' carregado. Use o menu de legendas no controle do vídeo.';
   updateActive();
  });
  video.addEventListener('timeupdate',updateActive);
  video.addEventListener('error',()=>{
   const old=cinema.dataset.fallback;if(!old||fallback){feedback.textContent='Não foi possível reproduzir a mídia. Tente baixar o arquivo ou voltar à apresentação histórica.';return;}
   // This fallback is deliberately labeled; no V4 subtitles are applied to V3.
   fallback=true;currentSrc=old;pendingSeek=0;requestId+=1;removeTracks();transcript.hidden=true;video.src=old;video.load();
   feedback.textContent='A mídia selecionada não está disponível. A edição histórica sem narração será usada como alternativa.';
   startNative();updateActive();
  });
  if(timeline&&cinema.dataset.chapters){
   const populate=async()=>{
    try{cues=await loadCues(cinema.dataset.chapters);if(!cues.length)return;timeline.replaceChildren();cueButtons=cues.map((cue,i)=>{
     const li=document.createElement('li'),button=document.createElement('button'),count=document.createElement('span'),title=document.createElement('strong'),stamp=document.createElement('small');
     button.type='button';button.className='chapter-choice';count.className='chapter-number';count.textContent=String(i+1).padStart(2,'0');title.textContent=cue.label;stamp.textContent=clock(cue.start);button.append(count,title,stamp);li.append(button);timeline.append(li);
     button.addEventListener('click',()=>activate('full',cue.start));return button;
    });updateActive();}catch(e){timeline.textContent='O índice não está disponível agora. A navegação e a reprodução do vídeo continuam acessíveis.';}
   };
   // Small textual index, never a video request; it is useful before playback.
   if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{if(entries.some(x=>x.isIntersecting)){observer.disconnect();populate();}},{rootMargin:'240px'});observer.observe(cinema);}
   else populate();
  }
 });
 document.querySelectorAll('[data-historical-video]').forEach(link=>{
  link.addEventListener('click',e=>{
   if(!plainClick(e))return;e.preventDefault();const video=link.parentElement.querySelector('[data-historical-player]');if(!video)return;
   video.src=link.getAttribute('href');video.hidden=false;link.hidden=true;video.play().catch(()=>{});video.focus({preventScroll:true});
  });
 });
})();
