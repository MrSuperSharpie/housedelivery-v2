# Solace · House Delivery

Open **artifacts/solace-phase5/refined/Solace-Phase-5.html** in a WebGL 2 browser. The silent presentation runs for **64 seconds**. Everything it needs is embedded in the file.

Choose **Explore the Home** to start. Pause and resume with the same button. The Advantage shortcut on larger screens starts at the structural frame. The slider selects one of six architectural views. Drag or use the arrow keys to rotate, and pinch, scroll or use the plus and minus keys to zoom. Reset returns to the opening photo. Replay starts the full presentation again. There is no loop.

## The film

| Seconds | Presentation |
| --- | --- |
| 0–4 | Original exterior, 1.5% push-in and opening line |
| 4–8.5 | Two-second dissolve, short front elevation hold and return to the architectural view |
| 8.5–26.5 | Exterior, envelope, room studies, equipment and structural framing |
| 26.5–36.5 | Finalized design, parallel preparation, manufacturing and coordinated inclusions |
| 36.5–42 | The frame meets the prepared foundation. Deliveries are staggered as the three views converge |
| 42–46 | Reassembly and the coordinated home message |
| 46–53.05 | Two-second hold, front alignment and 1.8-second dissolve |
| 53.05–60.5 | 2.5% photographic push-in. We Deliver It All. reaches full opacity at 54.5 seconds, holds for 4.5 seconds and fades over 1.25 seconds |
| 60.5–64 | Transparent House Delivery logo and Architecture Delivered. The interactive viewer holds here |

The new opening and longer pathway sequence add six seconds to the previous film. The existing architectural timings remain intact. The WebP provided locally is 1080 × 607. Larger displays and the 4K master use the website’s 1992 × 1120 PNG of the same composition. The viewer selects the source once for both reveals. Neither asset was redrawn or resampled on disk. Portrait layouts use a neutral surround to retain the full façade. The reference and the model differ slightly in roofline, openings and landscaping. The camera uses a level lens and vertical shift. Reduced motion skips the photographic push-ins.

The timing illustrates coordination. It does not specify a construction schedule. Local construction teams prepare the site and foundation. Framing is erected after foundation readiness and delivery. Inclusions are coordinated in sequence. Illustrative housing package. Final inclusions, delivery schedules and site responsibilities are project-specific. Appliances are selected separately.

## Motion review

The previous camera fitted the projected bounds of moving groups on every frame. As furniture, walls and services changed visibility and position, different corners took over the fit and changed the lens offset. This caused the whole house to change direction briefly. Reassembly showed the same problem.

The viewer now fits settled compositions once per layout. Shape-preserving cubic interpolation connects the orbit, distance and projected foundation position. Manual exploration keeps its own live fit. The same master clock controls geometry, text, camera and export. Shader and image preparation finish before the controls are enabled. While the house stands still, the viewer reuses the rendered scene and shadow map. The real-time clock advances by at most one 24 fps film frame per browser refresh, so a heavily loaded machine may take longer than 64 seconds. The exported films are exactly 64 seconds.

The table compares the largest movement per frame of the same fixed world point on a 1280 × 720 recording at 24 frames per second. These figures describe camera movement, not the movement of individual parts.

| Stage | Previous film time | Refined film time | Previous peak | Refined peak |
| --- | --- | --- | --- | --- |
| Kitchen and bathroom | 12–16 s | 16.5–20.5 s | 7.06 px | 1.07 px |
| Appliances | 16–19 s | 20.5–23.5 s | 2.76 px | 1.56 px |
| Reassembly | 36–40 s | 42–46 s | 26.98 px | 4.31 px |

The motion report covers four viewport sizes and clock sampling at 24, 60 and 120 Hz. The camera CSV includes the quaternion, position, vertical field of view, projected origin and kitchen group transform. The real-time report gives browser animation frame intervals in milliseconds during Chrome playback. Simulation checks the trajectory across sampling rates. Actual refresh rate and graphics performance depend on the device. Mobile tests use emulation.

## Local development

From **prototypes/solace-phase5** in the extracted package, run the following.

1. Run `npm ci` to install the locked dependencies.
2. Run `npm run build` to generate the standalone HTML.
3. Run `npm start` and open [the local viewer](http://127.0.0.1:4183/experiences/solace).
4. In another terminal in the same directory, run `npm test` for the browser, motion, responsive and offline checks.
5. Run `npm run export` to render both MP4 sizes, the GLBs and 4K stills. This requires Chrome with WebGL 2 and H.264 WebCodecs, plus FFmpeg with libx264. The optional FFmpeg package covers Intel macOS. Other systems use FFmpeg on PATH.

The working source uses **timing.js** for the narrative and master clock, **viewer.js** and **path.js** for playback and camera paths, **reveal.js** for the opening and closing, and **delivery.js** and **logistics.js** for the parallel sequence. The GLBs are the original architectural poses and require EXT_mesh_gpu_instancing support. The interactive sequence and cinematic branding live in the HTML and films.

The previous 58-second Phase 5 version is preserved on the local checkpoint branch. Its old video concatenation utility is specific to that version and is excluded from this package. The refined export renders every frame from the new timeline.
