# Inner Circle 0.5.3 (Dec 12, 2026)

Built on 4807ee8 (0.5.2, v052 applied). Status: built and tested in demo mode, NOT pushed, NOT published, v053 NOT applied.

## 0.5.3: video on the photo wall and the main wall
- Upload: the wall's + Upload now takes photos and videos together. Videos are checked client-side (50 MB, 90 s, same as 0.5.2), get a poster frame captured in the browser, and are stored in the private media bucket next to the photos.
- Tiles: a video shows its poster with a play mark and its length. Tap opens the viewer, where the poster sits in a normal player and plays on tap (nothing downloads until you press play). Favorites, reactions, comments, tags, caption, download and delete all work on videos.
- Main wall: new "Show videos on the main wall" toggle at the top of the Main Wall (this device, on by default). Each of your own tiles keeps its "On main wall / My wall only" switch, and the "Display new uploads on the main wall" box now covers videos too.
- Privacy: unchanged. Videos use the same photo rows and the same read policy (friends-of-friends, cover names).
- Migration: supabase/migrations/20261212190000_inner_circle_v053.sql adds photos.kind ('image' or 'video') and photos.dur, with checks and explicit GRANT insert (kind, dur) to authenticated matching photos_insert. Run it after v052. Safe to run twice; NOT applied. Until it runs, photo uploads still work and video uploads to the live server are refused by the database.
- Left: muted autoplay inside the wall grid (posters only, by design, to save data); slideshow still advances every 4 s through videos; no separate video-only filter besides the main-wall toggle.

# Inner Circle 0.5.1 (Dec 11, 2026)

Built on live main b56d51c (v050 applied). Status: **built, tested in demo mode, NOT pushed, NOT published, migrations NOT run.**

## 0.5.2: open circle, first meetings, companion, videos, @mentions (on 4be86ba)
- First meeting: removed every "not connected yet" gate. When two members haven't met, profiles and Town cards show a warm First meeting card with Say hello and an optional Befriend. Nothing blocks interaction.
- Open DMs: any approved member can message any other, no friendship needed. You can start one from a profile (Message), a Town avatar card (new Message button) or the member list. Visibility rules are unchanged: room privacy, friends-of-friends and cover names still use can_reach/can_interact. The interaction RPCs (dm_send, dm_send2, dm_mark, friend_add, game_create, game_join) now use the new can_message().
- Kindling companion: a small hatched pet rides at your avatar's shoulder, never overlapping it, in Town, rooms and the chat scene. The full-size pet stays on its own care screen, and turning follow off hides it.
- Videos: inline players with poster frames that play on tap. Feed and wall videos autoplay muted while in view; turn this off with localStorage ic.v1.vauto.off. DMs can now send videos (new dms kind 'video'). Posts, Feed and Journal already took video. Limits: 50 MB and 90 s, enforced in the client and in the media bucket (file_size_limit 50 MB; image/video/audio MIME types).
- @mentions: typing @ in any post, caption, comment or chat field opens a member picker. It searches handle and display name, best match first ("@leg" finds Legend). Tags link to profiles. Tagged members get a notification (new mentions table, RLS plus explicit GRANTs).
- Migration: supabase/migrations/20261212160000_inner_circle_v052.sql. Run it after v051. It is safe to run twice and has NOT been applied.
- Left: video on the profile photo wall and the main-wall display (the photo pipeline is image-only). No flags were needed. Karaoke: no Karaoke work existed, so none is included.
- QA: 360 and 880 px demo smoke covering first-meeting card, Town Message button, a DM to a non-friend, the @ popup, a mention record and notification, companion overlap, DM and feed video. 0 page errors, no sideways scroll. Card tests: PASS 24, FAIL 0.

## G2 port 1: Drop-in Raid polish (on 9400e5c)
New js/v051rd.js wraps the Saga Drop-in Raid on the shared polish engine (the same title/music/scene kit as Shardbound, Vanguard, Kindred Clash and Lantern Crawl). Raid logic, server calls (saga_raid_open, saga_hit, realtime) and saved data are untouched; no migration.
- **Title screen** with original minor-key theme, Join/Rejoin, Quests and Rewards, How to Play and Settings (music, effects, mute, show-title toggle). Saved record (bosses felled, best damage, visits) in ic.v1.rd.rec, a new local key.
- **Animated backdrop** (boss-themed sky and drifting weather) and animated characters: boss idle breathe and a periodic roar with a red vignette, party idle bob, hurt flinch, hero strike lunge, stage shake on hits, per-move SFX (reusing the Kindred Clash sound kit).
- **Plain red X** at the top right replaces the back row, heading and intro text (intro now in How to Play). The FRED footer sits below the gameplay area and the quest and reward cards.
- Checked at 360 px and 880 px: no sideways scroll, no title bar, footer below the buttons. The earlier "reading 'style' of null" guard still holds (Skill then leave: 0 errors after the delayed repaint).
- Second-level screen: Saga, Drop-in raid, opens the new title then the raid.
- Left: hand-drawn raid arena props, a dedicated victory cinematic (still the existing loot modal), per-boss music variants, a Fold-fold-posture layout pass beyond 360 and 880 px, and a live-backend run.

## G1 flow sweep, increment 4 (on 3c554b1)
Scope: game menus past the title screen, plus the Saga Drop-in Raid. Duel screens skipped per the scope change.
- **Game menus at 360 px (qa/sweep4.mjs, qa/sweep4.json):** each title screen was dismissed first, then every visible control was tapped and the screen reopened for the next tap. Karaoke 16, Vanguard 29, Shardbound 28, Kindred Clash 20, Card Table 9 controls. 0 page errors, no sideways scroll, every modal that opened had its red X.
- Flagged but not real: Vanguard Zoom in/out and Throw grenade (canvas-only or aim-then-throw actions; the grenade count is shown), and the bottom tabs Chat, Ask, Play and More on the Kindred Clash starter pick. A manual check showed the Chat tab does open the Chat Room, so the sweep's change detection missed it.
- No code change was needed.
- Left: the Saga Drop-in Raid second-level screen was not reached before the time cap; Card Table menus past the lobby (only 2 seats / 4 seats were reached); live-backend paths.

## G1 flow sweep, increment 3 (on f362870)
- **Root back-press exit prompt rechecked:** with repeated Back presses it shows "Leave The Inner Circle?" on the first Back from a fresh Chart. The earlier "chartBack:false" was the sweep's own check pressing Back only once after visiting other screens, when Back correctly returns to the previous screen first. Not broken, no change.
- **Second-level screens at 360 px (qa/sweep3.mjs, qa/sweep3.json):** 175 taps over 14 screens: My Photo Wall, New journal entry, Messages, Idle Karaoke, Starfall Vanguard, Shardbound, Card Table, Kingsfall vs Bot, Depth Charge vs Bot, Kindred Clash starter pick, Other apps by FRED, My Profile, Pets & Kids, Constellations. 0 page errors, no sideways scroll. No real dead controls: the 40 flagged were false positives (native dropdowns, Depth Charge water cells during fleet placement, and controls hidden behind a game's title screen, which the sweep did not dismiss). Two flagged "footer covered" readings on Shardbound and the Kindred starter pick are the title-screen canvas, not the footer.
- Left: second-level screens Saga Drop-in Raid and admin/duel chips were not reached; menus past the first screen for Karaoke, Vanguard, Shardbound, Kindred Clash and Card Table (not attempted this increment); live-backend paths.

## G1 flow sweep, increment 2 (on c960421)
- **(a) Intermittent "reading 'style' of null":** traced to the raid screen's delayed repaint. Pressing Skill schedules a repaint 3 seconds later, which ran on the raid's elements after leaving the raid. The repaint now returns early when the raid is no longer on screen (js/v048.js). No new error appeared in the rerun of the sweep pass, and the Skill-then-leave check was clean.
- **(b) Second-level sweep, partial:** the pass reran at 360 px (qa/sweep2.mjs, qa/sweep2.json) and again hit its time limit after the four chart second-level screens (Town and profiles). No new dead controls, errors, or sideways scroll were found there. The standalone games' menus past their first screen were attempted with a separate script, which crashed on a detached frame and produced no results.
- Left: second-level screens from feed, photos, journal, chat, ask, play, more and the other top screens; standalone game menus (Karaoke, Vanguard, Shardbound, Kindred Clash, Card Table) past the first screen; live-backend paths.

## G1 flow sweep, increment 1 (on a9500ce)
One scripted headless pass at 360 px in demo mode (script and raw log in qa/): 457 taps over 36 screens (Chart with header, Feed, Photos, Star Log/Journal, Chat, Ask, Play and its games, More, Command/Me, Circles, Family, Other apps, Karaoke, Vanguard, Raid, Card Table, Kindred Clash, Saga, DMs, Admin, plus the first level of screens each opened), 47 destructive or native controls skipped on purpose.
- Dead controls: none real. 21 flagged were false positives: sort and mood dropdowns (a dropdown tap opens natively), Depth Charge water cells during fleet placement (tap a ship to turn it), and Vanguard Zoom (canvas only).
- Red X: every dialog opened had a top-right close (Courier uses its own X); no overflow past 360 px; footer was not covered on the 32 screens checked without a stray overlay.
- Exit-confirm: Back on the root screen shows "Leave The Inner Circle?" (Stay/Leave); Back from a game returns to Game Night; Back closes an open panel first.
- No code change was needed this increment.
- Left: one uncaught "reading 'style' of null" page error seen once during the long run, not reproduced by plain navigation (likely a timer after a replayed intro was removed mid-run); live-backend screens (online duels, uploads, camera, mic, share, invite) were skipped and need a live pass; hover/long-press paths and the standalone games' internal menus beyond the first screen.

## Kindred Clash increment 2 (on 9767b0f)
- **Starter pick** now offers 7 kindred: the original three plus Lumifin, Quartzling, Galewisp and Dewvine.
- **Evolution lines for every kindred** (22 lines, original names and art): Cindercrab > Infernocrab, Driftbell > Stormbell, Thornhog > Thornlord, Voltmoth > Tempestmoth, Cragdillo > Fortdillo, Duskowl > Duskarch, Frostail > Frostmantle, Mosshell > Elderhell, Zaphog > Thunderquill, Magmander > Volcander, Lilypip > Lotusire, Moonpaw > Moonstalker, Pebblepup > Monolith, Breezling > Zephyrhawk, Shroombun > Sporelord, Coralfin > Coralord, Sparkbug > Glowhornet, Nimbaa > Cumulram, Lumifin > Lumilord, Quartzling > Prismdrake, Galewisp > Stormtail, Dewvine > Glenstag. Evolves at Lv 14 with the evolve cinematic after a battle; +25% base stats, same moves plus a new Lv 18 signature move; shown in the Field guide; never appear as wild foes.
- **Old saves migrate safely:** nothing is rewritten on load except that creatures already at Lv 14+ evolve once when the Kindred Clash home opens (cinematic, then saved). Nicknames you set are kept; unnamed ones take the new species name. The saved move list is untouched.
- **Duel loser sees the final blow:** the finished-duel screen now shows the arena and replays the last move (with faint) once per game version.
- **Trainer strip on the title screen** (level and title).
- Gaps: both duelists need this version (an older client cannot load evolved species); Kindling pet keeps its own care-based evolution; no branching evolutions.

## Kindred Clash increment (on 5617f25)
- **Duels animate both sides:** the opponent's last move now replays on your screen (stored move effect plus who made it, played once per game version), and each move has a wind-up, impact, hit flash, knockback, damage number and faint. Old duels still load.
- **Original SFX** (procedural WebAudio, respects the volume setting): a sound per move type (Ember, Tide, Bloom, Volt, Stone, Shade, Plain), wind-up, hit, crit, super effective, heal, faint, level-up, bond, evolve.
- **Hand-drawn arena props** per foe type (pixel canvas, animated): lava rocks and brazier, reeds, mushrooms and flowers, tesla posts with arcs, boulders and crystals, dead tree and wisps, fence and hay.
- **Creature idle bob** and attack wind-up/knockback.
- **Level-up cinematic** (rays, stat gains, new move), **bond cinematic** when a wild kindred joins (hearts, Welcome button, loot drop with the wobble on a win), **evolution cinematic** for the Kindling pet. Every cinematic has a red X at top right.
- **Trainer progression:** trainer level 1-16 from battles, bonds and duels; titles Rookie to Legend; coins on level-up; strip on the Kindred Clash home. Stored in ic.v1.kc.trainer, new key, old saves untouched.
- **Four new kindred** with original art: Lumifin (Tide), Quartzling (Stone), Galewisp (Volt), Dewvine (Bloom); three new higher-level moves for every older kindred (levels 12, 14 and 20).
- **Type matchups signposted:** Strong / Weak chips on every move button against the foe, the foe's type chip, and a Type chart button in battle and on the home.
- Lantern Crawl: a first-ever visit now says Descend, not Continue.
- Gaps: Galewisp and the other new kindred are not in the starter pick; no generic species evolution tree (only the Kindling pet evolves); the loser of a duel's final blow is not replayed; the trainer strip is not on the title screen.

## Rename: Bramble League is now Kindred Clash
Every user-facing string now says **Kindred Clash**: menus, Game Night, Town, duels ("Kindred Clash duel"), the pet and this changelog. Internal identifiers (critters.js, `critter_dex`, `ic.v1.*` keys) are unchanged, so existing saves, dex entries and teams keep working.

## Wordmark (Fred's pick: option b)
The wax seal plus the "Inner Circle" script in red #7D1415 with a faint golden outer glow. It's legible on dark backgrounds and appears in the header, the first-time intro reveal, the loading/boot screen, the favicon and the PWA icons (192, 512, maskable, apple-touch). manifest.webmanifest already points to those files.

## Items (in priority order)
1. **Shardbound camera:**
   - Rotate the board 90° with a two-finger twist, a swipe, Q/E on desktop or the camera bar. It glides smoothly between angles.
   - High/low tilt (T) and pinch, wheel or +/− zoom. 0 resets.
   - Units hidden behind terrain show as silhouettes.
   - Vanguard gets the same rotation (Q/E or buttons) and wheel/button zoom.
2. **Premium Shardbound battle FX:**
   - Every job has its own skills.
   - Fire, ice, lightning, holy, dark and earth elements. Ice freezes water and lightning chains through it.
   - Weapon trails, hit sparks, hit-flash and knockback, and crit slow-mo.
   - Blood follows the gore toggle.
   - Summon-style cinematics for big skills, plus terrain decals and reactions.
   - Weather (rain, snow, ash).
2b. **Kindred Clash battle overhaul:**
   - Per-type FX: Ember flames, Tide waves and bubbles, Bloom vines and petals, Volt lightning, Stone rock slides, Shade wisps, Plain impact.
   - Lunge and recoil, hit flash and shake.
   - Super-effective burst and banner, crit sparks (1 in 12, ×1.5) and a faint animation.
   - Status effects with visuals: burn, zap, seed, soak.
   - A battle intro wipe and a victory screen with animated XP bars.
   - It uses the shared engine for SFX, music and rewards.
3. **"After the Shattering"**, an original found-family survival story:
   - Four companions: Aldric Thorne (deserter knight of the Order of the Ninth Gate), Pip Wren (street-kid thief), Maren Ashby (healer from lost Larkhollow) and Bram Holt (gruff blacksmith).
   - Each has a recruit arc, a side quest and bond levels. Bond 2 unlocks an ability and bond 4 a combo.
   - Camp dialogue choices.
   - Food and foraging, injuries that carry between battles, rain, snow and ember-fall hazards, and survive-the-waves battles.
   - Painted scenes and portraits, ending in a finale against the Hollow Regent.
4. **Starfall Vanguard:**
   - Four missions: Ashveil Flats (hives), Saltglass Convoy (escort), Frostline Relay (defend 150 s) and Emberdeep Sabotage (3 pylons, then the Broodqueen boss).
   - Each mission has its own biome tint and ambience.
   - A proper mech: enter/exit (X), stomp (G), rocket salvo (R), cannon shells, and smoke, fire and sparks as it takes damage.
   - New weapons (Hornet SMG, Rail Lance, Arc Caster) and attachments (dot sight, extended mag, compensator, incendiary rounds).
   - Bigger explosions with debris and dynamic fire, oil gore on robots, and new enemies (spitter, reaver, Broodqueen).
   - Ambient NPC battles.
   - All names are original.
5. **Kindling, a pet companion** (separate from Pets & Kids). It is a Kindred Clash creature hatched and raised in your room:
   - Stats are hunger, happiness, energy and hygiene. Decay is gentle and never drops below 15.
   - It grows egg, then baby, then teen, then Radiant or Wild depending on care. Evolution changes its Clash species and moves, and earns titles and trophies.
   - Mini-games: Berry Catch and Firefly Tap.
   - It reacts to loot, trophies and visitors, wears cosmetics from your bag, and follows you in Town.
   - Reminders are optional.
   - It is saved server-side under room privacy (v051).

## Added from steering
- **A. Pixel character creator:**
  - Adult proportions, a squared head and a defined face.
  - Hair and facial hair options, plus layered clothing: shirt, jacket, bandana or scarf, belt, pants and boots.
  - A full-body preview you rotate front, side and back with chevron buttons.
  - Existing glasses, hats and outfits stay. Old avatars auto-migrate.
  - Saved in `avatar_v2` (v051) and locally.
  - The new sprite is used for pixel avatars app-wide, at a sharper scale on the desktop tier.
- **B. Other apps by FRED:**
  - Reachable from the main menu (More) and from Settings.
  - Cards for OVERWATCH, FNF Loadout and Finders Keepers, each marked "Android only for now".
- **C. DM balcony scene:**
  - A real walk cycle with arm and leg swing and a true side view.
  - An idle loop with breathing, blinking and a small weight shift.
  - An eased approach that stops at a natural conversational distance, with both characters facing each other, and depth sorting.
  - The message list has a solid themed backing with high-contrast bubbles.
  - The footer no longer shows on the chat screen.
- **D. Lantern Crawl revamp:**
  - A lit dungeon floor view with flickering torches, the foe on the floor and your party as the new pixel characters.
  - Animated strikes and lunges, hit flash, floating damage numbers, screen shake and heal glows.
  - A styled colour-coded combat feed.
  - Diablo-wobble loot drops when a foe falls.
  - A 20 s turn timer, after which the lantern AI plays your turn.
  - The save format is unchanged.
- **E. Card Table (Game Night), play chips only:**
  - No real money and nothing to buy.
  - A first-person felt-and-wood table. Seated pixel avatars hold card backs and animate: thinking, peeking, pushing chips, tossing cards, and win/lose reactions.
  - Your hand is fanned at the bottom, with deal, flip and chip animations.
  - Games: **Texas Hold'em** (no limit, blinds, side pots), **Spades** (partners, bids, Nil, bags, to 500), **Hearts** (passing left/right/across/none, 2♣ lead, no points on the first trick, hearts must be broken, shoot the moon, to 100), **Blackjack** (6-deck shoe, dealer stands on 17, blackjack pays 3:2, double), **Go Fish**, **Crazy Eights** and **Rummy** (sets and runs, lay off, go out).
  - Draw and discard piles reshuffle when they run out. In Crazy Eights and Rummy the stock is rebuilt up to 3 times, and then the stall rule ends the hand so it can't loop forever.
  - Legal-move checks with plain-language hints.
  - Empty seats are filled by AI wearing your crew's pixel looks. Your own seat is played by AI after 20 s idle.
- **E2. Fiveline**, an original line-of-five game:
  - Our own 10×10 board: four free corners, and every non-jack card face appears exactly twice in our own arrangement.
  - Play a card to drop a chip on a matching space.
  - Our own **Wildfire** card (claims any open space) and **Snuff** card (removes an opponent chip that isn't in a finished line) replace the jacks, with their own art.
  - A card with no open space left can be swapped once per turn.
  - Two lines of five wins (one line with 3 teams). A line can share one chip with an earlier line.
  - Modes: solo vs AI, teams of 2, 3 teams of 2, and teams of 3.
  - Chips place with a wobble, and finished lines glow.
- **P1. Personal Photo Walls:**
  - Every member has their own Photo Wall with all of their photos. It opens from their profile ("Photo Wall"), from their room, or from "My wall" on Photos.
  - The shared **Main Wall** shows only photos their owner chose to display there.
  - A "Display new uploads on the main wall" toggle sits at upload and is remembered.
  - Every one of your photos has an "On main wall / My wall only" toggle, so you can pull an item back off at any time.
  - Existing photos stay on the main wall (v051 adds `on_main_wall` with default true for existing rows). New uploads default to your own wall.
- **P2. The Paper Stand in Town:**
  - A newsstand staffed by a pixel paper boy in the new character style. He waves, shouts "Extra!" and hands over the paper when tapped.
  - Tapping the stand opens **The Circle Courier**, a newspaper-styled feed (masthead, edition number, lead story, columns) with a paper-unfold animation.
  - It covers the latest public activity: posts, main-wall photos, joins, trophies, karaoke and Card Table results. Tap a story to go there.
  - A NEW / "Fresh edition" badge shows when there's activity you haven't read. The Courier is also linked at the top of Feed.
- **Shardbound standalone polish:**
  - Its own title screen: layered parallax (sky, a floating Shard, three ridges, ruined spires with flickering braziers), fog bands, drifting embers, and crew members wandering the road as walking pixel characters.
  - An original procedural title theme (D-minor pads, harp arpeggio, low bell) that fades out when you leave.
  - Menu: Continue (shows regions freed and the next region), New Journey (with a confirm; loot, trophies and story are kept), After the Shattering, How to Play, and Settings.
  - Settings: music and SFX volume, mute, ambient effects (off, low, high), parallax motion, and whether the title screen shows on open. A "Title" button on the world map brings it back.
  - Battles get a per-region parallax backdrop and weather layer (embers, rain or snow), fog, torch flicker and a warm light pool with a vignette.
  - Progress keeps saving after every battle in the existing on-device save.
- **Shardbound backdrop fix:** the battle canvas no longer paints an opaque background, so the per-region parallax sky, moon and ridges now show clearly behind the board.
- **Starfall Vanguard standalone polish:**
  - Its own title screen with a biome-tinted night scene, drifting embers or snow, fog and flickering braziers, plus an original driving title theme (procedural).
  - Menu: Deploy/Continue (shows missions cleared and the next one), Missions, How to Play and Settings (music, SFX, mute, ambient effects).
  - Progression: missions unlock in order, so you clear one to open the next. Best clear times are saved per mission and shown in the mission list.
  - In play, each mission gets an ambience layer matched to its biome: embers for ash and volcanic, snow for the frozen ridge, rain for the salt flats.
- **Kindred Clash standalone polish:**
  - Its own title screen with a moonlit parallax scene, embers, fog and your crew walking by, plus an original procedural theme.
  - Menu: Begin or Continue (shows kindred owned, top level and your wins and losses), How to Play and Settings (music, SFX, mute, arena effects, show-title toggle).
  - Battle arenas get a layered parallax backdrop (sky, moon, ridges, torch flicker) chosen per opponent, with fog and drifting embers over the battle.
  - Progression is the existing saved roster, levels, moves and win/loss record (server when connected, on-device in demo). Nothing about it changed, so saves keep working.
- **Lantern Crawl standalone polish:**
  - Its own title screen (shown once per session when you open a crawl) with a dark parallax scene, embers and your crew, plus an original low, slow procedural theme.
  - Menu: Descend or Continue (shows your deepest floor, best run and run count), How to Play and Settings (music, SFX, mute, show-title toggle).
  - The dungeon floor gets parallax pillars with slow sway, drifting fog bands, floating dust motes, bone-pile props on the flagstones and the existing torch flicker and light pool.
  - Records: deepest floor and your ten best runs save on the device. The game state itself is unchanged, so running games and saves keep working.
- **Gaps work (G):**
  - G4: the Shardbound board is bigger and brighter on phones, folded and unfolded.
  - G3: Shardbound hotkeys (M move, A attack, 1–4 skills, W wait, Q/E turn, T tilt, H help).
  - G5: YouTube take sync now schedules takes ahead on the audio clock and re-syncs when drift goes over 40 ms (was about 100 ms of polling jitter). Takes stop on pause.
- **v050b grants hotfix (in repo):** `supabase/migrations/20261211090000_inner_circle_v050b.sql` matches what SIC already applied live. v048 and v049 created tables with RLS policies but no table grants, which caused "permission denied for table family_profiles". It grants to `authenticated` exactly what the policies allow:
  - family_profiles: select, insert, update, delete
  - family_posts: select, insert, delete
  - karaoke_songs: select, insert, update, delete
  - saga_raids: select
  - saga_rewards: select
  - room_decor: select, insert, update, delete

  A scan of v020–v050 found no other table missing grants (notify_outbox is internal on purpose). Safe to run twice. **Do not re-apply live; it's already there.**

## Migrations
1. `20261211090000_inner_circle_v050b.sql`: the grants above (already applied live by SIC).
2. `20261211180000_inner_circle_v051.sql` runs after v050 and v050b and is safe to run twice:
   - the `pets` table with RLS: read under room privacy via `trophy_can_see`, owner delete. Writes only go through the security-definer `pet_save(jsonb)` (8 KB cap, stage validation). `pet_get(uuid)`.
   - `'pet'` added to the trophy kinds.
   - the `avatar_v2` table: authenticated read, writes only through the security-definer `avatar_v2_save(jsonb)` (1200-character cap).
   - Explicit GRANTs that match the policies: `pets` select and delete, `avatar_v2` select.
   - P1: `photos.on_main_wall` (added with default true so existing photos stay on the main wall, then default false for new rows), two indexes, and `grant insert (on_main_wall), update (on_main_wall)` to authenticated, matching photos_insert and photos_update.

   Not applied. The Card Table runs on-device, so it needs no server tables.

## Music, art and licences
- No new third-party music or sound. All cues and SFX are original and procedural (WebAudio).
- All new art is original and was generated for this build: story scenes and portraits, the smith and regent sprites, pet stages, the Broodqueen, Kindling creatures and the wordmark. Card faces, card backs, the felt, the dungeon floor and the Wildfire/Snuff cards are drawn in CSS and canvas.
- No FFT, Square Enix, Helldivers, Arrowhead, Sony or Sequence names or assets.

## Confirmed app URLs (Other apps by FRED)
- OVERWATCH: https://qsentyou.github.io/overwatch/ (HTTP 200)
- FNF Loadout: https://github.com/campfishscore/loadout-fnf/releases/latest (HTTP 200, redirects to v1.6.0)
- Finders Keepers: no public download page could be confirmed (candidate URLs return 404), so its button is disabled ("Download page coming soon").

## Tests
- node --check passes on all JS.
- Card Table rules tests (`node tests/cards.test.js`): **24/24 pass**:
  - core 2/2, Hold'em 5/5, Blackjack 3/3, Crazy Eights 2/2, Go Fish 2/2, Fiveline 4/4, Hearts 2/2, Spades 2/2, Rummy 2/2
  - they cover hundreds of random AI games per game: card conservation, legal moves only, turn order, scoring and win detection
- Headless Chrome in demo mode at cover (360), inner (880) and desk (1280): camera, FX, Kindred Clash, story, Vanguard missions, pet, wordmark/other apps, creator, DM scene, Lantern Crawl, Card Table, Photo Walls and the Paper Stand/Courier. Results: 0 page errors.

## Still in progress for 0.5.1
- G1: the flow sweep beyond the screens touched in 0.5.1.
- G2: porting Raid, Idle Karaoke, Luna Game Night and the older mini-games onto the shared engine.
- G3: desktop side-by-side panels and higher-res art tiers. Shardbound hotkeys shipped.
- G6: repainting the room backdrops.
- G7: a melody line in the karaoke pitch guide. YouTube audio can't be read through the official player, so this needs another source.

## Gaps (honest list)
- **Card Table online play:** tables are single-device for now: you plus AI seats, styled as your crew. Online drop-in/drop-out for up to 6 real players over the shared lobby is not built yet, so no server tables were added.
- **Lantern Crawl:** it got its own animated dungeon view rather than a full port onto the tactics engine. The 20 s AI takeover runs on the idle player's own device, because the server only accepts a move from the player whose turn it is.
- The G5 sync was tested without a live YouTube video.
- The Town map still uses its own world sprites. The new pixel characters are used in avatars, rooms, the DM scene, Lantern Crawl and the Card Table.
- Vanguard rotation uses buttons and Q/E, not twist/pinch, because two fingers already drive move and aim.
- The story save is on-device only.
- Kindred Clash duels animate only your own move. The engine port is partial.
- `avatar_v2` is readable by any signed-in member, the same as `pixel_avatars`.
- Shardbound: the board tiles, props and sprites themselves are unchanged. The richer look comes from the backdrop, weather and lighting layers. The save is on-device only.
- Vanguard: the battlefield itself keeps its 0.5.1 ground, props and lighting. The new work is the title, progression and ambience layer. Background battles were already in. Progress saves on the device only.
- Kindred Clash: arenas share the Shardbound ambience engine, so the backdrop style is the same family. Duels still animate only your own move.
- Lantern Crawl: records are per device. The 20 s AI takeover and the dungeon view are described under D above.
- Photo Walls hold photos only. Video uploads aren't supported by Photos yet, so videos stay in Feed posts.
- The Courier reads what the app already loads (posts, photos, members, on-device trophies and Card Table stats). Online game results from other members aren't in it yet.
- Co-op and the migrations have not been tested against the live backend.
