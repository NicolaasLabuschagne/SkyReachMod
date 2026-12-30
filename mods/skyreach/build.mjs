// Builds the Skyreach data mod. Usage: node build.mjs <extracted 1.21.1 client jar dir>
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)), van=process.argv[2], out=process.env.OUT||path.join(here,'src');
if(!van) throw new Error('pass the extracted vanilla 1.21.1 jar directory');
const rd=p=>JSON.parse(fs.readFileSync(path.join(van,'data/minecraft',p),'utf8'));
const wr=(p,o)=>{const f=path.join(out,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,typeof o==='string'?o:JSON.stringify(o,null,2)+'\n');};
// The islands, biomes, caves and ores come from the mod BM: Exosphere. Skyreach adds places to them.
export const HEIGHT=576;   // -64..511: room to fly, and worlds from Skyreach 0.5 and older keep what they have above Y 320
const dt=rd('dimension_type/overworld.json'); dt.height=HEIGHT; dt.logical_height=HEIGHT;
wr('data/minecraft/dimension_type/overworld.json',dt);

// Ice spikes grow a root down to about Y 50, which on islands becomes a pillar through the open air: leave them out.
wr('data/minecraft/worldgen/configured_feature/ice_spike.json',{type:'minecraft:no_op',config:{}});
wr('pack.mcmeta',{pack:{pack_format:48,description:'Skyreach: places to find on floating islands'}});
wr('META-INF/neoforge.mods.toml',`modLoader="javafml"
loaderVersion="[4,)"
license="All Rights Reserved"

[[mods]]
modId="skyreach"
version="0.7.0"
displayName="Skyreach"
description='''Viking villages, sky ports, ruins and dragon roosts for a world of floating islands. Needs BM: Exosphere for the islands.'''

[[mixins]]
config="skyreach.compat.mixins.json"

[[dependencies.skyreach]]
modId="minecraft"
type="required"
versionRange="[1.21.1]"
ordering="NONE"
side="BOTH"

[[dependencies.skyreach]]
modId="exosphere"
type="required"
versionRange="[1.2.4,)"
ordering="AFTER"
side="BOTH"

[[dependencies.skyreach]]
modId="lithostitched"
type="required"
versionRange="[1.8,)"
ordering="AFTER"
side="BOTH"

[[dependencies.skyreach]]
modId="bookofdragons"
type="required"
versionRange="[1.4,)"
ordering="AFTER"
side="BOTH"
`);
const {world}=await import('./world.mjs'); world(wr);
const {content}=await import('./content.mjs'); content(wr,out,rd);
console.log('built',out);
