package skyreach;
/** Lets the tests reach the start point search. */
public class SpawnProbe { public interface H { int at(int x,int z); } public static net.minecraft.core.BlockPos find(H h){ return SpawnIsland.find(h::at); } }
