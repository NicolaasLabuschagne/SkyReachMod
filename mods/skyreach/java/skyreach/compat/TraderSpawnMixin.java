package skyreach.compat;
import net.minecraft.server.level.*;
import net.minecraft.world.level.levelgen.Heightmap;
import org.spongepowered.asm.mixin.*;
import org.spongepowered.asm.mixin.injection.*;
import skyreach.light.Band;
/** Book of Dragons: the Hooligan trader and their yak arrive on your level, not on the island above you. */
@Pseudo @Mixin(targets = "net.magister.bookofdragons.event.DrifterSpawnHandler", remap = false)
public abstract class TraderSpawnMixin {
  @Unique private static final String HEIGHT = "Lnet/minecraft/server/level/ServerLevel;getHeight(Lnet/minecraft/world/level/levelgen/Heightmap$Types;II)I";
  @Redirect(method = "spawnDrifterNearPlayer", at = @At(value = "INVOKE", target = HEIGHT))
  private static int skyreach$trader(ServerLevel l, Heightmap.Types t, int x, int z, ServerLevel level, ServerPlayer player) {
    return Band.heightSeenFrom(l, t, x, z, player.getX(), player.getEyeY(), player.getZ());
  }
}
