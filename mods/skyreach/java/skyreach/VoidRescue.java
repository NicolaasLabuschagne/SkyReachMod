package skyreach;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.*;
import net.minecraft.world.level.material.Fluids;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.level.*;
import net.minecraft.world.level.levelgen.Heightmap;
import net.minecraft.world.phys.Vec3;
import net.neoforged.neoforge.event.tick.PlayerTickEvent;
/** Skyblock rules for the overworld: fall off an island and you are back where you last stood, unhurt, with everything you carry. Never while riding a dragon: flying under the islands is up to you. */
public final class VoidRescue {
  private static final String KEY = "skyreach:last_stood";
  /** The world ends at -64 and the void starts to hurt at -128. */
  static final int FALLEN = -72;
  private static final int SEARCH = 24;

  static void tick(PlayerTickEvent.Post e) {
    if (!(e.getEntity() instanceof ServerPlayer p) || p.level().dimension() != Level.OVERWORLD || !p.isAlive() || p.isSpectator() || p.getAbilities().flying) return;
    Entity body = p.getRootVehicle();
    if (body.getY() < FALLEN) { if (!isDragon(body.getType())) rescue(p, body); return; }
    if (!body.onGround()) return;
    BlockPos at = body.blockPosition();
    long now = at.asLong(); var data = p.getPersistentData();
    if ((!data.contains(KEY) || data.getLong(KEY) != now) && isSafe(p.level(), at)) data.putLong(KEY, now);
  }
  static boolean isDragon(EntityType<?> type) { return isDragon(BuiltInRegistries.ENTITY_TYPE.getKey(type)); }
  /** Everything you can ride from Book of Dragons. Boats, horses and such still bring you back. */
  static boolean isDragon(ResourceLocation id) { return id.getNamespace().equals("bookofdragons"); }
  private static void rescue(ServerPlayer p, Entity body) {
    ServerLevel level = p.serverLevel(); var data = p.getPersistentData();
    BlockPos to = data.contains(KEY) ? near(level, BlockPos.of(data.getLong(KEY))) : null;
    if (to == null) to = near(level, level.getSharedSpawnPos());
    if (to == null) return; // nowhere to stand: leave it to the game
    if (body != p) p.stopRiding();
    p.teleportTo(level, to.getX() + 0.5, to.getY(), to.getZ() + 0.5, p.getYRot(), 0);
    settle(p);
    if (body != p) { body.teleportTo(to.getX() + 0.5, to.getY(), to.getZ() + 0.5); settle(body); }
  }
  private static void settle(Entity e) { e.setDeltaMovement(Vec3.ZERO); e.hurtMarked = true; e.resetFallDistance(); }

  /** A full block to stand on, and two blocks of room without lava. */
  static boolean isSafe(LevelReader level, BlockPos feet) {
    BlockPos floor = feet.below(), head = feet.above();
    return level.getBlockState(floor).isFaceSturdy(level, floor, Direction.UP)
        && level.getBlockState(feet).getCollisionShape(level, feet).isEmpty() && level.getBlockState(head).getCollisionShape(level, head).isEmpty()
        && !level.getFluidState(feet).getType().isSame(Fluids.LAVA) && !level.getFluidState(head).getType().isSame(Fluids.LAVA);
  }
  /** The spot itself, or if it is gone the nearest surface around it. */
  static BlockPos near(LevelReader level, BlockPos spot) {
    if (isSafe(level, spot)) return spot;
    for (int r = 0; r <= SEARCH; r++) for (int dx = -r; dx <= r; dx++) for (int dz = -r; dz <= r; dz += Math.abs(dx) == r ? 1 : Math.max(1, 2 * r)) {
      int x = spot.getX() + dx, z = spot.getZ() + dz;
      level.getChunk(x >> 4, z >> 4); // make sure it is loaded, or the height reads as empty
      var top = new BlockPos(x, level.getHeight(Heightmap.Types.MOTION_BLOCKING, x, z), z);
      if (isSafe(level, top)) return top;
    }
    return null;
  }
  private VoidRescue() {}
}
