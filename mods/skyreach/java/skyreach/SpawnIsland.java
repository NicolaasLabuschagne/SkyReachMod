package skyreach;
import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.Registries;
import net.minecraft.data.worldgen.features.MiscOverworldFeatures;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.levelgen.Heightmap;
import net.neoforged.neoforge.event.level.LevelEvent;
/** New worlds start in the middle of the big island at 0, 0. */
final class SpawnIsland {
  private static final int LOWEST = 40; // not at the bottom of a hole
  static void choose(LevelEvent.CreateSpawnPosition e) {
    if (!(e.getLevel() instanceof ServerLevel level) || level.dimension() != Level.OVERWORLD) return;
    var chunks = level.getChunkSource(); var gen = chunks.getGenerator();
    BlockPos at = find((x, z) -> gen.getBaseHeight(x, z, Heightmap.Types.WORLD_SURFACE_WG, level, chunks.randomState()));
    if (at == null) return; // no land in the middle (another world type): let the game choose
    e.getSettings().setSpawn(at, 0);
    e.setCanceled(true);
    if (level.getServer().getWorldData().worldGenOptions().generateBonusChest()) // the game skips this once we choose the spot
      level.registryAccess().registryOrThrow(Registries.CONFIGURED_FEATURE).getHolder(MiscOverworldFeatures.BONUS_CHEST).ifPresent(f -> f.value().place(level, gen, level.random, at));
  }
  interface Height { int at(int x, int z); }
  /** The nearest spot to the middle that is high enough and fairly level all around. */
  static BlockPos find(Height h) {
    for (int r = 0; r <= 160; r += 16) for (int x = -r; x <= r; x += 16) for (int z = -r; z <= r; z += 16) {
      if (Math.max(Math.abs(x), Math.abs(z)) != r) continue;
      int y = h.at(x, z);
      if (y >= LOWEST && Math.abs(h.at(x + 8, z) - y) <= 4 && Math.abs(h.at(x - 8, z) - y) <= 4 && Math.abs(h.at(x, z + 8) - y) <= 4 && Math.abs(h.at(x, z - 8) - y) <= 4) return new BlockPos(x, y, z);
    }
    return null;
  }
  private SpawnIsland() {}
}
