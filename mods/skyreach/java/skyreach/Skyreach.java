package skyreach;
import com.mojang.serialization.MapCodec;
import net.minecraft.core.registries.Registries;
import net.minecraft.world.level.levelgen.DensityFunction;
import net.minecraft.world.level.levelgen.placement.PlacementModifierType;
import net.minecraft.world.level.levelgen.structure.StructureType;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.common.Mod;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.registries.DeferredRegister;
@Mod("skyreach")
public final class Skyreach {
  private static final DeferredRegister<StructureType<?>> STRUCTURES = DeferredRegister.create(Registries.STRUCTURE_TYPE, "skyreach");
  private static final DeferredRegister<MapCodec<? extends DensityFunction>> DENSITY = DeferredRegister.create(Registries.DENSITY_FUNCTION_TYPE, "skyreach");
  private static final DeferredRegister<PlacementModifierType<?>> PLACEMENT = DeferredRegister.create(Registries.PLACEMENT_MODIFIER_TYPE, "skyreach");
  static {
    STRUCTURES.register("sky_structure", () -> SkyStructure.TYPE);
    DENSITY.register("distance", () -> Distance.CODEC);
    PLACEMENT.register("near_spawn", () -> NearSpawn.TYPE);
  }
  public Skyreach(IEventBus bus) {
    STRUCTURES.register(bus); DENSITY.register(bus); PLACEMENT.register(bus);
    NeoForge.EVENT_BUS.addListener(VoidRescue::tick); NeoForge.EVENT_BUS.addListener(SpawnIsland::choose);
  }
}
