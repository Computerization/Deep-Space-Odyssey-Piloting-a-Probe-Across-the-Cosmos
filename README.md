# Cosmos

**Deep Space Odyssey: Piloting a Probe Across the Cosmos**  
Information Technology Club × Astronomy Club

An English and Simplified Chinese exploration experience following Voyager 1 from launch to one light-day, with a future outlook. Fly around the worlds, discover their appearance from different positions, and continue the voyage whenever you are ready.

The sky is mostly dark. Individual catalogue stars stand out; the Milky Way is a faint band of unresolved starlight in its actual sky direction, not a nearby cloud to fly towards. It stays fixed when the probe translates, and loses contrast near bright bodies. This is a display approximation, not Voyager camera footage.

Pause offers **Resume flight**, **Controls** and **Settings**. Hand the controller over in flight. A route line on the title and in flight shows the seven milestones in order; the filled node is the current stop and the open gold ring marks the next. If the pilot takes a photograph, Pause also offers **Your photographs**. With guidance on, Jupiter, Titan and Saturn each give the pilot a flight task in the lower margin. Face the world (**L** / tap **D-pad ↓**), then follow the current movement cue. Completing a pass saves it; **N** / **D-pad ↑** still continues the voyage at the presenter’s pace.

**For the exhibition:** Open **Start Cosmos.command** and keep [notes.md](notes.md) beside the projector.

**Continuing development:** The [architecture map](docs/ARCHITECTURE.md) identifies the module responsible for each part of the voyage. Use the [development guide](docs/DEVELOPMENT.md) to choose checks for your change, and the [project rules](AGENTS.md) for decisions about flight, scientific accuracy and existing saves.

## Play

On macOS, double-click **Start Cosmos.command**. On Windows with Python installed, double-click **Start Cosmos.bat**. The launcher opens Google Chrome if installed, otherwise your default browser. It does not change your system browser. Saves and photographs stay in the browser profile that created them; to use a different profile or browser, open the printed address there. Keep the launcher window open. Opening the launcher again reuses the running copy so the same browser save remains available. If another application occupies the port, Cosmos uses a free one.

From a terminal, `python3 launcher/server.py --open` does the same. For a server without opening a browser, run `npm start`, then open **http://127.0.0.1:4173**. WebGL 2 and hardware acceleration are required. All game assets are local, so the launcher works without internet access. Opening `index.html` directly is unsupported by browser module security.

Use **Options → 简体中文 / English** on the title screen or **Pause → Settings → Language** during flight. The first visit follows the browser language; later visits use your choice. Switching does not restart the voyage. Archive recordings retain their original audio and labels.

### A two- to three-minute introduction on the projector

The title opens on **three manually paced pages**. Begin or continue the voyage at any time; the introduction never advances or launches by itself. See the [Chinese speaker cues](notes.md) for a 2:20 opening and a 30-minute, stop-by-stop projector guide.

| Time | What to show |
|---|---|
| 0:00–0:55 | Rotate the NASA spacecraft model with the **right stick** or drag. Beside it is the 1977 launch photograph. Introduce the one-light-day distance. |
| 0:55–1:35 | Point to the plume on Io’s left limb, then Saturn’s rings. Both photographs are Voyager 1 observations. |
| 1:35–2:20 | Let the audience look at the full **Pale Blue Dot** photograph before choosing **Mark Earth** (controller **Y**, keyboard **C**). Choose **New voyage** to start the archival launch. |

Use **D-pad ← / →** or the two navigation arrows. Keyboard left/right changes pages outside the model; focus the model to turn it with the arrow keys. **Options → Spacecraft study** still opens the five close-up views; choose **Options → Mission briefing** to resume the same opening page. **Menu / ?** opens the controls. **New voyage** is always first. With a checkpoint, **Continue voyage** sits beside it. Starting again asks for confirmation.

### First time at the controls

You pilot Voyager 1. At Earth the on-screen controller lights the input for each move: drive, slide, rise, turn, then roll. The keyboard shows its equivalent keys. Try a short input, release to coast, then brake. At any planetary encounter, **hold B and tap D-pad ↓** (keyboard **Home**) to brake and face the local world. Push forward to approach it again. At Titan **hold B and tap Y** (keyboard **2**) to compare visible haze and Cassini’s 938 nm surface map in the same view.

### Flying together on a projector

Start one voyage and keep it running as the controller changes hands. At Earth, demonstrate **left stick forward → release → hold B**: approach, coast, then brake. **Y** changes the camera without moving the probe. **Tap D-pad down** to bring the selected world back into view; move the left stick to circle it. While following Earth, **hold D-pad down** to fly across the sunset line. Steer sideways from daylit ground into twilight, then catch your drift on the dark side. The next pilot continues from the same position. If the controller in use disconnects, flight pauses there; unplugging a spare leaves the voyage running.

At Jupiter, Titan and Saturn, the guided flyby appears on arrival. **Tap D-pad down** to face the world. Fly sideways and catch your drift at Jupiter; circle Titan until its orange disc narrows to a bright rim; approach Saturn’s ring plane until the rings look like a line. Each pass reads your actual flight and suggests the next control. Hold down again to leave the exercise, or press **D-pad up** to leave the encounter immediately. At one light-day, press **X** to work the radio clock together.

## The voyage

The opening spacecraft exhibit is interactive while the flight data loads. For keyboard inspection, focus the model and use the arrow keys to rotate, + / − to zoom and Home to restore the selected view. A mouse wheel also adjusts the lens.

**New voyage** opens with NASA’s archival launch film, followed by a short reconstructed departure from Earth. Flight starts in third person; C switches to first person and back without changing the probe’s motion. The film fills the window; press **C / Y** during playback for the original 4:3 frame, or **N / D-pad ↑** to take control. Historical captions follow the archive instead of covering it. The controls then pass to you. On the first approach to Earth, build momentum, release thrust to coast, and brake while you frame the thin blue rim. You can leave Earth at any point, including during the first-flight lessons.

The main route is **Earth → Jupiter → Titan → Saturn → Pale Blue Dot → interstellar space → one light-day → future outlook**. Each stop opens with a nearby horizon and a concrete phenomenon to explore. Discoveries respond to what you see, in any order: hold a revealing view briefly to receive its explanation and a journal note. After reading time, the next suggestion prioritizes something you have not yet seen; X can advance sooner. P photographs any view. The bearing points towards a suggested viewpoint or selected world, including when it is outside the view. These are optional directions; departure is always available.

Approach Earth’s horizon, follow city lights across its night side (a 2016 satellite composite, not 1977 footage), find Jupiter’s Great Red Spot, circle Titan’s haze, cross Saturn’s ring plane and explore its polar jet. Guidance changes as you turn, approach and look at the world. World labels use just the name; the HUD gives diameter and altitude. The first controls appear gradually. Science captions explain the view you reached, and historical recordings open only when requested. The later chapters include Voyager’s historical Earth photograph and instrument recordings. **Explore** offers the solar-system chart and optional nearby worlds such as the Moon and Io.

**Continue to…** keeps the camera with Voyager. Depart in the first- or third-person view you chose, watch the world recede, then turn towards the next encounter. The lens moves continuously; dates and one-way signal time show what the stars alone cannot. At neutral input, Earth–Jupiter and Jupiter–Titan take 20 seconds each, Titan–Saturn 12 seconds, and the long outer legs 24 seconds. Same-date viewpoint transfers take eight seconds. Revisit Titan from Saturn to replay the earlier encounter with the historical clock running backwards. Leave the controls centred to watch the camera follow the route. Steer with the right stick or mouse, or roll, to take over the view; your heading carries into arrival. The usual sideways and lift controls let you move a short distance off the track. Forward/back gradually speeds or slows the passage clock, without changing the encounter dates. **L / tap D-pad ↓** eases back to the route view. **Space / B** holds or resumes the clock; you can still look around. **N / D-pad ↑** skips ahead. Cruise follows bundled JPL vectors; the camera movement, small local offsets and joins to freely chosen viewpoints are exploration aids.

In **Pause → Settings → Picture**, **Steady** holds the sightline and lens throughout each transfer. **Follow system** uses it for reduced motion. The solar-system chart stays in Explore, available on demand.

At a planet or moon, press **I** (or **Settings → Flight → Flight instruments**) and choose **Fall around a world**. Release a test probe from your actual height. Advance ten seconds to measure the gap between a straight coast and a fall, then try circular speed for one full turn. At higher speeds the same time window may show only the outward leg. Only the experiment clock advances; returning to flight restores your view and drift.

During fieldwork the meter counts time spent on the feature. A brief correction holds the meter until you find the same view again; a finished note goes straight to the Journal. Follow the Moon’s terminator to see long crater shadows, or frame Earth just clear of the lunar limb from either side. At Saturn the ring-opening angle changes as you fly. **G** hides the guide for an unobstructed flight.

At the Pale Blue Dot stop, look for a faint blue-white speck beside the **Sun**. **L** (tap **D-pad ↓**) brings Earth into view; **X** identifies it when centred. The Sun label follows the projected solar position only while the Sun is in the frame and visible from the probe. At one light-day, **X** transmits from the flight view; press it again for Voyager’s reception at 24 hours and Earth’s at 48 hours. The experiment models an immediate reply at fixed separation, independently of the flight clock. **N** opens the closing poem, *Still travelling*. Its seven verses rise through real launch footage, the blue-filter Jupiter approach, Saturn’s departing crescent, the Pale Blue Dot and plasma-wave observations. Left/right step through verses; pause, replay or jump to the open final question. Steady passages (including system reduced motion) start with a stationary verse. Escape returns to the same flight. By default the poem plays a local excerpt of the Voyager Golden Record’s spoken greetings from Earth, at their original pace and with no background score. From **Archive notes → Turn the record over**, you can revisit your flight’s discoveries and your last flyby pair. No download or file selection is needed during play. **Local audio…** optionally plays a file from your device for this session only; **Use Golden Record** restores the archive without restarting the poem.

Beyond Saturn, find Earth in the simulated sky. The next two stops have instruments for comparing the recorded plasma-wave bands and timing a 48-hour radio round trip. Use **X** to investigate and **N** to leave without completing a task; **G** hides the instrument for a clear view. The heliopause itself is not painted onto the sky.

**Surface distance ruler:** On arrival at Jupiter or Saturn with guidance on, a bracket briefly appears just below the centre of the view. Press **Z** (fine control) or follow the current world with **L** to see it again. It measures the straight-line span between the two sightlines on the reference globe, not your altitude or the distance along its surface. Giant-world spans also show Earth diameters. On Saturn’s rings it measures the ring plane; pointing at sky or placing one end on the rings and the other on the globe hides the ruler.

### Exhibition music

From the title choose **Options → Music selection → Preview score**. The default is a real, uninterrupted 8:21 performance of Holst’s *Venus, the Bringer of Peace*. It continues across chapters and gives way to the Golden Record greetings during the closing film. The four original suites remain available. For an exhibition, choose **Choose a local MP3**, then **Done → New voyage**. The file plays from this device; nothing is uploaded, and reloading closes the local selection. Select a file cleared for your venue and use. **Pause → Settings → Sound** changes music during flight.

### Learn by flying

The controller handover at Earth teaches one movement at a time: **forward and coast → slide sideways → rise or descend → turn → roll**. Follow the line below the scene. The first step waits for you to release thrust, so you can feel the coast. Each step waits for its own action, stays on screen for at least seven seconds, and leaves the completion mark for at least three. The checkpoint remembers the last completed step. Use **D-pad ↑** to travel onward at any point.

With keyboard and mouse, the first cue is **Q / E**: bank the horizon and see how roll differs from steering. Subsequent cues respond to what you have flown and what you are looking at. After a few seconds the instrumentation recedes and the sky fills the frame. A new discovery briefly brings its note back. **H** hides even the remaining labels. During flight or a transfer, **hold Menu** (keyboard: **hold /**) for a quick reference over the live view. Release to return; steering, coasting and pointer lock continue. For the full reference, **tap /** or use **Pause → Controls**; returning briefly recalls the encounter cues. Choose **Try a control in flight** to pin one instruction until you perform it. **Tap Y** starts the local maneuver: bank and level at Earth; cut thrust and catch a braking window at Jupiter; approach Saturn’s ring plane from outside the rings. The instrument reads your actual orientation or position. Overshoot and you can recover without resetting. These are optional simulated exercises, not historical Voyager commands. **Y** leaves the exercise; **N** continues the voyage.

### Optional photography

At Earth, Jupiter, Saturn or a nearby-world study, frame the encounter world and press **Shift + P**. The camera follows it; hold **Shift + A** or **Shift + D** until the angle between your two viewpoints reaches **12°**. Press **Shift + P** for the second exposure and keep flying. Press **Shift + P** again when you want to compare the pair. Drag the divider (or focus it and use the arrow keys) to compare your own photographs. The caption gives the straight-line distance between the camera positions and the angle at the world’s centre. Both images enter the Journal; the last finished pair travels with this voyage into the final reading. **N** always lets you leave.

## Controls

Esc or controller B returns one menu level. If you opened a tool directly from flight, it returns you to flight; if you opened it from Pause, the ship stays paused.

| Action | Keyboard / mouse | Xbox standard mapping |
|---|---|---|
| Approach / retreat | W / S | Left stick forward / back |
| Thrust sideways while looking at a world | A / D | Left stick sideways |
| Move above / below it | R / F | RT / LT |
| Look / steer | Mouse / arrow keys | Right stick |
| Roll | Q / E | LB / RB |
| Brake against current drift | Hold Space | Hold B |
| Fast-forward unpowered coasting near a world | Hold Y | Hold View |
| Faster assisted flight | Hold Shift | Hold LB + RB |
| Record / advance a discovery or open its recording | X | X |
| First / third person; camera menu | C / K | Y to switch view |
| Follow / release a world | L or its bearing | Tap D-pad down |
| Photograph | P | Left-stick click |
| Fly / leave a local maneuver | Tap Y | Hold D-pad down |
| Take / compare a flyby pair | Shift + P | View → Encounter → Flyby contact sheet |
| Magnification | Scroll | D-pad left / right |
| Continue the main voyage | N or Continue button | D-pad up |
| Explore / journal | M / J | Tap View / Your photographs in Pause after taking a photo |
| Flight review / recent photograph | U / O | View → Flight review / Your photographs |
| Quick controls during flight or passage | Hold / | Hold Menu |
| Pause | Escape | Tap Menu |
| Full controls reference | Tap / | Pause → Y |
| Menu navigation | Tab or arrows; Enter; Esc | Left stick or D-pad; A; B |

The table shows **Standard**. Choose **Menu → Settings → Flight → Controller layout → Classic** to put forward/back on RT/LT and rise/descent on the left stick. The departure instructions, maneuver cues and **Menu → Controls** diagram follow this saved choice. For a glance while flying, **hold Menu**. For every control and optional practice, **tap Menu**, then **Y**. Scroll that guide with the right stick; **B** returns one level.

On a controller, ease the right stick over to frame a limb; push farther for a wide turn. Pitch is slower than yaw. Centring the stick lets the turn glide to a stop; steer back to catch it sooner, or centre the stick and hold **B** to brake both drift and spin. **Settings → Flight → Look sensitivity** adjusts the turn rate. In Earth’s optional bank maneuver the dot shows the angle you would reach by releasing the bumper now.

Move the mouse over the flight view to steer without holding a button. Click the flight view once only if you want unlimited turning with the pointer locked. Escape releases it and pauses; resuming does not capture it again. On the lunar night side the ground can be black: use the limb against the stars and the HUD altitude for orientation.

Giant worlds take longer to circle than smaller ones: assisted cruise scales sublinearly with radius. Shift provides faster travel. Thrust and Shift acceleration rise progressively; steering preserves mouse travel across frame rates. Thrust builds momentum. Release movement controls to coast under local gravity; hold Space to reduce current drift regardless of camera direction. Turning releases subject following; **L** restores it. Following points the camera only; A/D applies sideways thrust, not a fixed-radius orbit. Guidance identifies a useful A/D or R/F orbit direction, or W/S when the remaining adjustment is distance. Moving the mouse releases following. Close-pass boundaries keep the flyby within useful imagery coverage: approaching them slows inward movement while sideways and outward control remain available. These boundaries are exploration limits above the worlds, not physical surfaces.

Photographs are stored in this browser’s Journal, where you can view, export or remove them. Continue restores the current local flight or passage. Browsing the title menus leaves your checkpoint untouched. Starting a replacement voyage from the title asks for confirmation; photographs and settings remain. Settings retain sound, picture and control choices.

## Scientific and visual scope

- World sizes, distances, sunlight and angular sizes retain physical scales. Chart symbols and navigation markers are labelled interface aids.
- Release thrust and the probe coasts under gravity, not an orbit animation. Each fresh close encounter starts with a tangential, approximately circular exploration velocity; **Continue** preserves a saved flight’s velocity. Hold **Y** (controller: **hold View**) with thrust released near a planet or moon to watch free flight at 120× local time. Release Y, steer, thrust or brake to return to normal time; near a play-area limit the clock automatically returns to normal. This accelerates encounter time, not gravity or the historical mission date. Brake to rest and release to fall; changing tangential speed can produce an ellipse or an escape. **I** shows the local acceleration and a release-from-rest calculation; **M** shows an unpowered forecast on the encounter chart.
- **Settings → Picture → Planet rotation:** ordinary flight presents surfaces at **24×** their reference rotation rates (including the Moon and Io). Choose **Reference periods · 1×** for the natural pace. Holding Y changes both the flight and rotation clocks to 120×, not 24 × 120. Rotation does not change gravity, pilot speed, weather drift, or milestone dates. This display rate is a design choice, not a reconstruction of Voyager’s velocity or historical longitude.
- The local gravity field sums Newtonian attraction from the Sun, all eight planets and the three represented moons at the encounter’s fixed date, subtracting the acceleration of the local frame. Earth, Jupiter and Saturn also have an axial flattening term (J₂). Powered manoeuvres, active braking and play-area limits remain **exploration aids**. This is not a precision reconstruction of Voyager’s historical orbit: positions of perturbing bodies are held fixed locally; higher gravity harmonics, drag and relativity are not modelled.
- Historical encounter positions use bundled JPL ephemerides. Long passages compress time; they are not high-speed engine boosts. NASA confirmed the one-light-day crossing on 18 November 2026 at 10:16 UTC. The endpoint uses the bundled trajectory; the radio experiment holds the separation fixed.
- Earth uses a 16K GPU-compressed overview on supported hardware (8K compressed mip or smaller-device image fallback) and camera-local patches from a 64K atlas built from NASA’s 500 m Blue Marble sources. Only four detailed tiles form the active patch; decoded tiles have a bounded cache. Moon imagery uses up to a 16K source; Io retains an 11,444 × 5,722 georeferenced mosaic. Other worlds retain their credited spacecraft mosaics. High picture quality draws clouds at the same resolution as the worlds during both still viewing and movement. Real image resolution sets the detail limit; arbitrary magnification cannot reveal unrecorded detail.
- The diffuse Milky Way remains distant. Catalogue stars with reliable parallaxes shift slightly with the probe’s position; eyes take time to adapt when you turn from a sunlit limb into darkness.
- Clouds and atmospheres are reconstructions. Close to the night side, lights resolve from a 57,600-pixel-wide layer built from the 2016 VIIRS composite; it can show settlement patterns, not individual buildings. Earth’s clouds drift relative to its cities; cloud cover dims the city lights and can scatter some light upward. Wind and airglow are illustrative, not weather at launch. Titan has a solid surface hidden by its haze in visible light. At the Titan encounter, **K → Titan camera band** switches to a 938 nm near-infrared surface reconstruction from later Cassini observations, not an instrument Voyager carried. Its pole follows the JPL/IAU orientation; a roughly 350 km detached haze layer and darker northern hemisphere approximate Voyager-era observations. Maps combine observations from several missions and dates. Earth clouds include a bounded approximation to successive scattering orders. Jupiter and Saturn have reconstructed upper cloud depth, self-shadow and multiple-scattering reflectance; cloud structure follows the source imagery; unresolved detail is not filled with random grain. The launch film is archival footage; the orbital departure and later external cameras are simulated.
- Music accompanies the experience. Labelled radio and plasma recordings are historical instrument data.

Sources: [asset credits](docs/CREDITS.md). Development: [architecture](docs/ARCHITECTURE.md), [release checks](docs/DEVELOPMENT.md), [historical issue ledger](docs/REPAIR-STATUS.md).

## Editing

For a route change, start with `VOYAGE_STOPS` in [the mission catalogue](src/mission.js). It orders the seven stops used by flight and the atlas. Change a stop’s playable entry position or horizon framing in [encounter arrival](src/encounter-arrival.js). `node --test tests/voyage-route.test.mjs` checks the order, optional-study exits and dated captions.

Editable JavaScript, bundled Three.js and local assets; no build step or application dependencies. `npm test` runs the included unit checks. Browser checks are development tools and require Playwright separately.
