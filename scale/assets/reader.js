(() => {
  'use strict';
  const root = document.documentElement;
  const levels = [70,80,90,100,115,130,150,175,200];
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const write = (key,val) => { try { localStorage.setItem(key,val); } catch {} };
  let size = Number(read('scalable-ai-zoom'));
  if (!levels.includes(size)) size = 100;
  function fit() {
    root.style.fontSize = size===100 ? '' : size+'%';
    root.style.setProperty('--zoom',size/100);
    const ems = innerWidth / (parseFloat(getComputedStyle(root).fontSize) || 16);
    root.classList.toggle('reflow',ems < 57 || (innerWidth>1184 && ems<74));
    root.classList.toggle('large',ems<18);
  }
  fit();
  window.addEventListener('resize',fit);
  document.addEventListener('DOMContentLoaded',() => {
    const controls = document.createElement('div');
    controls.className='zoom';
    controls.setAttribute('role','group');
    controls.setAttribute('aria-label','Page zoom');
    function button(label,txt) {
      const b=document.createElement('button');
      b.type='button'; b.textContent=txt; b.setAttribute('aria-label',label);
      controls.appendChild(b);
      return b;
    }
    const smaller=button('Zoom out','−'), reset=button('Reset zoom','100%'), bigger=button('Zoom in','+');
    reset.className='level';
    function label() {
      reset.textContent=size+'%';
      reset.setAttribute('aria-label','Zoom '+size+'%, reset to 100%');
      smaller.disabled=size===levels[0];
      bigger.disabled=size===levels[levels.length-1];
    }
    function resize(next) {
      if(!levels.includes(next)) return;
      size=next;fit();label();write('scalable-ai-zoom',String(size));
    }
    smaller.onclick=()=>resize(levels[levels.indexOf(size)-1]);
    reset.onclick=()=>resize(100);
    bigger.onclick=()=>resize(levels[levels.indexOf(size)+1]);
    label();document.body.appendChild(controls);
    const key='scalable-ai-notes-'+document.body.dataset.term;
    const here=document.body.dataset.lecture;
    if (here) {
      const positions=[...document.querySelectorAll('.reader section[id],.bibliography[id]')];
      const links=[...document.querySelectorAll('.contents a[href^="#"]')];
      let old='';
      const keep=()=>{
        let section=positions.filter(node=>node.getBoundingClientRect().top<=125 && (node.tagName!=='ASIDE'||root.classList.contains('reflow'))).pop()?.id||'top';
        if (scrollY<10 && !location.hash) section='top';
        if(section===old) return;
        old=section;
        write(key,JSON.stringify({num:here,section}));
        links.forEach(a=>a.hash==='#'+section ? a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
      };
      if (location.hash==='#answer') document.querySelector('details')?.setAttribute('open','');
      keep();window.addEventListener('scroll',keep,{passive:true});window.addEventListener('pageshow',keep);
    } else {
      const resume=document.querySelector('.resume');
      if(!resume)return;
      const show=()=>{
        let saved;
        try { saved=JSON.parse(read(key)); } catch { return; }
        if(!saved || !/^\d{2}$/.test(saved.num))return;
        const item=document.querySelector('li[data-num="'+saved.num+'"] .topic');
        if(!item)return;
        const link=resume.querySelector('a');
        const locations={check:'Self-check',materials:'Course materials',papers:'Papers'};
        const part=Object.hasOwn(locations,saved.section)?saved.section:'';
        link.href=item.getAttribute('href')+(part?'#'+part:'');
        link.textContent=item.textContent+(part?', '+locations[part]:'');
        resume.hidden=false;
      };
      show(); window.addEventListener('pageshow',show);window.addEventListener('focus',show);
    }
  });
})();
