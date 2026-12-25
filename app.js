'use strict';
const snippets={
 match:`// Concept example: validate an existing orthogonal route.
public static bool IsLegalPath(
    IReadOnlyList<Vector2Int> path,
    Func<Vector2Int, bool> isEmpty)
{
    int turns = 0;
    Vector2Int previous = Vector2Int.zero;
    for (int i = 1; i < path.Count; i++)
    {
        Vector2Int step = path[i] - path[i - 1];
        if (Mathf.Abs(step.x) + Mathf.Abs(step.y) != 1)
            return false;
        if (i < path.Count - 1 && !isEmpty(path[i]))
            return false;
        if (i > 1 && step != previous) turns++;
        if (turns > 2) return false;
        previous = step;
    }
    return path.Count >= 2;
}`,
 smash:`// Concept example: a timing-based arcade state.
void ResolveLanding(Tile tile)
{
    if (!held) { Bounce(); return; }

    if (tile.IsHazard && !fever)
    {
        BreakStreak();
        Fail();
        return;
    }
    Smash(tile);
    streak++;
    if (streak >= feverThreshold)
        ActivateFever();
}

void OnPress()   => held = true;
void OnRelease() => held = false;`
};
const tabs=document.querySelectorAll('.tab');
function setTab(key){tabs.forEach(t=>{let yes=t.dataset.tab===key;t.classList.toggle('active',yes);t.setAttribute('aria-pressed',String(yes))});document.querySelector('#filename').textContent=key==='match'?'PathRule.cs':'SmashState.cs';document.querySelector('#code').textContent=snippets[key];document.querySelector('#match-demo').hidden=key!=='match';document.querySelector('#smash-demo').hidden=key!=='smash';}
tabs.forEach(t=>t.addEventListener('click',()=>setTab(t.dataset.tab)));setTab('match');
const initial=['','','','','','', '', '⚙','', '#','','🔧', '', '', '#','','','', '⚙','','','','#','', '','🔧','','⚡','','', '','','','','⚡',''];
const board=document.querySelector('#board'), route=document.querySelector('#route'), status=document.querySelector('#match-status');let cells=initial.slice(), selected=-1, locking=false, timer;
function drawBoard(){
 // Build the board once; preserve focused button nodes when selection changes.
 const focused=Array.from(board.children).indexOf(document.activeElement);
 if(!board.children.length){
   cells.forEach((v,i)=>{
     const el=document.createElement('button');el.type='button';
     el.addEventListener('click',()=>pick(i));
     el.addEventListener('keydown',e=>moveTileFocus(e,i));
     board.append(el);
   });
 }
 cells.forEach((v,i)=>{
   const el=board.children[i];
   el.className='tile'+(!v?' empty':v==='#'?' blocked':i===selected?' selected':'');
   el.disabled=!v||v==='#';el.textContent=v==='#'?'×':v;
   el.setAttribute('aria-label',v==='#'?'Obstacle':v?({ '⚙':'Gear','🔧':'Wrench','⚡':'Bolt'})[v]+' at row '+(Math.floor(i/6)+1)+', column '+(i%6+1):'Empty cell');
   if(!el.disabled)el.setAttribute('aria-pressed',String(i===selected));else el.removeAttribute('aria-pressed');
 });
 // If a completed match removes the currently focused tile, move to another
 // tool (or Reset if board is cleared). Never steal focus outside the board.
 if(focused>=0&&board.children[focused].disabled){
   const enabled=Array.from(board.children).filter(el=>!el.disabled);
   const next=Array.from(board.children).slice(focused+1).find(el=>!el.disabled)||enabled[0]||document.querySelector('#reset-match');
   next.focus({preventScroll:true});
 }
}
function moveTileFocus(e,idx){
 const dirs={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]};
 if(!(e.key in dirs))return;
 e.preventDefault();
 let r=Math.floor(idx/6),c=idx%6;
 const [dr,dc]=dirs[e.key];
 while(true){r+=dr;c+=dc;if(r<0||r>=6||c<0||c>=6)return;
 const target=board.children[r*6+c];if(!target.disabled){target.focus({preventScroll:true});return}}
}
function trace(a,b){let queue=[{idx:a,d:-1,t:0,path:[a]}],seen=new Map();const dirs=[[-1,0],[1,0],[0,-1],[0,1]];while(queue.length){let n=queue.shift();for(let d=0;d<4;d++){let row=Math.floor(n.idx/6)+dirs[d][0],col=n.idx%6+dirs[d][1];if(row<0||row>=6||col<0||col>=6)continue;let idx=row*6+col,t=n.t+(n.d!==-1&&n.d!==d?1:0);if(t>2||idx===a||idx!==b&&cells[idx])continue;let path=n.path.concat(idx);if(idx===b)return path;let k=idx+','+d;if(seen.has(k)&&seen.get(k)<=t)continue;seen.set(k,t);queue.push({idx,d,t,path})}}return null}
function line(path){const el=document.createElementNS('http://www.w3.org/2000/svg','polyline');const br=board.getBoundingClientRect();el.setAttribute('points',path.map(i=>{let r=board.children[i].getBoundingClientRect();return ((r.x+r.width/2-br.x)/br.width*240)+','+((r.y+r.height/2-br.y)/br.height*240)}).join(' '));el.setAttribute('fill','none');el.setAttribute('stroke','#b9f36d');el.setAttribute('stroke-width','3');el.setAttribute('stroke-linejoin','round');route.replaceChildren(el)}
function pick(i){if(locking)return;if(selected===i){selected=-1;status.textContent='Choose a tool';drawBoard();return}if(selected===-1){selected=i;status.textContent='Choose its matching tool';drawBoard();return}let a=selected;if(cells[a]!==cells[i]){status.textContent='Choose identical tools';selected=i;drawBoard();return}let path=trace(a,i);if(!path){status.textContent='No route within two turns';selected=-1;drawBoard();return}locking=true;line(path);status.textContent='Valid connection ✓';timer=setTimeout(()=>{cells[a]=cells[i]='';selected=-1;route.replaceChildren();locking=false;drawBoard();if(!cells.some(v=>v&&v!=='#'))status.textContent='Puzzle cleared!';},450)}
document.querySelector('#reset-match').addEventListener('click',()=>{clearTimeout(timer);locking=false;selected=-1;cells=initial.slice();route.replaceChildren();status.textContent='Choose a tool';drawBoard()});drawBoard();
const tower=document.querySelector('#tower'),ball=document.querySelector('#ball'),hold=document.querySelector('#hold'),smashStatus=document.querySelector('#smash-status');let layers=[],interval=null,failed=false;function resetTower(){clearInterval(interval);interval=null;layers=['#43ced0','#f87172','#f6c760','#222b38','#59a8fa','#da79e4','#62d2c9'];failed=false;ball.className='ball';drawTower();smashStatus.textContent='Ready'}
function drawTower(){tower.replaceChildren();layers.forEach(c=>{let el=document.createElement('div');el.className='layer';el.style.setProperty('--layer',c);tower.append(el)})}
function step(){if(failed||!layers.length)return;if(layers[0]==='#222b38'){failed=true;ball.className='ball failed';smashStatus.textContent='Hazard! Reset and release before black.';stopHold();return}layers.shift();drawTower();ball.classList.add('bounce');setTimeout(()=>ball.classList.remove('bounce'),130);smashStatus.textContent='Safe layer smashed';if(layers[0]==='#222b38')smashStatus.textContent='Release now — hazard ahead!';if(!layers.length){smashStatus.textContent='Tower cleared!';stopHold()}}
function startHold(){if(interval||failed||!layers.length)return;step();if(!failed&&layers.length)interval=setInterval(step,450)}
function stopHold(){clearInterval(interval);interval=null;ball.classList.remove('bounce')}
function bounceHazard(){if(!failed&&layers[0]==='#222b38'){layers.shift();drawTower();smashStatus.textContent='Released safely; next layer ready';}}
hold.addEventListener('pointerdown',e=>{e.preventDefault();hold.setPointerCapture(e.pointerId);startHold()});hold.addEventListener('pointerup',()=>{stopHold();bounceHazard()});hold.addEventListener('pointercancel',stopHold);hold.addEventListener('keydown',e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)startHold()}});hold.addEventListener('keyup',e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();stopHold();bounceHazard()}});hold.addEventListener('blur',stopHold);window.addEventListener('blur',stopHold);document.querySelector('#reset-smash').addEventListener('click',resetTower);resetTower();
// Progressive visual enhancements. All content remains visible without them.
const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
const term=document.querySelector('#term-phrase');
if(term&&!reduceMotion.matches){
 const phrases=['Build responsive systems.','Validate every connection.','Make each input feel good.','Prototype → Playtest → Polish.'];
 let phrase=0,letter=phrases[0].length,deleting=true;
 function type(){if(reduceMotion.matches){term.textContent=phrases[0];return}let value=phrases[phrase];term.textContent=value.slice(0,letter);if(deleting){letter--;if(letter<0){phrase=(phrase+1)%phrases.length;letter=0;deleting=false;setTimeout(type,250);return}}else{letter++;if(letter>value.length){letter=value.length;deleting=true;setTimeout(type,2200);return}}setTimeout(type,deleting?34:55)}
 setTimeout(type,2400);
}
const motion=document.querySelector('.motion-reel'),motionToggle=document.querySelector('#motion-toggle');
motionToggle.addEventListener('click',()=>{const paused=motion.classList.toggle('motion-paused');motionToggle.textContent=paused?'Resume animation':'Pause animation';motionToggle.setAttribute('aria-pressed',String(paused));});
if(reduceMotion.matches){motion.classList.add('motion-paused');motionToggle.textContent='Motion reduced';motionToggle.disabled=true}
document.querySelectorAll('.system-link').forEach(link=>link.addEventListener('click',()=>setTab(link.dataset.system)));
function highlightCode(){
 const box=document.querySelector('#code'),source=box.textContent,re=/(\/\/[^\n]*|\b(?:public|static|bool|int|void|if|return|for|false|true|new|Func|Vector2Int|IReadOnlyList|Mathf)\b|\b\d+\b)/g;
 let last=0;for(const m of source.matchAll(re)){box.append();let i=m.index;let span=document.createElement('span');span.className=m[0].startsWith('//')?'code-comment':/^\d/.test(m[0])?'code-num':'code-k';span.textContent=m[0];if(!last)box.replaceChildren();box.append(document.createTextNode(source.slice(last,i)),span);last=i+m[0].length}if(last)box.append(document.createTextNode(source.slice(last)));
 const progress=document.querySelector('.editor-progress span');progress.style.animation='none';progress.offsetWidth;progress.style.animation='';
}
highlightCode();
tabs.forEach(t=>t.addEventListener('click',highlightCode));
document.querySelectorAll('.system-link').forEach(link=>link.addEventListener('click',highlightCode));
if('IntersectionObserver' in window&&!reduceMotion.matches){
 const items=document.querySelectorAll('.section-heading,.project,.engineering,.process-track article,.about>div');const ob=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('visible');ob.unobserve(entry.target)}}),{threshold:.06});
 items.forEach(el=>{const rect=el.getBoundingClientRect();if(rect.top>window.innerHeight+35){el.classList.add('js-reveal');ob.observe(el)}});
}

// Latest Stack Ball recording: jump directly to the requested Fever/victory sequence.
const feverJump=document.querySelector('#fever-jump'),stackBallVideo=document.querySelector('#stackball-video');
feverJump.addEventListener('click',()=>{
 const start=()=>{
   stackBallVideo.currentTime=Math.min(22,Math.max(0,stackBallVideo.duration-0.5));
   stackBallVideo.scrollIntoView({behavior:reduceMotion.matches?'auto':'smooth',block:'center'});
   stackBallVideo.focus({preventScroll:true});
   stackBallVideo.play().catch(()=>{});
 };
 if(stackBallVideo.readyState>=1)start();else{stackBallVideo.addEventListener('loadedmetadata',start,{once:true});stackBallVideo.load()}
});
// Both Unity gameplay recordings are directly playable in their project cards.
const toolJump=document.querySelector('#toolmatch-jump'),toolVideo=document.querySelector('#toolmatch-video');
toolJump.addEventListener('click',()=>{
 toolVideo.scrollIntoView({behavior:reduceMotion.matches?'auto':'smooth',block:'center'});
 toolVideo.focus({preventScroll:true});
 toolVideo.play().catch(()=>{});
});
const portfolioVideos=Array.from(document.querySelectorAll('video'));
portfolioVideos.forEach(video=>video.addEventListener('play',()=>{
 portfolioVideos.forEach(other=>{if(other!==video&&!other.paused)other.pause()});
}));
