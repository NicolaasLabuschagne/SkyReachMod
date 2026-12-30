package skyreach.compat;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.levelgen.Heightmap;
import net.minecraft.world.phys.Vec3;
import org.spongepowered.asm.mixin.*;
import org.spongepowered.asm.mixin.injection.*;
import skyreach.light.Band;
/** Wind lift over slopes: dragons under an island feel the ground's slopes, not the island's. */
@Pseudo @Mixin(targets = "net.magister.liberanimalium.body.locomotion.FlightEngine", remap = false)
public abstract class FlightHeightMixin {
  @Redirect(method = "ridgeLift", at = @At(value = "INVOKE", target = "Lnet/minecraft/world/level/Level;getHeight(Lnet/minecraft/world/level/levelgen/Heightmap$Types;II)I"))
  private static int skyreach$lift(Level l, Heightmap.Types t, int x, int z, LivingEntity body, Vec3 wind) {
    return Band.heightSeenFrom(l, t, x, z, body.getX(), body.getY(), body.getZ());
  }
}
