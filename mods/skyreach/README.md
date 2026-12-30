# Skyreach

A world of floating islands with places to find, for Minecraft 1.21.1 (NeoForge) with Book of Dragons.

- One big island with extra ores in the middle (0, 0), open sky around it, then islands that get scarcer with distance.
- Viking villages, sky ports and ruins. Book of Dragons' roosts appear only where an island carries them.
- Falling into the void puts you back where you last stood, with your items, but never while riding a dragon.
- JourneyMap, the dragon whistle and traders treat "outside under an island" as outside.
- No ice spikes: they grow pillars down through the open air.

## Playing it

Put these in the pack's `mods` folder, then make a **new world** with the normal world type:

- Skyreach
- Book of Dragons 1.4 or newer
- BM: Exosphere 1.2.4 or newer, which makes the islands themselves. It needs VanillaBackport, Platform and Lithostitched 1.8 or newer. Feature Recycler is recommended.

Exosphere is All Rights Reserved: use the mod, but never copy its files into this repo.

If the pack has Sparse Structures, give `skyreach:sky_ruins`, `skyreach:sky_villages` and `skyreach:sky_ports` a factor of 1 in `config/sparsestructures.json5`. Otherwise they become even rarer.

## Building it

You need Java 21. In this folder:

```
gradlew build
```

(`./gradlew build` on Mac, Linux or in PowerShell.) The first time downloads Minecraft and NeoForge and takes a while. The mod ends up in `build/libs/`.

## Changing it

| To change | Edit |
|---|---|
| Island size, how fast they thin out, extra ores | `world.mjs` |
| How often places appear, loot, ruins and roosts | `content.mjs` (in the `set(...)` lines the first number is the spacing in chunks: higher is rarer) |
| Village and port buildings | `village.mjs` |
| Version number, what the mod requires | `build.mjs` |
| Behaviour in the game | `java/` |

**Don't edit `src/` by hand.** The `.mjs` files write it. After changing one, you need [Node.js](https://nodejs.org) and an unzipped Minecraft 1.21.1 client jar (a jar is a zip file):

```
node build.mjs path/to/unzipped-client-jar
gradlew build
```

If you removed or renamed something, delete `src/` first. Commit `src/` together with your change.

Terrain and places only change in chunks nobody has visited yet, so test in a new world.

## Tests

`test/` holds the checks used so far. They are plain Java programs that need a hand-made setup, so `gradlew build` does not run them yet.
