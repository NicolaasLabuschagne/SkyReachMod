package skyreach.compat;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.levelgen.Heightmap;
import net.minecraft.world.phys.Vec3;
import org.spongepowered.asm.mixin.*;
import org.spongepowered.asm.mixin.injection.*;
import skyreach.light.Band;
/** Dragons flying under an island look for land below them, not on the island above. */
@Pseudo @Mixin(targets = "net.magister.liberanimalium.body.locomotion.MotorMover", remap = false)
public abstract class LandHeightMixin {
  @Redirect(method = "landHeightUnder", at = @At(value = "INVOKE", target = "Lnet/minecraft/world/level/Level;getHeight(Lnet/minecraft/world/level/levelgen/Heightmap$Types;II)I"))
  private int skyreach$land(Level l, Heightmap.Types t, int x, int z, Vec3 point) {
    return Band.heightSeenFrom(l, t, x, z, point.x, point.y, point.z);
  }
}
