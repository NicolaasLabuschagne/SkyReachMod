package skyreach.light;
import java.util.function.IntFunction;
import java.util.function.Predicate;
import net.minecraft.core.BlockPos;
import net.minecraft.tags.BlockTags;
import net.minecraft.util.Mth;
import net.minecraft.world.level.*;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.levelgen.Heightmap;
/** Islands lie above each other. Someone in the open air under one should not count as underground, nor see its top as "the surface". */
public final class Band {
  /** This much free space overhead means "outside under an island", less means a cave or a house. */
  public static final int CLEAR = 10;
  /** Only the overworld (Skyreach makes it -64..511). */
  public static boolean applies(LevelHeightAccessor h) { return h.getMinBuildHeight() == -64 && h.getMaxBuildHeight() == 512; }

  public static boolean isBelowIslands(LevelReader level, double vx, double vy, double vz) {
    if (!applies(level)) return false;
    int x = Mth.floor(vx), y = Mth.floor(vy), z = Mth.floor(vz);
    if (level.getHeight(Heightmap.Types.MOTION_BLOCKING, x, z) <= y) return false; // open sky overhead
    var p = new BlockPos.MutableBlockPos();
    for (int by = y; by <= y + CLEAR; by++) {
      BlockState s = level.getBlockState(p.set(x, by, z));
      if (s.blocksMotion() && !s.is(BlockTags.LEAVES) && !s.is(BlockTags.LOGS)) return false;
    }
    return true;
  }
  /** Highest matching Y seen looking down from "from", minY - 1 if there is none, or "real" if that spot is inside a hillside. */
  public static int topBelow(int real, int from, int minY, IntFunction<BlockState> column, Predicate<BlockState> solid) {
    for (int y = from; y >= minY; y--) { BlockState s = column.apply(y); if (s != null && solid.test(s)) return y == from ? real : y; }
    return minY - 1;
  }
  /** Level.getHeight as seen by someone at (vx, vy, vz): from below an island, that island doesn't count. */
  public static int heightSeenFrom(LevelReader level, Heightmap.Types type, int x, int z, double vx, double vy, double vz) {
    int h = level.getHeight(type, x, z), from = Mth.floor(vy) + CLEAR;
    if (h <= from || !isBelowIslands(level, vx, vy, vz)) return h;
    var p = new BlockPos.MutableBlockPos();
    return topBelow(h - 1, from, level.getMinBuildHeight(), y -> level.getBlockState(p.set(x, y, z)), type.isOpaque()) + 1;
  }
  private Band() {}
}
