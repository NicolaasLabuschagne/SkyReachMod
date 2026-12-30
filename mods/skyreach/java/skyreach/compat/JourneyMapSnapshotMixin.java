package skyreach.compat;
import org.spongepowered.asm.mixin.*;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
import skyreach.light.GroundView;
@Pseudo @Mixin(targets = "journeymap.client.model.chunk.SnapshotChunkMD", remap = false)
public abstract class JourneyMapSnapshotMixin {
  @Inject(method = "getSnapshotHeight(II)I", at = @At("RETURN"), cancellable = true)
  private void skyreach$height(int x, int z, CallbackInfoReturnable<Integer> cir) {
    int h = cir.getReturnValue(), seen = ((GroundView) (Object) this).skyreach$seenHeight(h, x, z);
    if (seen != h) cir.setReturnValue(seen);
  }
}
