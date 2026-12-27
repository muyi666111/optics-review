(() => {
  const $ = s => document.querySelector(s);
  const {courses} = window;
  const icon = name => '<svg aria-hidden="true"><use href="#i-'+name+'"/></svg>';
  const node = (tag, cls, text) => {
    const el=document.createElement(tag);
    if (cls) el.className=cls;
    if (text) el.textContent=text;
    return el;
  };
  const panel=$('#panel'), results=$('#results'), input=$('input');
  const count=c=>c.chapters.reduce((a,b)=>a+b[2].length,0);
  const stat=(n,t)=>'<span><b>'+n+'</b> '+t+'</span>';
  $('#stats').innerHTML=[stat(courses.length,'门课程'),stat(courses.reduce((a,c)=>a+c.chapters.length,0),'个章节'),stat(courses.reduce((a,c)=>a+count(c),0),'个专题')].join('<i></i>');
  $('#date').textContent='讲义更新于 '+courses.map(c=>c.updated).sort().pop().slice(0,10).replaceAll('-','.');
  function seen(c){
    try{
      const item=JSON.parse(localStorage.getItem('optics-review/'+c.id));
      if(item && Number.isFinite(item.time) && /^[a-z0-9_-]*$/i.test(item.anchor)) return item;
    }catch{}
    return null;
  }
  const url=(c,id='')=>c.id+'.html'+(id?'#'+encodeURIComponent(id):'');
  function cards(){
    const grid=$('.books');
    grid.replaceChildren();
    for (const c of courses){
      const box=node('article','course '+c.id), last=seen(c);
      const cover={communication:'发光的光纤束',sensing:'光学平台上的四道光路',integration:'晶圆表面的芯片阵列'};
      box.innerHTML='<a class="cover" href="'+url(c,last?.anchor)+'" tabindex="-1"><img alt="'+cover[c.id]+'" src="'+c.id+'.jpg"></a>'+
        '<div class="body"><h2><a href="'+url(c)+'">'+c.name+'</a></h2>'+
        '<div class="meta">'+c.chapters.length+' 章<i></i>'+count(c)+' 个专题'+
        '<a class="action" href="'+url(c,last?.anchor)+'">'+(last?'继续复习':'开始复习')+icon('arrow')+'</a></div>'+
        '<div class="tools"><button>'+icon('list')+'章节目录</button>'+
        '<a href="'+url(c,'practice')+'">预测题</a>'+
        '<a href="'+url(c,c.quick)+'">考前速查</a></div></div>';
      box.querySelector('button').onclick=()=>toc(c);
      grid.append(box);
    }
  }
  function open(title,search=false){
    $('#panel-title').textContent=title;
    $('#searchbar').hidden=!search;
    input.value='';
    results.replaceChildren();
    if(!panel.open) panel.showModal();
    if(search)input.focus();else $('#close').focus();
  }
  function item(c,anchor,label,sub,badge){
    const a=node('a','row '+c.id);
    a.href=url(c,anchor);
    const fig=node('span','badge');
    if(typeof badge==='number') fig.textContent=String(badge).padStart(2,'0');
    else fig.innerHTML=icon(badge);
    const txt=node('span','',label);
    if(sub) txt.append(node('small','',sub));
    a.append(fig,txt);
    a.insertAdjacentHTML('beforeend',icon('right'));
    a.addEventListener('click',()=>panel.close());
    results.append(a);
  }
  function toc(c){
    open(c.name+' · 章节目录');
    item(c,'','复习总览','','book');
    for (const [anchor,title] of c.chapters) item(c,anchor,title,'',Number(anchor.match(/\d+/)[0]));
    item(c,'practice','分章预测题','','quiz');
    item(c,c.quick,'考前速查','','zap');
  }
  function historyList(){
    open('复习记录');
    const list=courses.map(c=>[c,seen(c)]).filter(([c,r])=>r).sort((a,b)=>b[1].time-a[1].time);
    for(const [c,last] of list){
      const time=new Date(last.time).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
      item(c,last.anchor,c.name,(last.title||'复习总览')+'  ·  '+time,'history');
    }
    if(!list.length)results.append(node('p','empty','还没有复习记录，打开讲义后会自动记录阅读位置。'));
  }
  const normalize=t=>t.toLowerCase().normalize('NFKC').replace(/\s/g,'');
  function search(){
    const query=normalize(input.value);
    results.replaceChildren();
    results.scrollTop=0;
    for (const c of courses){
      if(!query||normalize(c.name).includes(query))item(c,'',c.name,'复习总览','book');
      if(!query) continue;
      for(const [a,t,topics] of c.chapters){
        const n=Number(a.match(/\d+/)[0]), chapter='第 '+n+' 章';
        if(normalize(chapter+t).includes(query))item(c,a,t,c.name+' · '+chapter,n);
        for (const [anchor,name] of topics)
          if(normalize(name).includes(query))item(c,anchor,name,c.name+' · '+chapter,'list');
      }
      if('分章预测题练习'.includes(query))item(c,'practice','分章预测题',c.name,'quiz');
      if('考前速查提纲公式'.includes(query))item(c,c.quick,'考前速查',c.name,'zap');
    }
    if(!results.childElementCount)results.append(node('p','empty','没有匹配的内容，试试更短的关键词。'));
  }
  $('#find').onclick=()=>{open('搜索课程、章节或专题',true);search()};
  $('#history').onclick=historyList;
  $('#credits').onclick=()=>{
    open('封面照片来源');
    results.innerHTML='<div class="sources"><b>光通信与光互连</b><p><a href="https://commons.wikimedia.org/wiki/File:Fiber_optic_illuminated.jpg" target="_blank" rel="noopener">Fiber optic illuminated</a>，Hustvedt 摄，Wikimedia Commons。原图按 <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a> 授权，页面按屏幕比例取景。</p><b>光纤传感与测量</b><p>光学平台上的四道光路，取自《第 0 章 绪论》第 20 页。</p><b>光电器件集成技术</b><p>晶圆特写，取自《Ch0 绪论》第 2 页。</p></div>';
  };
  $('#phone')?.addEventListener('click',()=>{
    open('用手机扫码打开复习室');
    const image=node('img','qr');
    image.src='qr.png';
    image.alt='光电复习室首页二维码';
    const link=node('a','qr-note','https://muyi666111.github.io/optics-review/');
    link.href=link.textContent;
    results.append(image,link);
  });
  $('#close').onclick=()=>panel.close();
  panel.onclick=e=>{
    const r=panel.getBoundingClientRect();
    if(e.target===panel&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))panel.close();
  };
  input.oninput=search;
  addEventListener('keydown',e=>{
    if(e.isComposing||e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.key==='/'&&!panel.open){e.preventDefault();$('#find').click()}
    if(!panel.open) return;
    if(e.key==='Escape'){e.preventDefault();panel.close();return}
    if(e.target===input&&e.key==='Enter'){e.preventDefault();results.querySelector('a')?.click()}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      const links=[...results.querySelectorAll('a')], i=links.indexOf(document.activeElement);
      e.preventDefault();
      if(e.key==='ArrowUp'&&i===0&&!$('#searchbar').hidden)input.focus();
      else links[(i+(e.key==='ArrowUp'?-1:1)+links.length)%links.length]?.focus();
    }
  });
  cards();
  addEventListener('pageshow',cards);
  addEventListener('storage',cards);
})();
