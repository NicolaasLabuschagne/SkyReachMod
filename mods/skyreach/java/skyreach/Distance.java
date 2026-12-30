package skyreach;
import com.mojang.serialization.Codec;
import com.mojang.serialization.MapCodec;
import com.mojang.serialization.codecs.RecordCodecBuilder;
import java.util.List;
import net.minecraft.util.KeyDispatchDataCodec;
import net.minecraft.world.level.levelgen.DensityFunction;
/** A value that depends on how far a block is from the middle of the world (0, 0): straight lines between the given points. */
public record Distance(List<Point> points) implements DensityFunction.SimpleFunction {
  public record Point(double at, double value) {
    static final Codec<Point> CODEC = RecordCodecBuilder.create(i -> i.group(Codec.DOUBLE.fieldOf("at").forGetter(Point::at), Codec.DOUBLE.fieldOf("value").forGetter(Point::value)).apply(i, Point::new));
  }
  public static final MapCodec<Distance> CODEC = Point.CODEC.listOf(1, 64).fieldOf("points").xmap(Distance::new, Distance::points);
  private static final KeyDispatchDataCodec<Distance> KEY = KeyDispatchDataCodec.of(CODEC);
  public double at(double d) {
    Point a = points.get(0);
    if (d <= a.at) return a.value;
    for (int i = 1; i < points.size(); i++) {
      Point b = points.get(i);
      if (d < b.at) return a.value + (b.value - a.value) * (d - a.at) / (b.at - a.at);
      a = b;
    }
    return a.value;
  }
  @Override public double compute(FunctionContext c) { return at(Math.sqrt((double) c.blockX() * c.blockX() + (double) c.blockZ() * c.blockZ())); }
  @Override public double minValue() { return points.stream().mapToDouble(Point::value).min().getAsDouble(); }
  @Override public double maxValue() { return points.stream().mapToDouble(Point::value).max().getAsDouble(); }
  @Override public KeyDispatchDataCodec<? extends DensityFunction> codec() { return KEY; }
}
