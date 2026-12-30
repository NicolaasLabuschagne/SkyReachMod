# Our Minecraft mods

| Folder | What goes in it |
|---|---|
| [`ideas/`](ideas) | Every new idea, however rough. One `.md` file per idea. |
| [`ideas/structures/`](ideas/structures) | Places in the world: the ones already in the game, and ideas for new ones. |
| [`ideas/journey/`](ideas/journey) | What the player does, from the first day to the end. |
| [`accepted/`](accepted) | Ideas we want to make, planned in more detail. |
| [`discarded/`](discarded) | Ideas we decided against, with the reason. |
| [`mods/`](mods) | The mods themselves, one folder each. |

## How an idea moves

1. Copy [`ideas/_template.md`](ideas/_template.md) to `ideas/<name>.md` and fill in what you know. Structures go in `ideas/structures/`, and goals or steps for the player in `ideas/journey/`.
2. If we want it, move the file to `accepted/` and fill in the plan.
3. If we don't, move it to `discarded/` and write down why.

On GitHub you can move a file by editing it and changing the folder in its name. On your PC: `git mv ideas/x.md accepted/x.md`.

## Mods

| Mod | What it does | Version |
|---|---|---|
| [Skyreach](mods/skyreach) | Floating islands with villages, sky ports, ruins and dragon roosts | 0.7.0 |

## Working together

- Run `git pull` before you start.
- Make a branch for your change and open a pull request, so someone else can look at it before it goes into `main`.
- Don't commit other people's mods, worlds or built jars. Share a finished jar under **Releases** on GitHub.
