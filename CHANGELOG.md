# Inner Circle 0.5.0 (Dec 11, 2026)

Built on live main a00cdcc. The v049 migration is a prerequisite. Status: **built, tested in demo mode, NOT pushed, NOT published, migration NOT run.**

## Items (in priority order)
1. **Shardbound Saga, an original isometric tactics RPG** (js/engine/tactics.js). It has an 8x8 iso grid with heights 0–4, water and lava tiles, painted chibi sprites (idle bob, hop to move, swing to attack) and a CT turn-order bar. There are 6 original jobs: Squire, Archer, White Mage, Black Mage, Thief and Lancer. Foes are goblin, jelly, wolf, skeleton knight, plus 2 bosses. A storybook world map has 6 regions. Spells show rune circles, a spell-name banner, crystal bursts, screen flashes and bouncing damage numbers. Gore splats bake into the terrain when gore is on. "Party battle (up to 6)" uses Supabase Realtime: host-authoritative, drop-in/drop-out, a 20 s turn timer, then the AI acts so nobody waits. The single-player campaign is kept, and the old saga stays reachable as the "classic" fallback. All names and art are original; there are no Final Fantasy, Square Enix or Ivalice names or assets.
2. **Original orchestral soundtrack:** map, battle, boss and victory cues, procedural (see Music). Volume and mute are saved per device and sit in the game chrome and in Settings.
3. **Diablo-style loot:** the item pops out, wobble-flips, shows its name in rarity colour (common, magic, rare, epic, legendary) and makes an original clink. Tapping it wobbles it and snaps it into the bag. There are no chests. Loot icons are original painted art.
4. **Trophy case** in each room: rare+ drops, boss kills and missions. Visitors tap a trophy to see where and when it was won. It is server-side through the `trophies` table and the `trophy_add` RPC, with RLS following room_decor visit privacy (`room_can_visit`).
5. **Flow sweep:** partial, see Gaps.
6. **First-time door intro:** an original synthesized creak, then the door opens on the world drawn from live Town data. It is skippable, plays once per device, and can be replayed from Settings.
7. **Karaoke YouTube link:** a single "Paste a YouTube link" box. It uses only the official IFrame Player API (modestbranding=1, rel=0); there is no downloading, ripping or audio capture of the video. The song title comes from oEmbed and lyrics come from LRCLIB. Members record their own mic over the embed, and the Stage plays the embed with the takes layered in sync. A UI note explains that lowering the original vocals needs an uploaded instrumental.

## Added from steering
- **Shared engine** (js/engine/core.js and extras.js) covers:
  - art and effects: banner, flash, numbers, runes, crystals, shake and pooled gore gibs
  - the audio graph and orchestral instruments
  - SFX
  - loot rolls and drops, the bag, trophies and rewards (XP)
  - the game chrome: bag, mute and volume
  - quality tiers
  - an FPS watchdog
  - Settings: gore toggle, quality override, intro replay and sound
- **Starfall Vanguard** (js/engine/vanguard.js) is an original drop-pod co-op squad shooter:
  - squads of up to 6, drop-in/drop-out over Realtime
  - one playable mission, "Ashveil Flats": destroy 3 hive nests in 7:00, then hold the extraction zone for 45 s
  - escalating waves of insectoid hives and robot columns, with friendly fire ON
  - NPC ally squads fighting across the map
  - an over-the-top patriotic tone with our own wording
  - **Weapons** (invented names, generic archetypes, each with its own synthesized sound and recoil): Ranger Rifle (AR), Breacher Pump (pump shotgun), Hailstorm LMG, Longshot Rifle (sniper), Sunburst Launcher (rocket), Dragonbreath (flamethrower), plus grenades.
  - **Arrow-code call-ins** (our own codes): Sky Hammer (orbital strike), Thunder Run (strafing run), Watchdog Sentry, Ration Crate (resupply), Bulwark Pack (backpack shield), Titan Frame (mech suit), Second Wind Pod (revive drop pod).
  - **Effects:** muzzle flash, tracers, shell casings, recoil, screen shake; explosions with fire, smoke, debris and shockwave rings; bug guts and gore baked into persistent ground decals.
  - **Performance:** particles are pooled and capped by tier, and the cap halves automatically when FPS drops. Decals are baked into one canvas.
  - It is hooked into loot, trophies and XP.
  - No Helldivers, Arrowhead or Sony names, terms, logos, assets, music or combo codes are used.
- **Gore toggle** is per user, ON by default, saved, and applies to both games.
- **Quality tiers** are detected from pointer type, screen width, the WebGL renderer, deviceMemory and hardwareConcurrency, with a manual override in Settings (Auto / Phone / Desktop).
  - The desktop tier gives more particles and gore, more NPC squads, a wider layout, a bigger tactics board and a bigger karaoke Stage text.
  - It adds full keyboard and mouse in Vanguard (WASD, mouse aim and fire, 1–6, G, E or Ctrl + arrows) and an H help overlay.
  - The simulation, rules, map logic, RNG and netcode don't depend on the tier, so cross-play works. Only the visuals scale.

## Music and sound sources and licences
- **All music is original, composed for 0.5.0** and synthesized live in WebAudio from code (strings, staccato, brass, flute, harp, timpani, cymbal voices). The cues are Map (D major, 3/4), Battle (D minor, 144 bpm), Boss (C minor, 152 bpm) and Victory (B-flat fanfare). No samples, no third-party recordings, no CC0 downloads. Licence: original work © 2026 FRED, all rights reserved.
- **All sound effects are original and procedural** (WebAudio): loot clink, hits, swings, hops, magic, crystals, heal, bag, door creak, gun voices, explosions and call-in tones. Licence: original © 2026 FRED.
- **Art:** new sprites, the world map, loot icons and shooter sprites were generated as original images for this build, with no ripped or third-party assets.
- **External services used at runtime (no assets bundled):** the YouTube IFrame Player API and oEmbed (official embed only) and LRCLIB for lyrics.

## Migration
supabase/migrations/20261211080000_inner_circle_v050.sql (v049 must be run first; safe to run twice) adds:
- the `trophies` table with RLS
- `trophy_can_see()`
- read and delete policies (direct insert and update are revoked)
- the `trophy_add()` security-definer RPC (drops must be rare or above, 10 per minute rate limit, 200 kept per member)
Not applied.

## Tests
- node --check passes on all JS.
- Headless Chrome at 360, 880 and 1280 px in demo mode covered the saga map, battle, spell, loot, bag, settings, intro, trophy case (mine, pop-up and visit), the YouTube box and song page, and Vanguard (drop, fire, call-in, orbital strike, gore and help).
- Results: 0 page errors and no sideways scroll at every size.

## Known gaps (honest)
- **Item 5 flow sweep is incomplete.** Only the new 0.5.0 screens were swept (every button there works). Older screens were not audited end to end.
- **Engine port is incomplete.** Shardbound and Vanguard run on the shared engine. The older games (Raid, Idle Karaoke, Luna Game Night and the other existing mini-games) were **not ported**: there wasn't time in this build without risking a working build. They still use their own code. The next build should port them one at a time.
- **Vanguard has 1 mission only.** More missions, more biomes and a proper mech model are next. Its co-op is untested with real multiple devices; only demo mode was tested.
- **Shardbound co-op is untested** with real multiple devices.
- **Desktop tier is partial.** There's no side-by-side chat, Town and room multi-panel layout yet (only a wider main column). Tactics has no hotkeys or help overlay yet. Higher-resolution art variants are not built; the same art is scaled up.
- **The trophy server path is untested live** because the migration has not been run. Demo mode stores trophies locally.
- **The tactics board looks a bit small and dark on phones.**
- **YouTube karaoke:** the sync of layered takes is by polling the player time, so drift of about 100 ms is possible. Lyric matching depends on the video title.
