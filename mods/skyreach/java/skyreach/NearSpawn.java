package skyreach;
import com.mojang.serialization.Codec;
import com.mojang.serialization.MapCodec;
import com.mojang.serialization.codecs.RecordCodecBuilder;
import net.minecraft.core.BlockPos;
import net.minecraft.util.RandomSource;
import net.minecraft.world.level.levelgen.placement.*;
/** Places a feature always within "full" blocks of the middle of the world, never beyond "none", and less and less in between. */
public final class NearSpawn extends PlacementFilter {
  public static final MapCodec<NearSpawn> CODEC = RecordCodecBuilder.mapCodec(i -> i.group(Codec.INT.fieldOf("full").forGetter(n -> n.full), Codec.INT.fieldOf("none").forGetter(n -> n.none)).apply(i, NearSpawn::new));
  public static final PlacementModifierType<NearSpawn> TYPE = () -> CODEC;
  private final int full, none;
  public NearSpawn(int full, int none) { this.full = full; this.none = none; }
  @Override protected boolean shouldPlace(PlacementContext c, RandomSource r, BlockPos p) {
    double d = Math.sqrt((double) p.getX() * p.getX() + (double) p.getZ() * p.getZ());
    return d <= full || d < none && r.nextDouble() < (none - d) / (none - full);
  }
  @Override public PlacementModifierType<?> type() { return TYPE; }
}
