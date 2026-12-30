package skyreach.compat;
import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.level.levelgen.Heightmap;
import org.spongepowered.asm.mixin.*;
import org.spongepowered.asm.mixin.injection.*;
import skyreach.light.Band;
@Pseudo @Mixin(targets = "net.magister.bookofdragons.event.DrifterSpawnHandler", remap = false)
public abstract class YakSpawnMixin {
  @Unique private static final ThreadLocal<BlockPos> skyreach$trader = new ThreadLocal<>();
  @ModifyVariable(method = "leadYak", at = @At("STORE"), ordinal = 0)
  private static BlockPos skyreach$remember(BlockPos from) { skyreach$trader.set(from); return from; }
  @Redirect(method = "leadYak", at = @At(value = "INVOKE", target = "Lnet/minecraft/server/level/ServerLevel;getHeight(Lnet/minecraft/world/level/levelgen/Heightmap$Types;II)I"))
  private static int skyreach$yak(ServerLevel l, Heightmap.Types t, int x, int z) {
    BlockPos f = skyreach$trader.get();
    return f == null ? l.getHeight(t, x, z) : Band.heightSeenFrom(l, t, x, z, f.getX(), f.getY(), f.getZ());
  }
}
