(() => {
  const course=document.currentScript.dataset.course;
  const target=document.getElementById(location.hash.slice(1));
  if(target && ['integration','sensing'].includes(course)){
    let touched=false;
    for(const event of ['pointerdown','touchstart','keydown','wheel']){
      addEventListener(event,()=>{touched=true},{once:true,passive:true});
    }
    addEventListener('load',()=>document.fonts.ready.then(()=>requestAnimationFrame(()=>{
      if(!touched && location.hash.slice(1)===target.id) target.scrollIntoView({block:'start',behavior:'instant'});
    })),{once:true});
  }
  const sections=[...document.querySelectorAll('section[id],article[id].topic,article[id].item')];
  let timer;
  function save(){
    try{
      const current=sections.filter(s=>s.getClientRects().length>0&&s.getBoundingClientRect().top<=Math.min(200,innerHeight*.31)).pop();
      const title=current?.querySelector('h3')&&current.matches('article')?current.querySelector('h3'):current?.querySelector('h2');
      const anchor=current?.id||'';
      let label=title?.textContent?.trim().replace(/\s+/g,' ').slice(0,68)||'复习总览';
      if(['guide','overview'].includes(anchor))label='复习总览';
      localStorage.setItem('optics-review/'+course,JSON.stringify({anchor,time:Date.now(),title:label}));
    }catch{}
  }
  addEventListener('scroll',()=>{clearTimeout(timer);timer=setTimeout(save,280)},{passive:true});
  addEventListener('pagehide',save);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
  setTimeout(save,550);
})();
