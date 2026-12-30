import java.nio.file.*; import java.util.*; import java.util.stream.*;
import net.minecraft.SharedConstants; import net.minecraft.server.Bootstrap; import net.minecraft.core.*; import net.minecraft.core.registries.*;
import net.minecraft.resources.*; import net.minecraft.server.packs.*; import net.minecraft.server.packs.repository.*; import net.minecraft.server.packs.resources.*;
import net.minecraft.world.level.*; import net.minecraft.world.level.levelgen.*; import net.minecraft.world.level.block.state.BlockState; import net.minecraft.world.level.biome.*;
/** Generates terrain columns with Minecraft's own generator, with and without the mod, and compares them. */
public class Probe {
  /** Registers our structure type and stands in for Book of Dragons' roost pools, which need its mod code to load. */
  static void setup() throws Exception { SharedConstants.tryDetectVersion(); Bootstrap.bootStrap();
    var fz=MappedRegistry.class.getDeclaredField("frozen"); fz.setAccessible(true); fz.set(BuiltInRegistries.STRUCTURE_TYPE,false);
    Registry.register(BuiltInRegistries.STRUCTURE_TYPE,ResourceLocation.parse("skyreach:sky_structure"),skyreach.SkyStructure.TYPE); BuiltInRegistries.STRUCTURE_TYPE.freeze();
    for(var r:List.of(BuiltInRegistries.DENSITY_FUNCTION_TYPE,BuiltInRegistries.PLACEMENT_MODIFIER_TYPE)) fz.set(r,false);
    Registry.register(BuiltInRegistries.DENSITY_FUNCTION_TYPE,ResourceLocation.parse("skyreach:distance"),skyreach.Distance.CODEC); Registry.register(BuiltInRegistries.PLACEMENT_MODIFIER_TYPE,ResourceLocation.parse("skyreach:near_spawn"),skyreach.NearSpawn.TYPE); BuiltInRegistries.DENSITY_FUNCTION_TYPE.freeze(); BuiltInRegistries.PLACEMENT_MODIFIER_TYPE.freeze(); }
  static Path stubs() { try { Path d=Files.createTempDirectory("stub"); for(String n:List.of("cliff","cave","glade","wetland","barrens")){ Path p=d.resolve("data/bookofdragons/worldgen/template_pool/roost_"+n+".json"); Files.createDirectories(p.getParent()); Files.writeString(p,"{\"fallback\":\"minecraft:empty\",\"elements\":[{\"weight\":1,\"element\":{\"element_type\":\"minecraft:single_pool_element\",\"location\":\"skyreach:watchtower\",\"processors\":\"minecraft:empty\",\"projection\":\"rigid\"}}]}"); } return d; } catch(java.io.IOException e){ throw new RuntimeException(e); } }
  static PathPackResources pack(String id,Path p){ return new PathPackResources(new PackLocationInfo(id,net.minecraft.network.chat.Component.literal(id),PackSource.BUILT_IN,Optional.empty()),p); }
  static MultiPackResourceManager resources(Path mod){ List<PackResources> packs=new ArrayList<>(); packs.add(ServerPacksSource.createVanillaPackSource()); if(mod!=null){ packs.add(pack("stub",stubs())); packs.add(pack("skyreach",mod)); } return new MultiPackResourceManager(PackType.SERVER_DATA,packs); }
  static RegistryAccess.Frozen load(Path mod){
    var rm=resources(mod);
    var base=RegistryAccess.fromRegistryOfRegistries(BuiltInRegistries.REGISTRY);
    return RegistryDataLoader.load(rm,base,RegistryDataLoader.WORLDGEN_REGISTRIES);
  }
  record G(NoiseBasedChunkGenerator g,RandomState r,LevelHeightAccessor h){}
  static G gen(RegistryAccess.Frozen ra,long seed){
    var s=ra.registryOrThrow(Registries.NOISE_SETTINGS).getHolderOrThrow(NoiseGeneratorSettings.OVERWORLD);
    var p=ra.registryOrThrow(Registries.MULTI_NOISE_BIOME_SOURCE_PARAMETER_LIST).getHolderOrThrow(MultiNoiseBiomeSourceParameterLists.OVERWORLD);
    var n=s.value().noiseSettings();
    return new G(new NoiseBasedChunkGenerator(MultiNoiseBiomeSource.createFromPreset(p),s),RandomState.create(s.value(),ra.lookupOrThrow(Registries.NOISE),seed),LevelHeightAccessor.create(n.minY(),n.height()));
  }
  public static void main(String[] a) throws Exception{
    setup();
    var van=load(null); var mod=load(Path.of(a[0])); System.out.println("registries loaded OK");
    var disp=new net.minecraft.commands.Commands(net.minecraft.commands.Commands.CommandSelection.DEDICATED,net.minecraft.commands.CommandBuildContext.simple(HolderLookup.Provider.create(Stream.concat(BuiltInRegistries.REGISTRY.stream().map(q->q.asLookup()),mod.registries().map(q->q.value().asLookup()))),net.minecraft.world.flag.FeatureFlags.DEFAULT_FLAGS)).getDispatcher();
    var src=new net.minecraft.commands.CommandSourceStack(net.minecraft.commands.CommandSource.NULL,net.minecraft.world.phys.Vec3.ZERO,net.minecraft.world.phys.Vec2.ZERO,null,2,"",net.minecraft.network.chat.CommonComponents.EMPTY,null,null);
    try(var fs=Files.list(Path.of(a[0],"data/skyreach/function"))){ for(Path f:fs.toList()){ net.minecraft.commands.functions.CommandFunction.fromLines(ResourceLocation.parse("skyreach:t"),disp,src,Files.readAllLines(f)); System.out.println("function parses: "+f.getFileName()); } }
    int N=64, STEP=24;
    for(long seed:new long[]{Long.parseLong(a[1])}){
      G v=gen(van,seed), m=gen(mod,seed);
      int[] top=new int[N*N], bot=new int[N*N], th=new int[N*N], diff=new int[N*N], nearGap=new int[N*N];
      long t0=System.nanoTime();
      IntStream.range(0,N*N).parallel().forEach(i->{
        int x=(i%N-N/2)*STEP,z=(i/N-N/2)*STEP; NoiseColumn cv=v.g.getBaseColumn(x,z,v.h,v.r), cm=m.g.getBaseColumn(x,z,m.h,m.r);
        int g=-64; for(int y=-64;y<256;y++){ BlockState b=cv.getBlock(y); if(b!=cm.getBlock(y)) diff[i]++; if(!b.isAir()) g=y; }
        top[i]=-999;bot[i]=999; for(int y=256;y<512;y++) if(!cm.getBlock(y).isAir()){top[i]=y;bot[i]=Math.min(bot[i],y);th[i]++;}
        nearGap[i]=th[i]>0?bot[i]-g:9999;
      });
      int cov=0,mx=-999,mn=999,tt=0,d=0,gap=9999; for(int i=0;i<N*N;i++){d+=diff[i]; if(th[i]>0){cov++;mx=Math.max(mx,top[i]);mn=Math.min(mn,bot[i]);tt+=th[i];gap=Math.min(gap,nearGap[i]);}}
      var bv=v.g.getBiomeSource(); var bm=m.g.getBiomeSource(); int gd=0,same=0; Map<String,Integer> names=new TreeMap<>();
      for(int i=0;i<N*N;i++){int x=(i%N-N/2)*STEP>>2,z=(i/N-N/2)*STEP>>2; for(int y=-60;y<256;y+=36) if(!bv.getNoiseBiome(x,y>>2,z,v.r.sampler()).unwrapKey().equals(bm.getNoiseBiome(x,y>>2,z,m.r.sampler()).unwrapKey())) gd++;
        if(th[i]>0){var up=bm.getNoiseBiome(x,top[i]>>2,z,m.r.sampler()).unwrapKey().get(); if(up.equals(bv.getNoiseBiome(x,20,z,v.r.sampler()).unwrapKey().get()))same++; names.merge(up.location().getPath(),1,Integer::sum);}}
      System.out.println("ground biomes changed="+gd+" | islands sharing the ground's biome="+(cov==0?0:100*same/cov)+"% | island biomes: "+names);
      // connected islands
      boolean[] seen=new boolean[N*N]; List<Integer> sizes=new ArrayList<>();
      for(int i=0;i<N*N;i++) if(th[i]>0&&!seen[i]){int c=0;var q=new ArrayDeque<Integer>();q.add(i);seen[i]=true;while(!q.isEmpty()){int k=q.poll();c++;int X=k%N,Z=k/N;int[][] o={{1,0},{-1,0},{0,1},{0,-1}};for(int[] e:o){int p=X+e[0],r=Z+e[1];if(p>=0&&r>=0&&p<N&&r<N&&th[r*N+p]>0&&!seen[r*N+p]){seen[r*N+p]=true;q.add(r*N+p);}}}sizes.add(c);}
      int[] lab=new int[N*N]; int L=0; for(int i=0;i<N*N;i++) if(th[i]>0&&lab[i]==0){L++;var q=new ArrayDeque<Integer>();q.add(i);lab[i]=L;while(!q.isEmpty()){int k=q.poll(),X=k%N,Z=k/N;for(int[] e:new int[][]{{1,0},{-1,0},{0,1},{0,-1}}){int p=X+e[0],s=Z+e[1];if(p>=0&&s>=0&&p<N&&s<N&&th[s*N+p]>0&&lab[s*N+p]==0){lab[s*N+p]=L;q.add(s*N+p);}}}}
      double[] near=new double[L+1]; Arrays.fill(near,1e9); for(int i=0;i<N*N;i++) if(lab[i]>0) for(int k=0;k<N*N;k++) if(lab[k]>0&&lab[k]!=lab[i]) near[lab[i]]=Math.min(near[lab[i]],Math.hypot(i%N-k%N,i/N-k/N)*STEP); double sum=0; for(int k=1;k<=L;k++) sum+=near[k]; double walk=0; int emp=0; for(int i=0;i<N*N;i+=7) if(lab[i]==0){double m2=1e9;for(int k=0;k<N*N;k++)if(lab[k]>0)m2=Math.min(m2,Math.hypot(i%N-k%N,i/N-k/N)*STEP);walk+=m2;emp++;}
      System.out.printf("spacing: average gap to next island %.0f blocks | open sky is on average %.0f blocks from an island%n",sum/L,walk/emp);
      sizes.sort(Comparator.reverseOrder());
      System.out.printf("seed %d: ground blocks changed=%d | coverage=%.1f%% | island Y %d..%d | mean thickness %d | min gap to ground %d | islands=%d, largest widths≈%s blocks | %.1fs%n",seed,d,100.0*cov/(N*N),mn,mx,cov==0?0:tt/cov,gap,sizes.size(),sizes.stream().limit(6).map(c->(int)(Math.sqrt(c)*STEP)).toList(),(System.nanoTime()-t0)/1e9);
      if(seed==1L) for(int z=0;z<N;z+=2){var sb=new StringBuilder();for(int x=0;x<N;x++){int i=z*N+x;sb.append(th[i]==0?'.':top[i]>=395?'#':'o');}System.out.println(sb);}
    }
    System.exit(0);
  }
}
