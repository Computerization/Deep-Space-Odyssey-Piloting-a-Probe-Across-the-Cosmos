# Runtime architecture

Cosmos is a local JavaScript application with no build step. `index.html` starts `src/main.js`; `sw.js` owns the offline file list. The desktop launchers use `server.py` for the local origin and `cosmos_browser.py` to open it in Chrome; `server.mjs` remains server-only.

The outer-flight readouts belong to `src/ui/outer-station.js`; `src/ui/deep-space.js` owns the archive and radio interactions. `src/ui/language.js` translates rendered text and accessible labels without changing mission data or input IDs. Chinese UI and science copy live in `src/ui/zh-cn.js` and `src/ui/zh-science.js`. Language is part of the existing settings record.

`src/rendering/scene-factory.js` registers a fixed celestial background to the existing equatorial bright-star frame. `src/world.js` controls its gain against bright limbs and a model-only fill in the distant chase view. Neither is a screen-space effect or a simulation force.

## Ownership

| Area | Owner | Responsibility |
|---|---|---|
| Lifecycle | `src/main.js` | Startup, panels, saved sessions and coordination |
| Opening spacecraft study | `src/rendering/spacecraft-plate.js` | Early model preview, independent studio camera, NASA model close-ups and derived reflector; `spacecraft-outline.js` holds the framing hull only |
| Route order | `src/mission.js` | `VOYAGE_STOPS` supplies the atlas rows, dated HUD captions and next destination. `voyageStop` resolves a saved `(chapter, study)` pair; detours use their parent stop, while Titan precedes Saturn within the same chapter. |
| Encounter entry | `src/encounter-arrival.js` | Shared playable positions for chapter entry, passage endpoints and legacy departure recovery; shared horizon target for launch, chapter entry and dated passages. Body, epoch and study overrides come from `encounter-context.js`. |
| Main story | `src/journey.js` | Launch film, contextual guidance, viewpoint dwell/feedback and departure prompts; observation timing, data and geometric eligibility in `src/encounter-trails.js` |
| Local flight | `src/flight-controller.js` | Camera-relative thrust, coasting, counter-thrust, circling and soft limits |
| Interplanetary passage | `src/transit-controller.js`, `src/passage-flight.js` | One probe-centred shot from the displayed departure frame to the playable arrival, historical cruise vectors with reconstructed radial joins, transported camera bearings and spherical cubic pans. Steady fixes the sightline and lens on the same physical flight. |
| Gravity coast experiment | `src/gravity-coast.js`, `src/ui/gravity-coast.js` | Dimensionless velocity-Verlet integration with physical units at the boundary, a reference-surface crossing and a simultaneous straight-line control. Runs only in a paused panel. |
| Historical context | `src/mission.js`, `src/encounter-context.js`, `src/trajectory.js` | Milestones, fixed encounter dates and the chronological Voyager track shared by flight and chart, including the measured Titan encounter between cruise samples |
| Camera | `src/observation-camera.js` | Following, independent look, lens and camera changes |
| Optional exploration | `src/exploration-controller.js` | Nearby-world selection and optional local transfers; `sightlines` in `opportunities.js` shares one camera sample with discovery candidates |
| Science | `src/experience-guide.js`, `src/ui/experience-guide.js` | View-dependent knowledge and presentation |
| Deep-space instruments | `src/ui/deep-space.js` | Archival plate locator and a separate, reversible signal clock; neither modifies flight |
| Rendering | `src/world.js`, `src/rendering/` | Physical scale, source imagery, lighting and bounded detail |
| Audio | `src/audio.js`, `src/audio-automation.js`, `src/ui/score.js` | Streamed concert, suites or tab-local file; channel retirement, scene mix, feedback and archive ducking |
| Flight coaching | `src/pilot-school.js` | One situational cue, optional control rehearsal, Earth bank/level, Jupiter drift capture, Titan’s daylit-to-backlit pass and Saturn ring-plane geometry. Completion never gates travel or science |
| Flyby contact sheet | `src/flyby.js` | Two shutter positions relative to one world, physical baseline, interactive print and coda reuse; the voyage stores references, not JPEGs |
| Photos and review | `src/observations.js`, `src/flight-history.js`, `src/ui/` | Shared capture/storage, journal and local flight review |

The story suggests destinations; it does not gate departure on tasks. Local controls directly move the probe. Assisted cruise grows sublinearly with radius so angular travel is slower around giants. `arrivalTarget` in `encounter-arrival.js` supplies the shared horizon composition for launch, chapter entry and passage arrival; it changes neither the lens nor body dimensions. Following changes the camera, while the flight controller explicitly implements circling. The flight controller integrates turns analytically and divides motion into bounded 1/120-second steps, up to 100 ms per rendered frame. Thrust, boost and braking ease in; release removes thrust and local differential gravity changes momentum without artificial damping. Assisted velocities are navigation state, not physical spacecraft measurements. Historical dates remain attached to scene epochs. The HUD derives altitude from the oblate reference surface. Menu transitions synchronously update input context so immediate Tab presses navigate the newly opened menu. Flight button key labels map to the same actions as pointer activation.

Rendering keeps distant worlds at their true angular sizes. A shared regional loader serves a 32K cloud atlas and a 64K Earth surface atlas. Each layer maintains one 4096² GPU patch and at most eight decoded tiles, reusing its allocation. The 16K GPU-compressed Earth overview remains visible during asynchronous loading; supported smaller devices use its 8K mip. High picture quality keeps world surfaces at the display grid, up to 2× density, and renders clouds at that same grid during stationary viewing and movement. Clarity no longer depends on detecting a stopped clock. Ordinary cloud rays use 4 + 6 minimum view intervals and three minimum sunlight intervals, with density integrated analytically within each interval; longer lateral paths increase the count. The resolved grazing variant retains its 8 + 12 and four minima. In `earth-shaders.js`, sunlight segments above their reconstructed cloud top return before reading coverage. For the ordinary two-tap view estimate, the unmasked mean height gives a conservative ceiling: removing a clear tap can only lower the top. Surviving segments keep their original coverage masks, optical depths and centroids. The sunlight integrator keeps one bounded loop body instead of six expanded copies. Cloud endpoints above the 1.4 km inner shell use the existing elevated-air integration path directly; surface and limb sampling counts are unchanged. Photographs retain native resolution.

Only an active flight or its panels may write a checkpoint. Passage saves include the original departure pose and lens orientation so resuming evaluates the same curve, not a second departure from the displayed position. Older local transfers continue smoothly from their recorded pose. Saved sessions use physics version 3. Existing photographs and settings are preserved; earlier physics sessions migrate without reusing obsolete velocities. Previous propulsion calculations remain reference/test utilities and are not called by assisted flight. Old time-flow UI and opening tutorial paths have been removed from active coordination.

## Verification

`npm test` checks shared geometry, dates, source sampling, storage, input and reference calculations. `tests/journey-experience.mjs` exercises the actual keyboard controls and whole main voyage. Regional surface comparisons and compatibility checks use the local browser harness in `tests/browser.mjs`. Historical browser checks that assume the retired propulsion/time-flow interface are not current acceptance tests.

The offline packer reads `sw.js`, verifies archive hashes and documentation links, and excludes development screenshots, downloaded sources and historical reports.

Gas-cloud depth belongs to `src/rendering/gas-clouds.js`: six view samples and two sunlight samples, with heights inferred from the existing image. The generated 64³ noise texture is removed. Jupiter and Saturn use their existing mapped colours; inferred heights and scattering remain visual reconstructions; fine features retain the limits of the image source. Earth regional loading starts when the view centre resolves source detail, without waiting for the entire viewport to fit inside a patch.

Discoveries write existing journal-note IDs; automatic recognition never captures photographs or opens dialogs. Suggested positions remain navigation aids, while range, phase, visible limb and ring elevation determine the actual discoveries. Close-range crescent checks account for the visible surface cap. Gas-cloud colour uses explicit anisotropic gradients and bounded magnification reconstruction, preserving source limits.

The encounter trail is also the discovery catalogue. A visible, unseen phenomenon can take over the suggestion after a short stable look, regardless of order. Named landmarks use the map’s coordinates and current orientation; the Great Red Spot must be lit and inside the view. `nextDiscovery` chooses unseen phenomena before detours. Recordings remain in journal notes after the suggestion advances. Camera following only requests the assist; `flight-controller.js` owns tangent-velocity transport and close-pass limits.

Earth cloud daylight uses one shared 129 × 64 RGBA16F lookup generated by `src/rendering/cloud-skylight.js`. It tabulates hemispheric skylight and the first cloud-to-air return; resolved and ordinary views use the same table. Catalogue star flux is distributed with a pixel-integrated separable kernel in `scene-factory.js`. Neither feature streams assets during flight. The optional Earthrise and Io pair use the observed gap between silhouettes; a lunar terminator observation requires the visible, near-facing day/night boundary inside the lens.

`src/surface-span.js` measures two actual camera rays against the reference ellipsoid for the flight HUD ruler. `src/ui/coda.js` owns the player-paced final reading; the future plate and radio/archive instruments remain in `src/ui/deep-space.js`.

## Suggested next changes (not implemented)

1. **Checkpoint restore.** `startJourney` calls `startChapter`, which saves the default encounter before `restoreFlight` finishes applying the saved pose. Give one module ownership of the checkpoint format and write only after a successful restore. Test an interrupted restore against the original checkpoint bytes, alongside the existing legacy passage tests.
2. **Flight commands.** Keyboard bindings live in `input.js`, while the HUD and control guide supply their own key labels. Start with the commands visible under pointer lock: bind each action and render its shortcut from the same definition. Keep movement sampling in the flight controller’s input path; verify the displayed actions with actual key presses in Chrome.
