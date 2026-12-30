// Viking village: buildings only. How they are arranged on an island is in java/skyreach/SkyStructure.java ("surround").
// Every building has G rows of cobblestone foundation, its floor at y=G and its front door on the north side (z=0).
export const G=3;
export function village({T,wr,D,WG,chest,barrel,AIR}){
const mc=n=>n&&!n.includes(':')?'minecraft:'+n:n;
const solid=b=>b&&!/air|fence|wall|pane|stairs|slab|door|lantern|torch|bed|banner|carpet|chest|ladder|campfire|wheat|potatoes|carrots|water|bars|chain|button|pressure|bell|grindstone|stonecutter|anvil|candle|head|skull|cobweb|lectern|composter|rod|sign|path|farmland/.test(b);
class B extends T{
  constructor(w,h,d,seed,g=G){super(w,h+g,d,seed);this.g=g;this.w=w;this.d=d;this.ents=[];}
  get(x,y,z){return this.m.get([x,y+this.g,z].join())?.b;}
  p(x,y,z,b){ if(Array.isArray(b))this.set(x,y+this.g,z,b); else this.set(x,y+this.g,z,mc(b)); }                                   // y=0 is the floor
  box(x0,y0,z0,x1,y1,z1,f){for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const b=typeof f==='function'?f(x,y,z):f;if(b)this.p(x,y,z,b);}}
  stone(){return this.pick('cobblestone','cobblestone','stone','mossy_cobblestone','andesite');}
  ground(x0,z0,x1,z1,floor,h){this.box(x0,-this.g,z0,x1,-1,z1,()=>this.stone());this.box(x0,0,z0,x1,0,z1,floor);this.box(x0,1,z0,x1,h,z1,AIR);}
  mob(id,x,y,z,extra={}){this.ents.push({pos:[x+.5,y+this.g,z+.5],blockPos:[x,y+this.g,z],nbt:{id,...extra}});}
  // Steep Norse roof along z, eaves at x0/x1 on height y, dragon-head gables at both ends
  roof(x0,x1,z0,z1,y,wood,gable){const mid=(x0+x1)/2;
    for(let x=x0;x<=x1;x++){const s=Math.min(x-x0,x1-x),ry=y+s;for(let z=z0;z<=z1;z++){
      if(x===mid)this.p(x,ry,z,`${wood}_log[axis=z]`);else this.p(x,ry,z,`${wood}_stairs[facing=${x<mid?'east':'west'},half=bottom]`);
      if(s>0&&z>z0&&z<z1)this.p(x,ry-1,z,(z===z0+1||z===z1-1)?gable:`${wood}_planks`);
      if(z===z0+1||z===z1-1)for(let k=y+1;k<ry-1;k++)if(x>x0+1&&x<x1-1)this.p(x,k,z,gable);else if(k<ry)this.p(x,k,z,gable);}}
    const top=y+mid-x0; for(const [z,f] of [[z0,'north'],[z1,'south']]){this.p(mid,top+1,z,`${wood}_log[axis=y]`);this.p(mid,top+2,z,`${wood}_stairs[facing=${f==='north'?'south':'north'},half=top]`);}
    return top;}
  door(x,z,wood='spruce'){this.p(x,1,z,`${wood}_door[facing=south,half=lower]`);this.p(x,2,z,`${wood}_door[facing=south,half=upper]`);}
  bed(x,z,c){this.p(x,1,z,`${c}_bed[facing=south,part=foot]`);this.p(x,1,z+1,`${c}_bed[facing=south,part=head]`);}
  join(){ // fences, panes and walls only connect by themselves when a player places them
    for(const [k,o] of this.m){const kind=/_fence$/.test(o.b)?'f':/_pane$|iron_bars$/.test(o.b)?'p':/cobblestone_wall$|_brick_wall$/.test(o.b)?'w':0;if(!kind)continue;const [x,y,z]=o.p,q=[];
      for(const [s,dx,dz] of [['north',0,-1],['south',0,1],['west',-1,0],['east',1,0]]){const n=this.m.get([x+dx,y,z+dz].join())?.b; const same=n&&(kind==='f'?/_fence(\[|$)|fence_gate/:kind==='p'?/_pane|iron_bars|_wall(\[|$)/:/cobblestone_wall|_brick_wall|_pane|fence_gate/).test(n); const on=!!(same||solid(n)); if(kind==='w')q.push(`${s}=${on?'low':'none'}`);else q.push(`${s}=${on}`);}
      if(kind==='w')q.push('up=true'); o.b+=`[${q.join()}]`;}}
  done(name){this.join();this.save(name);}
}
const villager=(b,x,y,z)=>b.mob('minecraft:villager',x,y,z,{VillagerData:{profession:'minecraft:none',level:1,type:'minecraft:snow'}});

{ // Square: bonfire, village bell, carved posts
  const b=new B(15,8,15,3); b.ground(0,0,14,14,(x,y,z)=>Math.hypot(x-7,z-7)>7.6?null:b.pick('cobblestone','gravel','stone_bricks','mossy_cobblestone','andesite'),7);
  for(const [k,o] of b.m)if(Math.hypot(o.p[0]-7,o.p[2]-7)>7.6)b.m.delete(k);
  b.box(5,1,5,9,1,9,(x,y,z)=>{const e=Math.max(Math.abs(x-7),Math.abs(z-7));return e===2?(Math.abs(x-7)===2&&Math.abs(z-7)===2?'polished_andesite':'cobblestone_wall'):'campfire[lit=true,signal_fire=true]';});
  b.box(6,0,6,8,0,8,'hay_block'); 
  for(const [x,z] of [[2,3],[12,3],[2,11],[12,11]]){b.box(x,1,z,x,4,z,'stripped_spruce_log[axis=y]');b.p(x,5,z,'chiseled_stone_bricks');b.p(x,6,z,'lantern');}
  b.p(7,1,12,'chiseled_stone_bricks');b.p(7,2,12,'bell[attachment=floor,facing=north]');
  for(const [x,f] of [[4,'east'],[10,'west']])b.box(x,1,6,x,1,8,`spruce_stairs[facing=${f==='east'?'west':'east'}]`);
  b.mob('minecraft:iron_golem',7,1,2); b.done('village/square'); }

{ // Great hall: the chief's mead hall
  const W=15,L=23,b=new B(W,17,L,11); b.ground(1,1,W-2,L-2,(x,y,z)=>x>=6&&x<=8?'stone_bricks':'spruce_planks',5);
  b.box(1,1,1,W-2,5,L-2,(x,y,z)=>{const ex=x===1||x===W-2,ez=z===1||z===L-2;if(!ex&&!ez)return null;const post=(ex&&(z-1)%4===0)||(ez&&(x-1)%4===0);return post?'dark_oak_log':y===1?b.stone():y===5?'stripped_dark_oak_log[axis='+(ex?'z':'x')+']':'spruce_planks';});
  for(const z of [3,7,11,15,19])for(const x of [1,W-2])b.p(x,3,z,'glass_pane');
  const top=b.roof(0,W-1,0,L-1,5,'dark_oak','stripped_spruce_log[axis=y]');
  b.box(6,1,1,8,3,1,null); b.p(6,1,1,'dark_oak_door[facing=south,half=lower,hinge=left]');b.p(6,2,1,'dark_oak_door[facing=south,half=upper,hinge=left]');b.p(7,1,1,'dark_oak_door[facing=south,half=lower,hinge=right]');b.p(7,2,1,'dark_oak_door[facing=south,half=upper,hinge=right]');
  b.p(4,3,0,'red_wall_banner[facing=north]');b.p(10,3,0,'red_wall_banner[facing=north]');b.p(5,1,0,'spruce_fence');b.p(5,2,0,'lantern');b.p(8,1,0,'spruce_fence');b.p(8,2,0,'lantern');
  for(const z of [7,13])for(const x of [4,10]){b.box(x,1,z,x,8,z,'stripped_dark_oak_log[axis=y]');b.p(x,4,z-1,'wall_torch[facing=north]');b.p(x,4,z+1,'wall_torch[facing=south]');}
  // fire pit down the middle, tables on both sides
  b.box(6,1,8,8,1,12,(x,y,z)=>x===7&&z>8&&z<12?'campfire[lit=true]':'stone_brick_wall'); 
  for(const [x,s] of [[3,'west'],[11,'east']])for(let z=8;z<=12;z++){b.p(x,1,z,'spruce_fence');b.p(x,2,z,z%2?'brown_carpet':'white_carpet');b.p(s==='west'?2:12,1,z,`spruce_stairs[facing=${s}]`);b.p(s==='west'?5:9,1,z,`spruce_stairs[facing=${s==='west'?'east':'west'}]`);}
  // chief's end
  b.box(3,1,17,11,1,20,'stripped_spruce_log[axis=x]'); b.box(5,1,16,9,1,16,'spruce_stairs[facing=south]'); b.p(7,2,19,'dark_oak_stairs[facing=south]');b.p(6,2,19,'dark_oak_log');b.p(8,2,19,'dark_oak_log');b.p(6,3,19,'skeleton_skull[rotation=0]');b.p(8,3,19,'skeleton_skull[rotation=0]');
  for(const x of [5,7,9])b.p(x,5,20,'red_wall_banner[facing=north]'); b.p(3,2,20,chest('village_hall','north'));b.p(11,2,20,chest('village_hall','north'));b.p(4,2,20,barrel('supplies'));
  b.p(2,1,3,barrel('supplies'));b.p(2,1,4,'barrel[facing=up]');b.p(2,2,3,'barrel[facing=up]');b.p(12,1,3,'smoker[facing=west]');b.p(12,1,4,'cauldron');
  for(const z of [5,10,15]){b.p(7,8,z,'chain[axis=y]');b.p(7,7,z,'lantern[hanging=true]');for(let y=9;y<top-1;y++)b.p(7,y,z,'chain[axis=y]');}
  villager(b,4,1,14);villager(b,10,1,14); b.done('village/hall'); }

const house=(name,W,L,seed,wood,wall,color,beds,inside)=>{const b=new B(W,12+(W-9)/2,L,seed),h=3,mid=(W-1)/2; b.ground(1,1,W-2,L-2,'spruce_planks',h+1);
  b.box(1,1,1,W-2,h,L-2,(x,y,z)=>{const ex=x===1||x===W-2,ez=z===1||z===L-2;if(!ex&&!ez)return null;return ex&&ez?`${wood}_log`:y===1?b.stone():wall;});
  for(let z=3;z<L-2;z+=3)for(const x of [1,W-2])b.p(x,2,z,'glass_pane'); b.p(mid,2,L-2,'glass_pane');
  b.roof(0,W-1,0,L-1,h,wood,wall); b.door(mid,1); b.p(mid-1,2,0,'wall_torch[facing=north]'); b.p(mid+1,2,0,`${color}_wall_banner[facing=north]`);
  for(let i=0;i<beds;i++)b.bed(i%2?W-3:2,L-4-3*(i>>1),color);
  b.p(mid,3+mid-2,Math.floor(L/2),'lantern[hanging=true]'); b.p(mid,1,L-3,'furnace[facing=north]'); inside(b,W,L,mid); for(let i=0;i<Math.ceil(beds/2);i++)villager(b,mid,1,3+i*2); b.done('village/'+name);};
house('house_long',9,13,31,'spruce','stripped_spruce_log[axis=y]','red',4,(b,W,L)=>{b.p(2,1,2,barrel('supplies'));b.p(W-3,1,2,'crafting_table');b.p(2,1,4,'spruce_fence');b.p(2,2,4,'spruce_pressure_plate');});
house('house_small',7,9,32,'dark_oak','spruce_planks','blue',1,(b,W,L)=>{b.p(2,1,2,chest('village','south'));b.p(W-3,1,2,'loom[facing=west]');b.p(W-3,1,5,'potted_fern');});
house('house_hunter',9,10,33,'spruce','dark_oak_planks','white',2,(b,W,L)=>{b.p(2,1,2,chest('village','south'));b.p(3,1,2,'cartography_table');b.p(W-3,1,2,'fletching_table');b.p(W-3,1,3,'bookshelf');b.p(W-3,2,3,'skeleton_skull[rotation=12]');});

{ // Smithy: open front, Viking Anvil (makes a Hooligan villager)
  const b=new B(11,12,9,41); b.ground(1,1,9,7,()=>b.pick('cobblestone','stone','andesite'),4);
  for(const [x,z] of [[1,1],[9,1],[1,7],[9,7]])b.box(x,1,z,x,3,z,'spruce_log'); b.box(1,1,2,1,2,6,()=>b.stone());b.box(9,1,2,9,2,6,()=>b.stone());b.box(2,1,7,8,3,7,()=>b.stone()); b.box(1,3,2,1,3,6,'spruce_planks');b.box(9,3,2,9,3,6,'spruce_planks');b.box(2,3,1,8,3,1,'stripped_spruce_log[axis=x]');
  b.roof(0,10,0,8,3,'dark_oak','spruce_planks'); b.box(4,1,5,6,1,6,(x,y,z)=>x===5?'lava_cauldron':'bricks');b.box(4,2,6,6,3,6,'bricks');b.p(5,2,6,AIR);
  b.p(3,1,3,'bookofdragons:viking_anvil');b.p(7,1,3,'anvil[facing=north]');b.p(8,1,5,'blast_furnace[facing=west]');b.p(8,1,4,'smithing_table');b.p(2,1,5,'water_cauldron[level=3]');b.p(2,1,4,'grindstone[face=floor,facing=east]');b.p(2,1,6,chest('forge','east'));b.p(8,1,6,barrel('supplies'));
  b.p(3,2,1,AIR);b.p(5,2,1,'lantern[hanging=true]');villager(b,5,1,3);b.done('village/smithy'); }

{ // Yak pen with a shelter
  const b=new B(13,7,12,51); b.ground(0,0,12,11,()=>b.pick('grass_block','coarse_dirt','grass_block','podzol'),6);
  b.box(0,1,0,12,1,11,(x,y,z)=>x%12===0||z%11===0?'spruce_fence':null); b.p(6,1,0,'spruce_fence_gate[facing=north]'); for(const [x,z] of [[0,0],[12,0],[0,11],[12,11]]){b.p(x,1,z,'spruce_log');b.p(x,2,z,'lantern');}
  for(const x of [2,6,10])for(const z of [7,10])b.box(x,1,z,x,z===7?3:4,z,'spruce_log'); b.box(1,4,6,11,4,8,'spruce_slab[type=bottom]');b.box(1,4,9,11,4,11,'spruce_slab[type=top]');
  b.box(3,1,9,5,1,10,'hay_block');b.p(4,2,10,'hay_block');b.p(8,1,10,'water_cauldron[level=3]');b.p(9,1,10,barrel('supplies'));
  for(const [x,z] of [[3,3],[9,4]])b.mob('bookofdragons:yak',x,1,z); b.mob('minecraft:sheep',6,1,4);b.mob('minecraft:sheep',7,1,5); b.done('village/pen'); }

{ // Farm
  const b=new B(11,4,11,61); b.ground(0,0,10,10,(x,y,z)=>x%10===0||z%10===0?'spruce_log[axis='+(x%10===0?'z':'x')+']':x===5?(z===5?'dirt_path':'water'):'farmland[moisture=7]',3); b.box(5,0,1,5,0,9,'water');b.p(5,1,0,AIR);
  b.box(1,1,1,9,1,9,(x,y,z)=>x===5?null:x<3?`wheat[age=${b.pick(5,6,7)}]`:x<5?`potatoes[age=${b.pick(4,6,7)}]`:x<8?`beetroots[age=${b.pick(1,2,3)}]`:`carrots[age=${b.pick(4,6,7)}]`);
  b.p(5,1,1,'spruce_slab[type=bottom]');b.p(5,1,9,'composter');for(const [x,z] of [[0,0],[10,0],[0,10],[10,10]]){b.p(x,1,z,'spruce_fence');b.p(x,2,z,'lantern');} villager(b,5,2,1); b.done('village/farm'); }

{ // Lookout: tall mast with a brazier, to spot the village from the air
  const b=new B(7,17,7,71); b.ground(1,1,5,5,()=>b.stone(),13); for(const [x,z] of [[1,1],[5,1],[1,5],[5,5]])b.box(x,1,z,x,12,z,'spruce_log');
  for(const y of [4,8])b.box(1,y,1,5,y,5,(x,yy,z)=>(x%4===1)!==(z%4===1)?'stripped_spruce_log[axis='+(z%4===1?'x':'z')+']':null);
  b.box(3,1,4,3,11,4,'spruce_log');b.box(3,1,3,3,12,3,'ladder[facing=north]'); b.box(0,12,0,6,12,6,(x,y,z)=>x===3&&z===3?null:'spruce_planks'); b.box(0,13,0,6,13,6,(x,y,z)=>x%6===0||z%6===0?'spruce_fence':AIR);
  b.p(3,13,5,'cobblestone_wall');b.p(3,14,5,'campfire[lit=true]'); b.p(5,13,5,chest('watchtower','north')); for(const [x,z] of [[0,0],[6,0]]){b.p(x,14,z,'lantern');} b.done('village/lookout'); }

{ // Landing pad: somewhere to set a dragon down
  const b=new B(15,6,15,81); const r=(x,z)=>Math.hypot(x-7,z-7); b.ground(0,0,14,14,(x,y,z)=>{const q=r(x,z);return q>7.5?null:q>6.4?'stripped_dark_oak_log[axis=y]':q>4&&q<5?'red_wool':q<1.5?'red_wool':x%2?'spruce_planks':'stripped_spruce_log[axis=z]';},5);
  for(const [k,o] of b.m)if(r(o.p[0],o.p[2])>7.5)b.m.delete(k);
  for(const [x,z] of [[2,3],[12,3],[2,11],[12,11]]){b.box(x,1,z,x,3,z,'dark_oak_fence');b.p(x,4,z,'lantern');} b.p(6,1,13,barrel('landing'));b.p(7,1,13,'hay_block');b.p(8,1,13,'hay_block');b.p(7,2,13,'hay_block'); b.done('village/landing'); }

{ // Fish racks
  const b=new B(9,5,7,91); b.ground(0,0,8,6,()=>b.pick('coarse_dirt','gravel','dirt_path'),4);
  for(const z of [2,4]){for(const x of [1,7])b.box(x,1,z,x,3,z,'spruce_fence');b.box(2,3,z,6,3,z,'spruce_fence');for(let x=2;x<=6;x+=2)b.p(x,2,z,'chain[axis=y]');}
  b.p(4,1,5,barrel('supplies'));b.p(5,1,5,'barrel[facing=up]');b.p(4,2,5,'lantern'); b.done('village/racks'); }

{ // Sky port: rows z=34..46 stand on the island, everything before that hangs over the edge
  const F=6,LAND=34,b=new B(25,17,47,111,F), hull='dark_oak_planks';
  // quay
  b.box(2,-F,LAND,22,-1,46,()=>b.stone()); b.box(2,0,LAND,22,0,46,(x,y,z)=>x>=10&&x<=14?(x%4===2?'stripped_spruce_log[axis=z]':'spruce_planks'):b.pick('cobblestone','stone_bricks','andesite','mossy_cobblestone')); b.box(2,1,LAND,22,9,46,AIR);
  // pier, with braces back into the cliff
  b.box(10,0,0,14,0,LAND-1,(x,y,z)=>x%4===2?'stripped_spruce_log[axis=z]':'spruce_planks'); b.box(10,1,12,14,4,LAND-1,AIR);
  for(let z=3;z<LAND;z+=6)b.box(9,-1,z,15,-1,z,'spruce_log[axis=x]'); for(const x of [10,14])for(let n=0;n<F;n++){b.p(x,-F+n,LAND-1-n,'spruce_log');b.p(x,-F+n,LAND-2-n,'spruce_log[axis=z]');}
  for(let z=13;z<LAND;z++)for(const x of [10,14]){const gap=z>=17&&z<=19;if(!gap)b.p(x,1,z,'spruce_fence');} for(const z of [15,21,27,33])for(const x of [10,14]){b.p(x,1,z,'spruce_log');b.p(x,2,z,'spruce_fence');b.p(x,3,z,'lantern');}
  // dragon landing pad at the end
  const pad=(x,z)=>Math.hypot(x-12,z-6); b.box(6,0,0,18,0,12,(x,y,z)=>{const q=pad(x,z);return q>6.5?null:q>5.4?'stripped_dark_oak_log[axis=y]':(q>3&&q<4)||q<1.2?'red_wool':'spruce_planks';}); b.box(6,1,0,18,5,12,(x,y,z)=>pad(x,z)>6.5?null:AIR);
  for(const [x,z] of [[7,3],[17,3],[7,9],[17,9]]){b.box(x,1,z,x,2,z,'dark_oak_fence');b.p(x,3,z,'lantern');} b.p(12,-1,6,'spruce_log');
  // ships: hull along z, deck level with the pier
  const ship=(cx,z0,z1,wide,low,mast)=>{const cz=(z0+z1)/2,half=(z,y)=>Math.round((wide*(0.55+0.45*(y-low)/(1-low)))*Math.sqrt(Math.max(0,1-((z-cz)/((z1-z0)/2+.4))**2)));
    for(let z=z0;z<=z1;z++)for(let y=low;y<=1;y++){const h=half(z,y);for(let x=cx-h;x<=cx+h;x++){const shell=y===low||Math.abs(x-cx)===h||z===z0||z===z1; if(y===1)b.p(x,y,z,shell?'stripped_dark_oak_log[axis=z]':AIR);else b.p(x,y,z,shell?hull:y===0?'spruce_planks':AIR);}}
    for(const [z,f] of [[z0,'north'],[z1,'south']]){b.box(cx,0,z,cx,mast?5:3,z,'dark_oak_log');b.p(cx,mast?6:4,z,'dark_oak_stairs[facing='+(f==='north'?'south':'north')+',half=top]');}
    b.box(cx-3,2,z0+1,cx+3,4,z1-1,(x,y,z)=>b.get(x,1,z)?AIR:null); };
  ship(20,8,28,3,-4,true); b.box(20,1,17,20,14,17,'spruce_log'); b.box(16,12,17,24,12,17,(x)=>x===20?null:'spruce_log[axis=x]'); b.box(16,5,16,24,12,16,(x)=>(x&1)?'red_wool':'white_wool'); b.p(20,15,17,'lantern');
  b.box(15,0,18,17,0,18,'spruce_slab[type=top]'); b.box(16,1,18,18,2,18,AIR); // gangplank
  b.p(20,0,21,'ladder[facing=south]');b.box(20,-3,21,20,-1,21,'ladder[facing=south]');b.box(20,-3,20,20,-1,20,'dark_oak_log'); // hatch to the hold
  b.p(20,-3,24,chest('longship','north'));b.p(19,-3,23,barrel('landing'));b.p(21,-3,23,barrel('supplies'));b.p(20,-3,22,AIR); b.p(20,1,25,chest('port','north')); b.p(20,1,11,'lantern');
  ship(5,12,24,2,-2,false); b.box(7,0,18,9,0,18,'spruce_slab[type=top]');b.box(6,1,18,8,2,18,AIR);b.p(5,1,15,'hay_block');b.p(5,1,21,barrel('landing'));b.p(5,1,14,'hay_block');
  // warehouse, open towards the pier
  for(const [x,z] of [[15,36],[21,36],[15,40],[21,40],[15,44],[21,44]])b.box(x,1,z,x,3,z,'spruce_log'); b.box(15,1,45,21,3,45,'spruce_planks');b.box(21,1,37,21,3,44,(x,y,z)=>z%4===0?null:'spruce_planks'); b.box(15,3,37,15,3,44,(x,y,z)=>z%4===0?null:'stripped_spruce_log[axis=z]');
  b.roof(14,22,35,46,3,'dark_oak','spruce_planks'); b.p(18,4,40,'lantern[hanging=true]');
  b.p(20,1,44,chest('port','west'));b.p(20,1,43,barrel('supplies'));b.p(20,1,42,'barrel[facing=up]');b.p(20,2,42,'barrel[facing=up]');b.p(19,1,44,'hay_block');b.p(20,1,38,'crafting_table');b.p(20,1,39,'cartography_table');b.p(17,1,44,'barrel[facing=up]');
  // crane with a load over the edge
  b.box(5,1,37,5,8,37,'spruce_log');b.box(5,8,28,5,8,40,(x,y,z)=>z===37?null:'stripped_spruce_log[axis=z]');b.p(5,7,36,'spruce_log');b.p(5,7,38,'spruce_log');b.box(5,4,29,5,7,29,'chain[axis=y]');b.p(5,3,29,'hay_block');b.box(4,7,40,6,7,40,'cobblestone');
  b.box(3,1,43,5,1,45,(x,y,z)=>b.rnd()<0.7?'barrel[facing=up]':'hay_block');b.p(4,2,44,'hay_block');b.p(8,1,44,chest('port','north'));
  // gate
  for(const x of [9,15]){if(x===9)b.box(x,1,46,x,5,46,'stripped_dark_oak_log[axis=y]');} b.box(9,1,LAND,9,5,LAND,'stripped_dark_oak_log[axis=y]');b.box(15,1,LAND,15,5,LAND,'stripped_dark_oak_log[axis=y]');b.box(8,5,LAND,16,5,LAND,'dark_oak_log[axis=x]');b.p(12,4,LAND,'lantern[hanging=true]');for(const x of [10,14])b.p(x,4,LAND,'red_banner[rotation=8]'.replace('red_banner[rotation=8]','lantern[hanging=true]'));
  b.p(9,6,46,'lantern');
  for(const x of [2,3,4,5,6,7,8])b.p(x,1,LAND,'spruce_fence');for(const x of [16,17,18,19,20,21,22])b.p(x,1,LAND,'spruce_fence');
  b.mob('bookofdragons:hooligan_drifter',12,1,40);villager(b,7,1,40);villager(b,18,1,41);b.done('port'); }

for(let i=0;i<3;i++){ // Path tiles: laid on whatever slope is there
  const t=new T(3,1,3,101+i); t.fill(0,0,0,2,0,2,(x,y,z)=>(x!==1&&z!==1&&t.rnd()<0.45)?null:t.pick('minecraft:dirt_path','minecraft:gravel','minecraft:dirt_path','minecraft:coarse_dirt')); t.save('village/path_'+i); }

const pool=(id,els,projection='rigid')=>wr(WG+`template_pool/village/${id}.json`,{fallback:'minecraft:empty',elements:els.map(([n,weight])=>({weight,element:{element_type:'minecraft:single_pool_element',location:'skyreach:village/'+n,processors:'minecraft:empty',projection}}))});
for(const n of ['square','hall','smithy','pen','farm','lookout','landing','racks'])pool(n,[[n,1]]);
pool('house',[['house_long',2],['house_small',3],['house_hunter',2]]); pool('path',[['path_0',1],['path_1',1],['path_2',1]],'terrain_matching');
wr(WG+'template_pool/port.json',{fallback:'minecraft:empty',elements:[{weight:1,element:{element_type:'minecraft:single_pool_element',location:'skyreach:port',processors:'minecraft:empty',projection:'rigid'}}]});
// no terrain_adaptation: it would grow earth under the pier
wr(WG+'structure/sky_port.json',{type:'skyreach:sky_structure',biomes:'#minecraft:is_overworld',spawn_overrides:{},step:'surface_structures',terrain_adaptation:'none',start_pool:'skyreach:port',foundation:6,max_slope:4,shore:13});
const V=n=>'skyreach:village/'+n;
wr(WG+'structure/viking_village.json',{type:'skyreach:sky_structure',biomes:'#minecraft:is_overworld',spawn_overrides:{},step:'surface_structures',terrain_adaptation:'beard_thin',start_pool:V('square'),
  foundation:G,max_slope:5,surround:['hall','smithy','landing','house','house','pen','house','farm','lookout','house','racks','house'].map(V),min_surround:7,path:V('path')});
}
