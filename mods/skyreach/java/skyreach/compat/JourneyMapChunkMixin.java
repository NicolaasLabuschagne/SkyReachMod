package skyreach.compat;
import net.minecraft.client.Minecraft;
import net.minecraft.core.BlockPos;
import net.minecraft.world.level.block.state.BlockState;
import org.spongepowered.asm.mixin.*;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
import skyreach.light.*;
/** JourneyMap: while you are outside under an island, map the land around you and don't switch to cave mode. */
@Pseudo @Mixin(targets = "journeymap.client.model.chunk.ChunkMD", remap = false)
public abstract class JourneyMapChunkMixin implements GroundView {
  @Unique private static volatile long skyreach$tick = Long.MIN_VALUE;
  @Unique private static volatile boolean skyreach$below;
  @Unique private static volatile int skyreach$from;
  @Shadow public abstract BlockState getChunkBlockState(BlockPos pos);
  @Shadow public abstract BlockPos getBlockPos(int x, int y, int z);

  @Unique private static boolean skyreach$viewerBelow() {
    var mc = Minecraft.getInstance(); var player = mc.player; var level = mc.level;
    if (player == null || level == null) return false;
    long now = level.getGameTime();
    if (now != skyreach$tick) { skyreach$below = Band.isBelowIslands(level, player.getX(), player.getEyeY(), player.getZ()); skyreach$from = net.minecraft.util.Mth.floor(player.getEyeY()) + Band.CLEAR; skyreach$tick = now; }
    return skyreach$below;
  }
  @Override public int skyreach$seenHeight(int height, int x, int z) {
    if (!skyreach$viewerBelow() || height <= skyreach$from) return height;
    return Math.max(-64, Band.topBelow(height, skyreach$from, -64, y -> getChunkBlockState(getBlockPos(x & 15, y, z & 15)), s -> !s.isAir()));
  }
  @Inject(method = "getPrecipitationHeight(Lnet/minecraft/core/BlockPos;)I", at = @At("RETURN"), cancellable = true)
  private void skyreach$height(BlockPos pos, CallbackInfoReturnable<Integer> cir) {
    int h = cir.getReturnValue(), seen = skyreach$seenHeight(h, pos.getX(), pos.getZ());
    if (seen != h) cir.setReturnValue(seen);
  }
}
