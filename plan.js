import {getItem,worldPlacement,corners,rotatePoint,diagnostics,clone,round,clamp,escapeHTML as esc,cm} from './model.js';
import {equipmentDrawing} from './icons.js';
function dimension(x1,y1,x2,y2,label,estimated=false){return `<g class="dimension ${estimated?'estimated':''}"><path d="M${x1} ${y1}L${x2} ${y2}"/><path d="M${x1-4} ${y1-4}l8 8M${x2-4} ${y2-4}l8 8"/><text class="dimension-label" x="${(x1+x2)/2}" y="${(y1+y2)/2-9}" text-anchor="middle"${x1===x2?` transform="rotate(-90 ${(x1+x2)/2} ${(y1+y2)/2-9})"`:''}>${esc(label)}</text></g>`;}
export function planSVG(state,selected,options={}){
 const r=state.room, w=r.width,h=r.length;const zoom=options.zoom||1;const vw=(w+180)/zoom,vh=(h+160)/zoom;
 const vx=(w-vw)/2+(options.panX||0),vy=(h-vh)/2+(options.panY||0);
 const doorX=w-r.pipesDepth-r.pier-r.mainDoor, bad=new Set(diagnostics(state).map(x=>x.id));
 const grid=options.grid!==false?`<rect width="${w}" height="${h}" fill="url(#grid)"/>`:'';
 const fixtures=state.fixtures.map(f=>`<g class="fixture ${selected===f.id?'selected':''}" data-fixture="${esc(f.id)}" transform="translate(${f.x+f.width/2} ${f.y+f.depth/2}) rotate(${f.rotation||0}) translate(${-f.width/2} ${-f.depth/2})"><title>${esc(f.name)} · ${cm(f.width)} × ${cm(f.depth)} см${f.estimated?' · примерно':''}</title><rect class="outline" width="${f.width}" height="${f.depth}" rx="2" fill="${f.kind==='radiator'?'#e0d3b5':'#d4d7d8'}" stroke="#aeb5b8"/>${f.kind==='radiator'?Array.from({length:Math.floor(Math.max(f.width,f.depth)/8)},(_,i)=>f.width>f.depth?`<path d="M${i*8+4} 2v${f.depth-4}" stroke="#baa77f"/>`:`<path d="M2 ${i*8+4}h${f.width-4}" stroke="#baa77f"/>`).join(''):f.kind==='pipes'?`<circle cx="${f.width*.35}" cy="${f.depth*.3}" r="9" fill="#f6f7f7" stroke="#adb4b7"/><circle cx="${f.width*.65}" cy="${f.depth*.65}" r="8" fill="#f6f7f7" stroke="#adb4b7"/>`:''}</g>`).join('');
 const placements=[...state.placements].sort((a,b)=>Number(!!a.parentId)-Number(!!b.parentId)).map(p=>{
 const item=getItem(state,p),g=worldPlacement(state,p);if(!item||!g)return '';
 const max=Math.max(item.width,item.depth),selectedClass=selected===p.id?'selected':'';
 return `<g class="plan-object ${selectedClass} ${p.locked?'locked':''} ${bad.has(p.id)?'collision':''}" data-placement="${esc(p.id)}" tabindex="0" role="button" aria-label="${esc(item.name)}: ${cm(g.x)}, ${cm(g.y)} см" transform="translate(${g.x+item.width/2} ${g.y+item.depth/2}) rotate(${g.rotation}) translate(${-item.width/2} ${-item.depth/2})"><title>${esc(item.name)} · ${cm(item.width)} × ${cm(item.depth)} см${p.parentId?' · на столе':''}</title><rect class="outline" x="-3" y="-3" width="${item.width+6}" height="${item.depth+6}" rx="5" fill="transparent" stroke="transparent" stroke-width="2"/>${equipmentDrawing(item.kind,item.width,item.depth)}${!p.parentId?`<text class="object-label" text-anchor="middle" x="${item.width/2}" y="${item.depth+23}" transform="rotate(${-g.rotation} ${item.width/2} ${item.depth+23})">${esc(item.kind==='xerox'?'Xerox Color 550':item.name.length>24?item.name.slice(0,22)+'…':item.name)}</text>`:''}${selected===p.id?`<circle cx="0" cy="0" r="3" fill="#087f74"/><circle cx="${item.width}" cy="${item.depth}" r="3" fill="#087f74"/>`:''}</g>`;
 }).join('');
 return `<svg class="floorplan" viewBox="${vx} ${vy} ${vw} ${vh}" xmlns="http://www.w3.org/2000/svg" aria-label="План помещения. Объекты можно перетаскивать; стрелки клавиатуры перемещают выбранный объект." role="img"><defs><pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#dce3e2" stroke-width=".45"/></pattern><filter id="floor-shadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="6" stdDeviation="9" flood-color="#203b38" flood-opacity=".07"/></filter></defs>
 <rect x="-8" y="-8" width="${w+16}" height="${h+16}" rx="2" fill="#fff" filter="url(#floor-shadow)"/>
 <rect width="${w}" height="${h}" fill="#fff"/>${grid}
 <text x="${w/2}" y="${h*.53}" text-anchor="middle" class="room-label">ТИПОГРАФИЯ</text>
 <text x="${w/2}" y="${h*.53+25}" text-anchor="middle" class="small-label">предварительная расстановка</text>
 <path class="wall" d="M0 0H${w}V${h}H0V0"/>
 <path d="M${doorX} ${h}h${r.mainDoor}" stroke="#fff" stroke-width="12"/>
 <path class="door-arc" d="M${doorX} ${h}v-${r.mainDoor}A${r.mainDoor} ${r.mainDoor} 0 0 1 ${doorX+r.mainDoor} ${h}"/>
 <path d="M0 ${r.sideWall}v${r.sideDoor}" stroke="#fff" stroke-width="12"/>
 <path class="wall-dashed" d="M0 ${r.sideWall}h-${r.nicheDepth}v${r.sideDoor}h${r.nicheDepth}"/>
 <path class="door-arc" d="M-${r.nicheDepth} ${r.sideWall}h${r.sideDoor}A${r.sideDoor} ${r.sideDoor} 0 0 1 -${r.nicheDepth} ${r.sideWall+r.sideDoor}"/>
 ${fixtures}${placements}
 ${dimension(0,-34,w,-34,cm(w/100)+' м · расчёт',true)}
 ${dimension(w+40,0,w+40,h,cm(h/100)+' м · расчёт',true)}
 ${dimension(0,-64,r.backClear,-64,cm(r.backClear/100)+' м')}
 ${dimension(w+72,r.cornerLength,w+72,r.cornerLength+r.sideClear,cm(r.sideClear/100)+' м')}
 <text x="${doorX+r.mainDoor/2}" y="${h+36}" class="dimension-label" text-anchor="middle">Вход · ${cm(r.mainDoor)} см</text>
 <text x="-${r.nicheDepth+20}" y="${r.sideWall+r.sideDoor/2}" class="dimension-label" text-anchor="middle" transform="rotate(-90 -${r.nicheDepth+20} ${r.sideWall+r.sideDoor/2})">Дверь · ${cm(r.sideDoor)} см</text>
 </svg>`;
}

export class PlanController{
 constructor(container,getState,getSelected,onSelect,onCommit,onLive,options){Object.assign(this,{container,getState,getSelected,onSelect,onCommit,onLive,options});this.drag=null;
 this.down=this.pointerDown.bind(this);this.move=this.pointerMove.bind(this);this.up=this.pointerUp.bind(this);
 container.addEventListener('pointerdown',this.down);container.addEventListener('pointermove',this.move);container.addEventListener('pointerup',this.up);container.addEventListener('pointercancel',this.up);
 }
 destroy(){this.container.removeEventListener('pointerdown',this.down);this.container.removeEventListener('pointermove',this.move);this.container.removeEventListener('pointerup',this.up);this.container.removeEventListener('pointercancel',this.up);}
 point(event){const svg=this.container.querySelector('svg');if(!svg)return{x:0,y:0};const matrix=svg.getScreenCTM();if(!matrix)return{x:0,y:0};return new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());}
 pointerDown(e){if(e.button!==0)return;const pEl=e.target.closest('[data-placement]'),fEl=e.target.closest('[data-fixture]');const id=pEl?.dataset.placement||fEl?.dataset.fixture;
 if(!id){this.onSelect(null);return;}e.preventDefault();this.onSelect(id);const state=this.getState(),obj=pEl?state.placements.find(x=>x.id===id):state.fixtures.find(x=>x.id===id);if(!obj||obj.locked)return;
 const start=this.point(e);this.drag={id,fixture:!!fEl,start,x:obj.x,y:obj.y,before:clone(state),moved:false};this.container.setPointerCapture(e.pointerId);
 }
 pointerMove(e){if(!this.drag)return;e.preventDefault();const state=this.getState(),d=this.drag,obj=(d.fixture?state.fixtures:state.placements).find(x=>x.id===d.id);if(!obj)return;
 const q=this.point(e);let dx=q.x-d.start.x,dy=q.y-d.start.y;
 if(obj.parentId){const par=state.placements.find(x=>x.id===obj.parentId),pi=par&&getItem(state,par),item=getItem(state,obj);const move=rotatePoint(dx,dy,-(par?.rotation||0));dx=move.x;dy=move.y;obj.x=round(clamp(d.x+dx,0,Math.max(0,(pi?.width||0)-item.width)));obj.y=round(clamp(d.y+dy,0,Math.max(0,(pi?.depth||0)-item.depth)));}
 else {const step=this.options().snap?5:0.1;obj.x=round(Math.round((d.x+dx)/step)*step);obj.y=round(Math.round((d.y+dy)/step)*step);}
 d.moved ||= Math.abs(dx)+Math.abs(dy)>0.5;this.onLive();
 }
 pointerUp(){if(!this.drag)return;const d=this.drag;this.drag=null;if(d.moved)this.onCommit(d.before);}
}
