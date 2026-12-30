// Things to do on the islands: ruins, roosts, villages, ports, loot.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
import {village} from './village.mjs';
export function content(wr,out,rd){
const D='data/skyreach/', WG=D+'worldgen/';
// ---- Structure templates
const chest=(table,facing='north')=>[`minecraft:chest[facing=${facing}]`,{id:'minecraft:chest',LootTable:'skyreach:chests/'+table}];
const barrel=(table)=>['minecraft:barrel[facing=up]',{id:'minecraft:barrel',LootTable:'skyreach:chests/'+table}];
const spawner=(mob)=>['minecraft:spawner',{id:'minecraft:mob_spawner',SpawnData:{entity:{id:mob}}}];
class T{ constructor(x,y,z,seed){this.s=[x,y,z];this.m=new Map();this.r=seed;}
  rnd(){this.r=(Math.imul(this.r,1103515245)+12345)&0x7fffffff;return this.r/0x7fffffff;}
  pick(...a){return a[Math.floor(this.rnd()*a.length)%a.length];}
  set(x,y,z,b,nbt){if(x<0||y<0||z<0||x>=this.s[0]||y>=this.s[1]||z>=this.s[2])throw new Error('outside template '+[x,y,z]);if(Array.isArray(b)){[b,nbt]=b;}this.m.set([x,y,z].join(),{p:[x,y,z],b,nbt});}
  fill(x0,y0,z0,x1,y1,z1,f){for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const b=typeof f==='function'?f(x,y,z):f;if(b)this.set(x,y,z,b);}}
  brick(){return this.pick('minecraft:stone_bricks','minecraft:stone_bricks','minecraft:cracked_stone_bricks','minecraft:mossy_stone_bricks','minecraft:cobblestone','minecraft:mossy_cobblestone');}
  save(name){ const pal=[],idx=new Map(),blocks=[]; for(const {p,b,nbt} of this.m.values()){ if(!idx.has(b)){idx.set(b,pal.length);const [,n,q]=b.match(/^([^\[]+)(?:\[(.*)\])?$/);const e={Name:n};if(q)e.Properties=Object.fromEntries(q.split(',').map(k=>k.split('=')));pal.push(e);} const o={pos:p,state:idx.get(b)};if(nbt)o.nbt=nbt;blocks.push(o);}
    const f=path.join(out,D,'structure',name+'.nbt');fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,zlib.gzipSync(nbtFile({size:this.s,palette:pal,blocks,entities:(this.ents??[]).map(e=>({...e,pos:e.pos.map(v=>({double:v}))})),DataVersion:3955})));}}
function nbtFile(o){const c=[];const i8=v=>c.push(Buffer.from([v])),i32=v=>{const b=Buffer.alloc(4);b.writeInt32BE(v);c.push(b);},str=s=>{const b=Buffer.from(s);const l=Buffer.alloc(2);l.writeUInt16BE(b.length);c.push(l,b);};
  const id=v=>v.double!==undefined?6:typeof v==='number'?3:typeof v==='string'?8:Array.isArray(v)?9:10; const w=v=>{switch(id(v)){case 3:i32(v);break;case 6:{const b=Buffer.alloc(8);b.writeDoubleBE(v.double);c.push(b);break;}case 8:str(v);break;case 9:i8(v.length?id(v[0]):0);i32(v.length);v.forEach(w);break;default:for(const[k,x]of Object.entries(v)){i8(id(x));str(k);w(x);}i8(0);}};i8(10);str('');w(o);return Buffer.concat(c);}
const AIR='minecraft:air';
{ // Watchtower: climb the ladder, chest at the top
  const t=new T(9,17,9,7); t.fill(0,0,0,8,0,8,(x,y,z)=>(x%8||z%8)?t.brick():null);
  t.fill(1,1,1,7,10,7,(x,y,z)=>{const edge=x===1||x===7||z===1||z===7,corner=(x===1||x===7)&&(z===1||z===7);if(corner)return 'minecraft:spruce_log';if(!edge)return AIR;if(x===4&&z===7)return 'minecraft:stone_bricks';return t.rnd()<y*0.025?AIR:t.brick();});
  t.fill(4,1,1,4,2,1,AIR); t.fill(1,5,4,1,6,4,AIR); t.fill(7,5,4,7,6,4,AIR);
  t.fill(0,11,0,8,11,8,'minecraft:spruce_planks'); t.fill(0,12,0,8,14,8,(x,y,z)=>{const c=(x%8===0)&&(z%8===0),e=x%8===0||z%8===0;return c?'minecraft:spruce_log':e&&y===12&&t.rnd()<0.8?'minecraft:spruce_fence':AIR;});
  t.fill(0,15,0,8,15,8,()=>t.rnd()<0.75?'minecraft:spruce_slab[type=bottom]':AIR); t.fill(2,16,2,6,16,6,()=>t.rnd()<0.7?'minecraft:spruce_slab[type=bottom]':AIR);
  t.fill(4,1,6,4,11,6,'minecraft:ladder[facing=north]'); t.set(2,12,2,chest('watchtower','south')); t.set(6,12,2,'minecraft:lantern'); t.set(2,1,2,barrel('supplies')); t.set(6,4,6,'minecraft:cobweb'); t.save('watchtower'); }
{ // Longship: a Viking ship that fell out of the sky, broken in two
  const t=new T(27,14,9,21); const half=(x,y)=>Math.round((1.6+y*0.75)*Math.sqrt(Math.max(0,1-((x-13)/13.4)**2))); const gone=(x)=>x>=15&&x<=18?0.75:0.06;
  for(let x=0;x<27;x++)for(let y=0;y<=4;y++){const h=Math.min(4,half(x,y));for(let z=4-h;z<=4+h;z++){const shell=y===0||Math.abs(z-4)===h; if(t.rnd()<gone(x))continue; if(shell)t.set(x,y,z,y===4?'minecraft:stripped_dark_oak_log[axis=x]':'minecraft:dark_oak_planks'); else t.set(x,y,z,y===1&&t.rnd()<0.85?'minecraft:spruce_slab[type=top]':AIR);}}
  for(const x of [0,26]){t.fill(x,2,4,x,8,4,'minecraft:dark_oak_log');t.set(x,9,4,'minecraft:carved_pumpkin[facing='+(x?'east':'west')+']');}
  t.fill(10,1,4,10,13,4,'minecraft:spruce_log'); t.fill(10,11,0,10,11,8,(x,y,z)=>z===4?null:'minecraft:spruce_log[axis=z]'); t.fill(11,5,0,11,10,8,(x,y,z)=>t.rnd()<0.78?(z%2?'minecraft:red_wool':'minecraft:white_wool'):null);
  t.set(5,2,4,chest('longship','east')); t.set(21,2,4,chest('longship','west')); t.set(7,2,3,barrel('supplies')); t.set(7,2,5,barrel('supplies')); t.save('longship'); }
{ // Forge: a dragon-smith's workshop
  const t=new T(11,9,11,99); t.fill(0,0,0,10,0,10,()=>t.pick('minecraft:polished_andesite','minecraft:cobblestone','minecraft:andesite')); t.fill(1,1,1,9,5,9,AIR);
  for(let x=0;x<11;x++)for(let z=0;z<11;z++){if(x%10&&z%10)continue;const c=x%10===0&&z%10===0,h=c?5:1+Math.floor(t.rnd()*4);for(let y=1;y<=h;y++)t.set(x,y,z,c?'minecraft:spruce_log':t.brick());} t.fill(5,1,0,5,3,0,AIR);
  t.fill(3,1,7,7,3,9,'minecraft:bricks'); t.fill(4,4,8,6,8,9,'minecraft:bricks'); t.fill(5,4,8,5,8,8,AIR); t.fill(4,1,7,6,1,7,'minecraft:lava_cauldron'); t.fill(4,2,7,6,2,7,AIR);
  t.set(2,1,5,'minecraft:damaged_anvil[facing=north]'); t.set(8,1,5,'minecraft:smithing_table'); t.set(8,1,4,'minecraft:blast_furnace[facing=west]'); t.set(8,1,3,'minecraft:grindstone[face=floor,facing=west]'); t.set(2,1,3,'minecraft:water_cauldron[level=2]'); t.set(1,1,8,chest('forge','east')); t.set(9,1,8,barrel('supplies')); t.save('forge'); }
{ // Hoard: ladder shaft down to a guarded treasure chamber. y=15 is ground level.
  const t=new T(13,19,13,5); const wall=()=>t.pick('minecraft:deepslate_bricks','minecraft:cracked_deepslate_bricks','minecraft:deepslate_tiles','minecraft:cobbled_deepslate');
  t.fill(0,0,0,12,7,12,(x,y,z)=>x%12===0||z%12===0||y===0||y===7?wall():AIR); for(const x of [3,9])for(const z of [3,9])t.fill(x,1,z,x,6,z,'minecraft:polished_deepslate');
  t.fill(5,8,5,7,14,7,wall); t.fill(6,1,7,6,7,7,'minecraft:polished_deepslate'); t.fill(6,1,6,6,15,6,'minecraft:ladder[facing=north]'); t.set(6,15,7,'minecraft:deepslate_bricks');
  t.fill(4,15,4,8,15,8,(x,y,z)=>(x===4||x===8)&&(z===4||z===8)?'minecraft:deepslate_brick_wall':null); for(const x of [4,8])for(const z of [4,8]){t.set(x,16,z,'minecraft:deepslate_brick_wall');t.set(x,17,z,'minecraft:soul_lantern');}
  t.fill(5,1,1,7,1,2,'minecraft:gold_block'); t.set(6,2,1,'minecraft:gold_block'); t.set(4,1,1,'minecraft:raw_gold_block'); t.set(8,1,2,'minecraft:raw_gold_block');
  t.fill(1,1,10,4,1,10,'minecraft:bone_block[axis=x]'); t.set(1,2,10,'minecraft:skeleton_skull[rotation=4]');
  t.set(6,2,2,chest('hoard','south')); t.set(11,1,6,chest('hoard','west')); t.set(1,1,6,chest('supplies','east')); t.set(3,1,6,spawner('minecraft:skeleton')); t.set(9,1,6,spawner('minecraft:zombie')); t.save('hoard'); }
village({T,wr,D,WG,chest,barrel,AIR});
// ---- Placement: skyreach:sky_structure only accepts spots where the whole footprint sits on an island
const struct=(id,pool,o={})=>wr(WG+`structure/${id}.json`,{type:'skyreach:sky_structure',biomes:'#minecraft:is_overworld',spawn_overrides:{},step:'surface_structures',terrain_adaptation:'beard_thin',start_pool:pool,...o});
const RUINS={watchtower:[3,{max_slope:5}],longship:[3,{max_slope:7}],forge:[3,{max_slope:5}],hoard:[2,{y_offset:-15,min_thickness:15,max_slope:6,terrain_adaptation:'none'}]};
for(const [id,[,o]] of Object.entries(RUINS)){ wr(WG+`template_pool/${id}.json`,{fallback:'minecraft:empty',elements:[{weight:1,element:{element_type:'minecraft:single_pool_element',location:'skyreach:'+id,processors:'minecraft:empty',projection:'rigid'}}]}); struct(id,'skyreach:'+id,o); }
// Book of Dragons' own roosts, same ids, pools, biomes and spacing, but only where an island carries them (its version would also build them in mid-air).
// Same ids, so its roost maps and dragons keep working.
const ROOSTS={cliff:{},cave:{y_offset:-6,terrain_adaptation:'none',min_thickness:9},glade:{terrain_adaptation:'beard_box'},wetland:{},barrens:{}};
for(const [id,o] of Object.entries(ROOSTS)) wr(`data/bookofdragons/worldgen/structure/roost_${id}.json`,{type:'skyreach:sky_structure',biomes:'#bookofdragons:has_roost_'+id,spawn_overrides:{},step:'surface_structures',terrain_adaptation:'beard_thin',start_pool:'bookofdragons:roost_'+id,max_slope:6,...o});
const set=(id,spacing,separation,salt,list,extra={})=>wr(WG+`structure_set/${id}.json`,{structures:list.map(([s,weight])=>({structure:'skyreach:'+s,weight})),placement:{type:'minecraft:random_spread',spacing,separation,salt,...extra}});
const away={exclusion_zone:{other_set:'skyreach:sky_villages',chunk_count:3}}; // no ruin or port in the middle of a village
set('sky_ruins',24,12,734100211,Object.entries(RUINS).map(([k,v])=>[k,v[0]]),away);
set('sky_villages',28,14,734100213,[['viking_village',1]]);
set('sky_ports',26,13,734100214,[['sky_port',1]],away);
// ---- Loot
const it=(name,weight,lo=1,hi=lo,extra=[])=>({type:'minecraft:item',name:name.includes(':')?name:'minecraft:'+name,weight,functions:[...(hi>1?[{function:'minecraft:set_count',count:{type:'minecraft:uniform',min:lo,max:hi}}]:[]),...extra]});
const ench=(lo,hi)=>[{function:'minecraft:enchant_with_levels',levels:{type:'minecraft:uniform',min:lo,max:hi},options:'#minecraft:on_random_loot'}];
const loot=(id,...pools)=>wr(D+`loot_table/chests/${id}.json`,{type:'minecraft:chest',pools:pools.map(([lo,hi,entries])=>({rolls:{type:'minecraft:uniform',min:lo,max:hi},entries}))});
const B='bookofdragons:';
loot('supplies',[3,6,[it('bread',8,2,5),it('cooked_cod',8,2,6),it('cooked_salmon',6,2,5),it('torch',8,4,12),it('arrow',6,4,12),it('coal',8,3,8),it('leather',5,1,4),it('iron_ingot',5,1,4),it('golden_carrot',3,1,3)]]);
loot('watchtower',[3,5,[it('iron_ingot',10,2,6),it('gold_ingot',7,2,5),it('emerald',7,2,5),it('spyglass',4),it('ender_pearl',4,1,3),it('diamond',4,1,3),it('saddle',4)]],[1,1,[it('bow',3,1,1,ench(18,30)),it('crossbow',2,1,1,ench(18,30)),it('book',4,1,1,ench(18,30))]]);
loot('longship',[4,7,[it('iron_ingot',10,3,8),it('gold_ingot',9,3,8),it('emerald',8,2,6),it('diamond',4,1,3),it('lapis_lazuli',6,4,10),it('name_tag',3),it(B+'yaknog',5,1,3),it(B+'eel_cooked',4,1,4)]],[1,1,[it('iron_axe',4,1,1,ench(20,34)),it('diamond_axe',2,1,1,ench(15,30)),it('shield',3),it('golden_apple',3,1,2)]]);
loot('forge',[3,6,[it('iron_ingot',10,4,10),it(B+'gronckle_iron',8,2,5),it('raw_gold',6,3,8),it('diamond',5,1,4),it('coal',6,5,12),it('obsidian',4,2,5)]],[1,2,[it('iron_chestplate',3,1,1,ench(20,34)),it('diamond_pickaxe',2,1,1,ench(18,32)),it('diamond_sword',2,1,1,ench(18,32)),it('netherite_scrap',1)]]);
loot('village',[3,6,[it('bread',8,1,4),it('cooked_cod',8,2,5),it('iron_ingot',7,1,5),it('emerald',6,1,4),it('leather',5,1,4),it('string',4,2,5),it('arrow',5,4,12),it('gold_ingot',3,1,3),it(B+'yaknog',4,1,2)]]);
loot('village_hall',[4,7,[it('gold_ingot',9,3,8),it('emerald',9,3,8),it('iron_ingot',8,4,10),it('diamond',4,1,3),it('experience_bottle',4,2,6),it(B+'yaknog',6,1,3),it('golden_apple',2)]],[1,1,[it('iron_axe',4,1,1,ench(18,30)),it('iron_chestplate',3,1,1,ench(18,30)),it('shield',3),it('goat_horn',1)]]);
loot('landing',[3,5,[it('cooked_cod',6,3,8),it('cod',8,4,10),it('salmon',8,3,8),it('saddle',3),it('lead',4,1,2),it('mutton',6,2,6)]]);
loot('port',[4,7,[it('emerald',9,3,9),it('gold_ingot',7,2,7),it('iron_ingot',8,3,9),it('ender_pearl',6,2,5),it('blaze_powder',5,2,5),it('spyglass',3),it('compass',3),it('lead',4,1,3),it('saddle',4),it('name_tag',3),it(B+'yaknog',5,1,3)]]);
loot('hoard',[4,7,[it('gold_ingot',10,5,14),it('emerald',8,3,9),it('diamond',7,2,5),it('gold_block',3,1,2),it('netherite_scrap',2,1,2),it('experience_bottle',6,4,10)]],[1,2,[it(B+'nightfury_scales',3,1,3),it(B+'skrill_scales',3,1,3),it(B+'lightfury_scales',2,1,2)]],[1,1,[it('diamond_chestplate',3,1,1,ench(28,39)),it('diamond_helmet',3,1,1,ench(28,39)),it('book',4,1,1,ench(30,39)),it('enchanted_golden_apple',1)]]);
}
