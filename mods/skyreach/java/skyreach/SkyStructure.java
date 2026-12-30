package skyreach;
import com.mojang.datafixers.util.Either;
import com.mojang.serialization.Codec;
import com.mojang.serialization.MapCodec;
import com.mojang.serialization.codecs.RecordCodecBuilder;
import java.util.*;
import net.minecraft.core.*;
import net.minecraft.util.Mth;
import net.minecraft.world.level.block.Rotation;
import net.minecraft.world.level.levelgen.Heightmap;
import net.minecraft.world.level.levelgen.structure.*;
import net.minecraft.world.level.levelgen.structure.pieces.StructurePiecesBuilder;
import net.minecraft.world.level.levelgen.structure.pools.*;
import net.minecraft.world.level.levelgen.structure.pools.alias.PoolAliasLookup;
import net.minecraft.world.level.levelgen.structure.templatesystem.LiquidSettings;
/**
 * A template structure that only generates where its whole footprint rests on a floating island.
 * With "surround" it becomes a village: start_pool is the middle, and each listed building finds its own spot around it.
 */
public final class SkyStructure extends Structure {
  public static final MapCodec<SkyStructure> CODEC = RecordCodecBuilder.mapCodec(i -> i.group(settingsCodec(i),
      StructureTemplatePool.CODEC.fieldOf("start_pool").forGetter(s -> s.pool),
      Codec.INT.optionalFieldOf("y_offset", 0).forGetter(s -> s.yOffset),
      Codec.INT.optionalFieldOf("max_slope", 6).forGetter(s -> s.maxSlope),
      Codec.INT.optionalFieldOf("min_thickness", 5).forGetter(s -> s.minThickness),
      Codec.INT.optionalFieldOf("foundation", 0).forGetter(s -> s.foundation),
      StructureTemplatePool.CODEC.listOf().optionalFieldOf("surround", List.of()).forGetter(s -> s.surround),
      Codec.INT.optionalFieldOf("min_surround", 0).forGetter(s -> s.minSurround),
      StructureTemplatePool.CODEC.optionalFieldOf("path").forGetter(s -> s.path),
      Codec.INT.optionalFieldOf("shore", 0).forGetter(s -> s.shore)).apply(i, SkyStructure::new));
  public static final StructureType<SkyStructure> TYPE = () -> CODEC;
  private static final int TRIES = 14, REACH = 36, MIN_Y = -16; // open sky reads as -64; land lower than this is too close to the void
  private static final int DROP = 24; // how far the land must fall away for a port
  private final Holder<StructureTemplatePool> pool; private final int yOffset, maxSlope, minThickness, foundation, minSurround, shore;
  private final List<Holder<StructureTemplatePool>> surround; private final Optional<Holder<StructureTemplatePool>> path;
  public SkyStructure(StructureSettings s, Holder<StructureTemplatePool> pool, int yOffset, int maxSlope, int minThickness,
      int foundation, List<Holder<StructureTemplatePool>> surround, int minSurround, Optional<Holder<StructureTemplatePool>> path, int shore) {
    super(s); this.pool = pool; this.yOffset = yOffset; this.maxSlope = maxSlope; this.minThickness = minThickness;
    this.foundation = foundation; this.surround = surround; this.minSurround = minSurround; this.path = path; this.shore = shore;
  }
  private static int surface(GenerationContext c, int x, int z) {
    return c.chunkGenerator().getBaseHeight(x, z, Heightmap.Types.WORLD_SURFACE_WG, c.heightAccessor(), c.randomState());
  }
  @Override public Optional<GenerationStub> findGenerationPoint(GenerationContext c) {
    if (!surround.isEmpty()) return village(c);
    if (shore > 0) return port(c);
    for (int t = 0; t < TRIES; t++) {
      int x = c.chunkPos().getMiddleBlockX() + c.random().nextInt(REACH * 2 + 1) - REACH, z = c.chunkPos().getMiddleBlockZ() + c.random().nextInt(REACH * 2 + 1) - REACH;
      if (surface(c, x, z) < MIN_Y) continue;
      var stub = JigsawPlacement.addPieces(c, pool, Optional.empty(), 1, new BlockPos(x, yOffset, z), false, Optional.of(Heightmap.Types.WORLD_SURFACE_WG), 80,
          PoolAliasLookup.EMPTY, DimensionPadding.ZERO, LiquidSettings.APPLY_WATERLOGGING);
      if (stub.isEmpty()) continue;
      var pieces = stub.get().getPiecesBuilder();
      if (!pieces.isEmpty() && fits(c, pieces.getBoundingBox())) return Optional.of(new GenerationStub(stub.get().position(), Either.right(pieces)));
    }
    return Optional.empty();
  }

  private static final int MAX_REACH = 46, STEP_UP = 9; // how far buildings may stand from the middle, and how much higher or lower
  /** Ground heights on a 4-block grid, each worked out once: asking the generator is slow. */
  private record Heights(GenerationContext c, Map<Long, Integer> seen) {
    int at(int x, int z) { return seen.computeIfAbsent(((long) (x >> 2) << 32) ^ ((z >> 2) & 0xffffffffL), k -> surface(c, (x & ~3) + 2, (z & ~3) + 2)); }
    boolean level(BoundingBox b, int slope) {
      int lo = Integer.MAX_VALUE, hi = Integer.MIN_VALUE, cx = b.getCenter().getX(), cz = b.getCenter().getZ();
      for (int x : new int[] {cx, b.minX() - 1, b.maxX() + 1}) for (int z : new int[] {cz, b.minZ() - 1, b.maxZ() + 1}) {
        int h = at(x, z); lo = Math.min(lo, h); hi = Math.max(hi, h); if (lo < MIN_Y || hi - lo > slope) return false; }
      return true;
    }
  }
  private Optional<GenerationStub> village(GenerationContext c) {
    var hs = new Heights(c, new HashMap<>()); int full = 0;
    for (int t = 0; t < TRIES && full < 3; t++) {
      int x = c.chunkPos().getMiddleBlockX() + c.random().nextInt(REACH * 2 + 1) - REACH, z = c.chunkPos().getMiddleBlockZ() + c.random().nextInt(REACH * 2 + 1) - REACH;
      if (hs.at(x, z) < MIN_Y) continue;
      var square = building(c, hs.at(x, z), pool, x, z, Rotation.getRandom(c.random()));
      if (!hs.level(square.getBoundingBox(), maxSlope) || !thick(c, x, z)) continue;
      full++;
      int ground = hs.at(x, z), missed = 0; List<PoolElementStructurePiece> placed = new ArrayList<>(List.of(square));
      for (var kind : surround) {
        var b = around(c, hs, kind, x, z, ground, placed);
        if (b != null) placed.add(b); else if (surround.size() - ++missed < minSurround) break;
      }
      if (placed.size() - 1 < minSurround) continue;
      var out = new StructurePiecesBuilder();
      path.ifPresent(p -> { for (int i = 1; i < placed.size(); i++) pave(c, hs, p, placed.get(i), x, z, placed, out); });
      placed.forEach(out::addPiece);
      return Optional.of(new GenerationStub(new BlockPos(x, ground, z), Either.right(out)));
    }
    return Optional.empty();
  }
  /** A port: walks from a spot on an island to its edge (open sky or a deep drop), then lays the template out over the drop with its last "shore" rows on land. */
  private Optional<GenerationStub> port(GenerationContext c) {
    var hs = new Heights(c, new HashMap<>());
    for (int t = 0; t < TRIES && hs.seen.size() < 220; t++) { // about 220 columns is as long as this may take
      int x = c.chunkPos().getMiddleBlockX() + c.random().nextInt(REACH * 2 + 1) - REACH, z = c.chunkPos().getMiddleBlockZ() + c.random().nextInt(REACH * 2 + 1) - REACH;
      if (hs.at(x, z) < MIN_Y) continue;
      for (var out : Direction.Plane.HORIZONTAL.shuffledCopy(c.random())) {
        int ox = out.getStepX(), oz = out.getStepZ(), n = 0;
        while (n < 48 && hs.at(x + ox * (n + 4), z + oz * (n + 4)) > hs.at(x + ox * n, z + oz * n) - DROP) n += 4;
        if (n >= 48 || n < shore) continue;
        var tm = c.structureTemplateManager(); var e = pool.value().getRandomTemplate(c.random());
        var turn = switch (out) { case EAST -> Rotation.CLOCKWISE_90; case SOUTH -> Rotation.CLOCKWISE_180; case WEST -> Rotation.COUNTERCLOCKWISE_90; default -> Rotation.NONE; };
        for (int back = 0; back <= 8 && hs.seen.size() < 220; back += 4) { // the rim is ragged: step inland until the quay fits
          int ex = x + ox * (n - back), ez = z + oz * (n - back), mx = ex - ox * (shore / 2), mz = ez - oz * (shore / 2), ground = hs.at(mx, mz);
          var b = e.getBoundingBox(tm, BlockPos.ZERO, turn); int len = ox != 0 ? b.getXSpan() : b.getZSpan(), wide = (ox != 0 ? b.getZSpan() : b.getXSpan()) / 2, over = len - shore;
          boolean ok = ground >= MIN_Y;
          for (int s : new int[] {0, wide - 2, 2 - wide, wide / 2, -wide / 2}) { // s: sideways, d: outwards from the edge
            for (int d = 0; ok && d < shore; d += 6) { int h = hs.at(ex - ox * d + oz * s, ez - oz * d + ox * s); ok = h >= MIN_Y && Math.abs(h - ground) <= maxSlope; }
            for (int d = back + 6; ok && d <= over + 6; d += 9) ok = hs.at(ex + ox * d + oz * s, ez + oz * d + ox * s) < ground - DROP;
          }
          if (!ok || !thick(c, mx, mz)) continue;
          int cx = ex + ox * (over - shore + 1) / 2, cz = ez + oz * (over - shore + 1) / 2;
          var at = new BlockPos(cx - b.getCenter().getX(), ground - 1 - foundation - b.minY(), cz - b.getCenter().getZ());
          var pieces = new StructurePiecesBuilder(); pieces.addPiece(new PoolElementStructurePiece(tm, e, at, foundation + 1, turn, e.getBoundingBox(tm, at, turn), LiquidSettings.APPLY_WATERLOGGING));
          return Optional.of(new GenerationStub(new BlockPos(mx, ground, mz), Either.right(pieces)));
        }
      }
    }
    return Optional.empty();
  }
  /** One building centred on (x, z), its floor replacing the top block of ground there. */
  private PoolElementStructurePiece building(GenerationContext c, int ground, Holder<StructureTemplatePool> from, int x, int z, Rotation turn) {
    var tm = c.structureTemplateManager(); var e = from.value().getRandomTemplate(c.random());
    var b = e.getBoundingBox(tm, BlockPos.ZERO, turn); var at = new BlockPos(x - b.getCenter().getX(), ground - 1 - foundation - b.minY(), z - b.getCenter().getZ());
    return new PoolElementStructurePiece(tm, e, at, foundation + 1, turn, e.getBoundingBox(tm, at, turn), LiquidSettings.APPLY_WATERLOGGING);
  }
  /** Tries spots further and further out until one is free, level enough and fully on the island. Doors face the middle. */
  private PoolElementStructurePiece around(GenerationContext c, Heights hs, Holder<StructureTemplatePool> kind, int x, int z, int ground, List<PoolElementStructurePiece> placed) {
    for (int t = 0; t < 40; t++) {
      double a = c.random().nextDouble() * Math.PI * 2, d = 15 + t * (MAX_REACH - 15) / 39.0;
      int bx = x + Mth.floor(Math.cos(a) * d), bz = z + Mth.floor(Math.sin(a) * d), h = hs.at(bx, bz);
      if (h < MIN_Y || Math.abs(h - ground) > STEP_UP) continue;
      int dx = x - bx, dz = z - bz; // templates have their door on the north side
      var b = building(c, h, kind, bx, bz, Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? Rotation.CLOCKWISE_90 : Rotation.COUNTERCLOCKWISE_90) : dz > 0 ? Rotation.CLOCKWISE_180 : Rotation.NONE);
      var room = b.getBoundingBox();
      if (placed.stream().noneMatch(o -> o.getBoundingBox().intersects(room.minX() - 3, room.minZ() - 3, room.maxX() + 3, room.maxZ() + 3)) && hs.level(room, maxSlope) && thick(c, bx, bz)) return b;
    }
    return null;
  }
  /** Path tiles from a building's door to the middle, going under no building and over no edge. */
  private void pave(GenerationContext c, Heights hs, Holder<StructureTemplatePool> tiles, PoolElementStructurePiece from, int x, int z, List<PoolElementStructurePiece> placed, StructurePiecesBuilder out) {
    var b = from.getBoundingBox(); var door = from.getRotation().rotate(Direction.NORTH);
    double px = b.getCenter().getX() + door.getStepX() * (b.getXSpan() / 2 + 2), pz = b.getCenter().getZ() + door.getStepZ() * (b.getZSpan() / 2 + 2);
    int steps = Math.max(1, (int) (Math.hypot(x - px, z - pz) / 2));
    for (int i = 0; i <= steps; i++) {
      int tx = Mth.floor(Mth.lerp(i / (double) steps, px, x)), tz = Mth.floor(Mth.lerp(i / (double) steps, pz, z));
      if (placed.stream().anyMatch(o -> o.getBoundingBox().intersects(tx - 1, tz - 1, tx + 1, tz + 1))) continue;
      if (hs.at(tx - 4, tz - 4) < MIN_Y || hs.at(tx + 4, tz - 4) < MIN_Y || hs.at(tx - 4, tz + 4) < MIN_Y || hs.at(tx + 4, tz + 4) < MIN_Y || hs.at(tx, tz) < MIN_Y) continue;
      var tm = c.structureTemplateManager(); var e = tiles.value().getRandomTemplate(c.random()); var at = new BlockPos(tx - 1, hs.at(tx, tz) - 1, tz - 1);
      out.addPiece(new PoolElementStructurePiece(tm, e, at, 1, Rotation.NONE, e.getBoundingBox(tm, at, Rotation.NONE), LiquidSettings.APPLY_WATERLOGGING));
    }
  }
  private boolean fits(GenerationContext c, BoundingBox b) {
    int cx = b.getCenter().getX(), cz = b.getCenter().getZ(), mid = surface(c, cx, cz), lo = mid, hi = mid;
    for (int x : new int[] {b.minX(), cx, b.maxX()}) for (int z : new int[] {b.minZ(), cz, b.maxZ()}) { int h = surface(c, x, z); lo = Math.min(lo, h); hi = Math.max(hi, h); }
    if (lo < MIN_Y || hi - lo > maxSlope) return false;
    return thick(c, cx, cz);
  }
  private boolean thick(GenerationContext c, int cx, int cz) {
    int mid = surface(c, cx, cz);
    var column = c.chunkGenerator().getBaseColumn(cx, cz, c.heightAccessor(), c.randomState());
    for (int y = mid - 1; y >= mid - minThickness; y--) if (column.getBlock(y).isAir()) return false;
    return true;
  }
  @Override public StructureType<?> type() { return TYPE; }
}
