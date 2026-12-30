// One big, rich island in the middle of the world, then islands that get scarcer the further out you go.
// Works on top of BM: Exosphere's terrain through Lithostitched's wrap_noise_router; none of its files are copied.
const env=(k,d)=>process.env[k]?JSON.parse(process.env[k]):d;   // tuning runs can override a value without editing this file
// How likely land is, [blocks from the middle, value]: around 0 about half the places have land, 1 = everywhere, -1 = nowhere.
// The big island's coast is where it first crosses 0; then open sky; then islands that get scarcer and scarcer.
export const LAND=env('LAND',[[0,1.3],[200,0.75],[340,0],[440,-1],[520,-1],[650,0.2],[1500,-0.12],[3000,-0.35],[6000,-0.55]]);
const RAGGED=env('RAGGED',1);        // how much coasts wander and land clumps together
const FILL=env('FILL',0.08);         // solidness of the big island: higher = fewer natural caverns
const NEAR=[[0,1],[440,1],[500,0]];  // what counts as the big island
const RICH={full:330,none:450};                                                                    // where the extra ores are
// Extra ores on the big island, on top of the normal ones: [block, vein size, veins per chunk]
const ORES=[['coal',14,14],['iron',9,18],['copper',12,10],['gold',8,7],['redstone',7,7],['lapis',7,5],['diamond',6,5],['emerald',4,4]];
export function world(wr){
  const add=(a,b)=>({type:'minecraft:add',argument1:a,argument2:b}),mul=(a,b)=>({type:'minecraft:mul',argument1:a,argument2:b}),min=(a,b)=>({type:'minecraft:min',argument1:a,argument2:b});
  const ramp=(y0,y1,v0,v1)=>({type:'minecraft:y_clamped_gradient',from_y:y0,to_y:y1,from_value:v0,to_value:v1});
  const dist=points=>({type:'skyreach:distance',points:points.map(([at,value])=>({at,value}))});
  const original={type:'lithostitched:original_marker'};
  const wrap=(target,f)=>wr(`data/skyreach/lithostitched/worldgen_modifier/${target}.json`,{type:'lithostitched:wrap_noise_router',dimension:'minecraft:overworld',target,wrapper_function:f});
  const clamp=(x,lo,hi)=>({type:'minecraft:clamp',input:x,min:lo,max:hi});
  wr('data/skyreach/worldgen/noise/land.json',{firstOctave:-8,amplitudes:[1,0.8,0.5]});
  const land={type:'minecraft:flat_cache',argument:add(dist(LAND),mul(RAGGED,{type:'minecraft:noise',noise:'skyreach:land',xz_scale:1,y_scale:0}))};
  // Whole chunks of Exosphere's land stay as they are; the rest is taken away
  const scarce=clamp(mul(0.5,land),-0.25,0);
  // The big island: filled up in the middle heights, with an underside that rises towards the coast
  const body=mul(clamp(mul(0.3,land),0,FILL),min(ramp(-20,40,0,1),ramp(85,125,1,0)));
  const keel=clamp(add(mul(0.3,land),ramp(-45,55,-0.28,0)),-0.25,0);
  wrap('final_density',add(original,{type:'minecraft:interpolated',argument:add(scarce,mul(dist(NEAR),add(body,keel)))}));
  // Mild climate in the middle, so there are always trees, grass and animals at the start
  const mild=(target,to)=>wrap(target,add(mul(original,dist([[0,0.35],[350,0.45],[800,1]])),dist([[0,to],[350,to],[800,0]])));
  mild('temperature',0.05); mild('vegetation',0.12);
  for(const [n,size,count] of ORES){
    wr(`data/skyreach/worldgen/configured_feature/rich_${n}.json`,{type:'minecraft:ore',config:{discard_chance_on_air_exposure:0,size,targets:[{state:{Name:`minecraft:${n}_ore`},target:{predicate_type:'minecraft:tag_match',tag:'minecraft:stone_ore_replaceables'}},{state:{Name:`minecraft:deepslate_${n}_ore`},target:{predicate_type:'minecraft:tag_match',tag:'minecraft:deepslate_ore_replaceables'}}]}});
    wr(`data/skyreach/worldgen/placed_feature/rich_${n}.json`,{feature:'skyreach:rich_'+n,placement:[{type:'minecraft:count',count},{type:'minecraft:in_square'},{type:'skyreach:near_spawn',...RICH},{type:'minecraft:height_range',height:{type:'minecraft:uniform',min_inclusive:{absolute:-20},max_inclusive:{absolute:120}}}]});
  }
  wr('data/skyreach/neoforge/biome_modifier/rich_ores.json',{type:'neoforge:add_features',biomes:'#minecraft:is_overworld',features:ORES.map(o=>'skyreach:rich_'+o[0]),step:'underground_ores'});
}
