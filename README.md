# Cosmos

**Deep Space Odyssey: Piloting a Probe Across the Cosmos**  
Information Technology Club × Astronomy Club

An English and Simplified Chinese exploration experience following Voyager 1 from launch to one light-day, with a future outlook. Fly around the worlds, discover their appearance from different positions, and continue the voyage whenever you are ready.

The sky is mostly dark. Individual catalogue stars stand out; the Milky Way is a faint band of unresolved starlight in its actual sky direction, not a nearby cloud to fly towards. It stays fixed when the probe translates, and loses contrast near bright bodies. This is a display approximation, not Voyager camera footage.

## Play

On macOS, double-click **Start Cosmos.command**. On Windows with Python installed, double-click **Start Cosmos.bat**. The launcher opens Google Chrome if installed, otherwise your default browser. It does not change your system browser. Saves and photographs stay in the browser profile that created them; to use a different profile or browser, open the printed address there. Keep the launcher window open. Opening the launcher again reuses the running copy so the same browser save remains available. If another application occupies the port, Cosmos uses a free one.

From a terminal, `python3 server.py --open` does the same. For a server without opening a browser, run `npm start`, then open **http://127.0.0.1:4173**. WebGL 2 and hardware acceleration are required. All game assets are local, so the launcher works without internet access. Opening `index.html` directly is unsupported by browser module security.

Use **简体中文 / English** on the title screen or **Pause → Settings → Language** during flight. The first visit follows the browser language; later visits use your choice. Switching does not restart the voyage. Archive recordings retain their original audio and labels.

## The voyage

The opening screen is a hands-on spacecraft study. You can inspect the model while the flight data loads. Drag the NASA Voyager model to rotate it, or focus it and use the arrow keys. Scroll or use + / − to zoom; Home resets the view. Select the antenna, cameras, power generators or magnetometer boom for a closer look. **Continue voyage** restores your flight directly.

**Begin voyage** opens with NASA’s archival launch film, followed by a short reconstructed departure from Earth. Flight starts in third person; C switches to first person and back without changing the probe’s motion. Captions sit below the film. The controls then pass to you. On the first approach to Earth, build momentum, release thrust to coast, and brake while you frame the thin blue rim. The guide reads your inward motion; you can steer away or fly onward at any time.

The main route is **Earth → Jupiter → Titan → Saturn → Pale Blue Dot → interstellar space → one light-day → future outlook**. Each stop opens with a nearby horizon and a concrete phenomenon to explore. Discoveries respond to what you see, in any order: hold a revealing view briefly to receive its explanation and a journal note. After reading time, the next suggestion prioritizes something you have not yet seen; X can advance sooner. P photographs any view. The bearing points towards a suggested viewpoint or selected world, including when it is outside the view. These are optional directions; departure is always available.

Approach Earth’s horizon, follow city lights across its night side (a 2016 satellite composite, not 1977 footage), find Jupiter’s Great Red Spot, circle Titan’s haze, cross Saturn’s ring plane and explore its polar jet. Guidance changes as you turn, approach and look at the world. World labels use just the name; the HUD gives diameter and altitude. The first controls appear gradually. Science captions explain the view you reached, and historical recordings open only when requested. The later chapters include Voyager’s historical Earth photograph and instrument recordings. **Explore** offers the solar-system chart and optional nearby worlds such as the Moon and Io.

**Continue to…** begins a ten-second, time-compressed 3D passage with a short mission note. Leave the current view, cross the intervening years and distance, and arrive beside the next world; N skips the passage. Optional transfers to the Moon and Io use a seven-second continuous curved flight at the same encounter date. Dates identify historical milestones and the passage between them. Local exploration does not advance an invented mission calendar.

In **Pause → Settings → Picture**, set **Passage camera** to **Steady** for a fixed Earth view after the launch film and a chart during transfers. **Follow system** uses this presentation when reduced motion is enabled. Manual flight and image quality stay the same.

During fieldwork the meter counts time spent on the feature. A brief correction holds the meter until you find the same view again; a finished note goes straight to the Journal. Follow the Moon’s terminator to see long crater shadows, or frame Earth just clear of the lunar limb from either side. At Saturn the ring-opening angle changes as you fly. **G** hides the guide for an unobstructed flight.

In the Pale Blue Dot archive, try finding Earth before choosing **Mark Earth**. At one light-day, **X** opens a radio experiment: transmit, then scrub the 48-hour clock or jump to each reception. The experiment models an immediate reply at fixed separation, independently of the flight clock. **N** opens the closing poem, *Still travelling*. Its seven verses rise through real launch footage, the blue-filter Jupiter approach, Saturn’s departing crescent, the Pale Blue Dot and plasma-wave observations. Left/right step through verses; pause, replay or jump to the open final question. Steady passages (including system reduced motion) start with a stationary verse. Escape returns to the same flight. By default the poem plays a local excerpt of the Voyager Golden Record’s spoken greetings from Earth, at their original pace and with no background score. No download or file selection is needed during play. **Local audio…** optionally plays a file from your device for this session only; **Use Golden Record** restores the archive without restarting the poem.

Beyond Saturn the instrument beside the sky changes at each stop. Find Earth in the archived plate, compare the two recorded plasma-wave bands, and run a 48-hour radio round trip. Use **X** to investigate and **N** to leave without completing a task; **G** hides the instrument for a clear view. The heliopause itself is not painted onto the sky.

**Surface distance ruler:** On arrival at Jupiter or Saturn with guidance on, a bracket briefly appears just below the centre of the view. Press **Z** (fine control) or follow the current world with **L** to see it again. It measures the straight-line span between the two sightlines on the reference globe, not your altitude or the distance along its surface. Giant-world spans also show Earth diameters. On Saturn’s rings it measures the ring plane; pointing at sky or placing one end on the rings and the other on the globe hides the ruler.

## Controls

Esc or controller B returns one menu level. If you opened a tool directly from flight, it returns you to flight; if you opened it from Pause, the ship stays paused.

| Action | Keyboard / mouse | Xbox standard mapping |
|---|---|---|
| Approach / retreat | W / S | RT / LT |
| Thrust sideways while looking at a world | A / D | Left stick sideways |
| Move above / below it | R / F | Left stick vertically |
| Look / steer | Mouse / arrow keys | Right stick |
| Roll | Q / E | LB / RB |
| Brake against current drift | Hold Space | Hold B |
| Fast-forward unpowered coasting near a world | Hold Y | Hold D-pad ↓ |
| Faster assisted flight | Hold Shift | Hold LB + RB |
| Record / advance a discovery or open its recording | X | X |
| First / third person; camera menu | C / K | Y / pause menu |
| Follow / release a world | L or its bearing | Pause → Camera |
| Photograph | P | Left-stick click |
| Magnification | Scroll | D-pad left / right |
| Continue the main voyage | N or Continue button | D-pad up |
| Explore / journal | M / J | View / pause menu |
| Flight review / recent photograph | U / O | Pause menu / journal |
| Pause / controls | Escape / ? | Menu |
| Menu navigation | Tab or arrows; Enter; Esc | Left stick; A; B |

Move the mouse over the flight view to steer without holding a button. Click the flight view once only if you want unlimited turning with the pointer locked. Escape releases it and pauses; resuming does not capture it again. On the lunar night side the ground can be black: use the limb against the stars and the HUD altitude for orientation.

Giant worlds take longer to circle than smaller ones: assisted cruise scales sublinearly with radius. Shift provides faster travel. Thrust and Shift acceleration rise progressively; steering preserves mouse travel across frame rates. Thrust builds momentum. Release movement controls to coast under local gravity; hold Space to reduce current drift regardless of camera direction. Turning releases subject following; **L** restores it. Following points the camera only; A/D applies sideways thrust, not a fixed-radius orbit. Guidance identifies a useful A/D or R/F orbit direction, or W/S when the remaining adjustment is distance. Moving the mouse releases following. Close-pass boundaries keep the flyby within useful imagery coverage: approaching them slows inward movement while sideways and outward control remain available. These boundaries are exploration limits above the worlds, not physical surfaces.

Photographs are stored in this browser’s Journal, where you can view, export or remove them. Continue restores the current local flight or passage. Browsing the title menus leaves your checkpoint untouched. Starting a replacement voyage from the title asks for confirmation; photographs and settings remain. Settings retain sound, picture and control choices.

## Scientific and visual scope

- World sizes, distances, sunlight and angular sizes retain physical scales. Chart symbols and navigation markers are labelled interface aids.
- Release thrust and the probe coasts under gravity, not an orbit animation. Each fresh close encounter starts with a tangential, approximately circular exploration velocity; **Continue** preserves a saved flight’s velocity. Hold **Y** (controller: **D-pad ↓**) with thrust released near a planet or moon to watch free flight at 120× local time. Release Y, steer, thrust or brake to return to normal time; near a play-area limit the clock automatically returns to normal. This accelerates encounter time, not gravity or the historical mission date. Brake to rest and release to fall; changing tangential speed can produce an ellipse or an escape. **I** shows the local acceleration and a release-from-rest calculation; **M** shows an unpowered forecast on the encounter chart.
- **Settings → Picture → Planet rotation:** ordinary flight presents surfaces at **24×** their reference rotation rates (including the Moon and Io). Choose **Reference periods · 1×** for the natural pace. Holding Y changes both the flight and rotation clocks to 120×, not 24 × 120. Rotation does not change gravity, pilot speed, weather drift, or milestone dates. This display rate is a design choice, not a reconstruction of Voyager’s velocity or historical longitude.
- The local gravity field sums Newtonian attraction from the Sun, all eight planets and the three represented moons at the encounter’s fixed date, subtracting the acceleration of the local frame. Earth, Jupiter and Saturn also have an axial flattening term (J₂). Powered manoeuvres, active braking and play-area limits remain **exploration aids**. This is not a precision reconstruction of Voyager’s historical orbit: positions of perturbing bodies are held fixed locally; higher gravity harmonics, drag and relativity are not modelled.
- Historical encounter positions use bundled JPL ephemerides. Long passages compress time; they are not high-speed engine boosts. The light-day endpoint is NASA’s published prediction for 18 November 2026, identified as predicted.
- Earth uses a 16K GPU-compressed overview on supported hardware (8K compressed mip or smaller-device image fallback) and camera-local patches from a 64K atlas built from NASA’s 500 m Blue Marble sources. Only four detailed tiles form the active patch; decoded tiles have a bounded cache. Moon imagery uses up to a 16K source; Io retains an 11,444 × 5,722 georeferenced mosaic. Other worlds retain their credited spacecraft mosaics. High picture quality draws clouds at the same resolution as the worlds during both still viewing and movement. Real image resolution sets the detail limit; arbitrary magnification cannot reveal unrecorded detail.
- The diffuse Milky Way remains distant. Catalogue stars with reliable parallaxes shift slightly with the probe’s position; eyes take time to adapt when you turn from a sunlit limb into darkness.
- Clouds and atmospheres are reconstructions. Close to the night side, lights resolve from a 57,600-pixel-wide layer built from the 2016 VIIRS composite; it can show settlement patterns, not individual buildings. Earth’s clouds drift relative to its cities; cloud cover dims the city lights and can scatter some light upward. Wind and airglow are illustrative, not weather at launch. Titan has a solid surface hidden by its haze in visible light. At the Titan encounter, **K → Titan camera band** switches to a 938 nm near-infrared surface reconstruction from later Cassini observations, not an instrument Voyager carried. Its pole follows the JPL/IAU orientation; a roughly 350 km detached haze layer and darker northern hemisphere approximate Voyager-era observations. Maps combine observations from several missions and dates. Earth clouds include a bounded approximation to successive scattering orders. Jupiter and Saturn have reconstructed upper cloud depth, self-shadow and multiple-scattering reflectance; cloud structure follows the source imagery; unresolved detail is not filled with random grain. The launch film is archival footage; the orbital departure and later external cameras are simulated.
- Music accompanies the experience. Labelled radio and plasma recordings are historical instrument data.

Sources: [asset credits](docs/CREDITS.md). Development: [architecture](docs/ARCHITECTURE.md), [current verification](docs/REPAIR-STATUS.md).

## Editing

Editable JavaScript, bundled Three.js and local assets; no build step or application dependencies. `npm test` runs the included unit checks. Browser checks are development tools and require Playwright separately.
