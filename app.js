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
function drawBoard(){board.replaceChildren();cells.forEach((v,i)=>{let el=document.createElement('button');el.className='tile'+(!v?' empty':v==='#'?' blocked':i===selected?' selected':'');el.disabled=!v||v==='#';el.textContent=v==='#'?'×':v;el.setAttribute('aria-label',v==='#'?'Obstacle':v?({ '⚙':'Gear','🔧':'Wrench','⚡':'Bolt'})[v]+' at row '+(Math.floor(i/6)+1)+', column '+(i%6+1):'Empty cell');el.addEventListener('click',()=>pick(i));board.append(el)})}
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
