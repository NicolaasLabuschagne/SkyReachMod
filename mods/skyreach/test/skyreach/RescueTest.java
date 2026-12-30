package skyreach;
import java.lang.reflect.*; import java.util.*;
import net.minecraft.SharedConstants; import net.minecraft.core.*; import net.minecraft.server.Bootstrap; import net.minecraft.world.level.*; import net.minecraft.world.level.block.*; import net.minecraft.world.level.block.state.BlockState; import net.minecraft.world.level.levelgen.Heightmap;
/** Checks where a fallen player is put back. */
public class RescueTest { static int bad=0; static void eq(String n,Object got,Object want){ boolean ok=Objects.equals(got,want); if(!ok)bad++; System.out.println((ok?"PASS ":"FAIL ")+n+(ok?"":" got "+got+" want "+want)); }
  public static void main(String[] a) throws Exception { SharedConstants.tryDetectVersion(); Bootstrap.bootStrap(); Map<BlockPos,BlockState> w=new HashMap<>(); BlockState AIR=Blocks.AIR.defaultBlockState(); int[] looked={0};
    for(int x=0;x<20;x++)for(int z=0;z<20;z++)for(int y=90;y<=100;y++) w.put(new BlockPos(x,y,z),Blocks.STONE.defaultBlockState());
    LevelReader l=(LevelReader)Proxy.newProxyInstance(RescueTest.class.getClassLoader(),new Class[]{LevelReader.class},(p,m,x)->{ switch(m.getName()){ case "getBlockState": return w.getOrDefault(x[0],AIR); case "getFluidState": return w.getOrDefault(x[0],AIR).getFluidState(); case "getChunk": looked[0]++; return null; case "getMinBuildHeight": return -64; case "getHeight": if(x==null)return 576; for(int y=511;y>=-64;y--) if(((Heightmap.Types)x[0]).isOpaque().test(w.getOrDefault(new BlockPos((Integer)x[1],y,(Integer)x[2]),AIR))) return y+1; return -64; } if(m.isDefault())return InvocationHandler.invokeDefault(p,m,x); throw new UnsupportedOperationException(m.toString()); });
    var edge=new BlockPos(0,101,5); eq("back to the exact spot, even at the edge",VoidRescue.near(l,edge),edge);
    w.remove(new BlockPos(0,100,5)); eq("mined-out edge: the block below is still land",VoidRescue.near(l,edge),new BlockPos(0,100,5));
    for(int y=90;y<=100;y++)w.remove(new BlockPos(0,y,5)); var q=VoidRescue.near(l,edge); eq("edge column gone: next to it, on top",q!=null&&q.getY()==101&&q.distManhattan(edge)==1,true);
    w.put(new BlockPos(5,101,5),Blocks.LAVA.defaultBlockState()); eq("not into lava",VoidRescue.isSafe(l,new BlockPos(5,101,5)),false); w.put(new BlockPos(7,101,7),Blocks.STONE.defaultBlockState()); eq("not inside a block",VoidRescue.near(l,new BlockPos(7,101,7)),new BlockPos(7,102,7));
    w.put(new BlockPos(9,101,9),Blocks.SHORT_GRASS.defaultBlockState()); eq("standing in grass counts",VoidRescue.isSafe(l,new BlockPos(9,101,9)),true);
    looked[0]=0; eq("no land anywhere near",VoidRescue.near(l,new BlockPos(500,100,500)),null); eq("each column looked at once",looked[0],49*49);
    eq("caught before the void hurts",VoidRescue.FALLEN>-128&&VoidRescue.FALLEN<-64,true);
    eq("dragons are left alone",VoidRescue.isDragon(net.minecraft.resources.ResourceLocation.parse("bookofdragons:nightfury")),true); eq("on foot you are rescued",VoidRescue.isDragon(net.minecraft.world.entity.EntityType.PLAYER),false); eq("in a boat too",VoidRescue.isDragon(net.minecraft.world.entity.EntityType.BOAT),false);
    System.out.println("RESCUE PROBLEMS "+bad); System.exit(0); } }
