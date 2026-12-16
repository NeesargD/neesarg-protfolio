# Neesarg Darji — Portfolio

A racing-themed, motion-rich personal resume site built in **Flutter Web**, with a
3D lap of the work in WebGL. Live at https://neesarg-darji.netlify.app.

## Design language

- **Colour:** mostly white, with black (`#141416`) for words and red (`#D9132B`) kept for
  the main action and small marks. The dark theme is the same three colours turned over.
- **Type:** Barlow Condensed ExtraBold Italic (headings) and Titillium Web (everything
  else), both under the Open Font License, bundled in `assets/fonts`.
- **Motion:** custom cubic-bezier curves (no stock easing), staggered masked
  headline reveals, fade/blur-up on scroll, magnetic buttons, an animated
  aurora backdrop, and an intro counter + curtain wipe.
- **Accessibility:** honours `prefers-reduced-motion` (skips the intro and
  collapses reveals to instant).

## Architecture

```
lib/
  core/
    data/resume_data.dart       # all copy, in one place
    theme/                      # colours, type, theme, motion curves
    utils/                      # responsive + reduced-motion helpers
  widgets/
    cursor/                     # custom cursor controller + render layer
    aurora_background.dart      # drifting radial glows
    reveal.dart / rising_text.dart / marquee.dart / magnetic.dart
    section_header.dart / section_shell.dart
  sections/                     # nav, hero, about, skills, experience, contact
  screens/                      # intro_loader, home_screen
  main.dart
```

Continuous pointer values (cursor, magnetic hover, marquee) are driven through
`ValueNotifier` + `AnimatedBuilder` rather than `setState`, so only the
transform repaints.

## The 3D world (`web/spatial`)

"Walk through it in 3D" opens a second, WebGL version of the portfolio: you step
through a giant phone onto a white circuit and drive between the stops, from the start
lights to the chequered flag.

| Place | What it shows |
| --- | --- |
| Apps | The nine App Store apps as phones you can pick up, turn and flip through |
| Crashes | 53,000 points, one per hundred of 5.3M reports. The tornado turns into a ring (the 71/29 split), then the curve of crash-free sessions, then back |
| Architecture | An illustrated tangle that becomes 26 named modules on one network layer |
| Healthcare | Five roles sharing one patient case, with a call that rings from where the doctor is |
| Skills | Five groups of skills overhead |
| Contact | The chequered flag, a driver card and ways to get in touch |

- **Controls:** scroll or swipe to travel, drag to look, W A S D to walk, 1-7 to jump,
  Esc to put a phone back. On phones, "Move to look" uses the gyroscope.
- **Headsets and AR:** "Enter VR" and "View in your room" appear only where the browser
  supports WebXR (Quest browser; Chrome on Android for AR). iPhone Safari has no WebXR.
- **Sound:** original music and effects, synthesised in `audio.js`. There are no audio files.
- **No build step:** plain ES modules plus a vendored three.js 0.187 bundle and fonts.
  `world.js` is the circuit, `car.js` the car, `exhibits.js` the work, `xr.js` headsets, `main.js` the rest.
- **Performance:** if the frame rate sags it softens the reflections, then drops them, and only then
  some resolution, so text stays sharp.
- **Content** comes from `resume_data.dart`. After editing it, run
  `dart run tool/export_spatial_data.dart` (a test fails if you forget). The numbers in the
  captions and exhibits (5.3M, 71%, 116K, 26) are written in `main.js` and `exhibits.js`.
  The curve's shape and the module names are in `work.js`.

## Run

```bash
flutter pub get
flutter run -d chrome          # dev
flutter build web              # production -> build/web
```

> On this machine Flutter is a Windows SDK; from WSL run it via
> `cmd.exe /c "flutter ..."`.

## Edit your content

Everything (headline, intro, stats, skills, experience, contact) lives in
`lib/core/data/resume_data.dart`. Change copy there; layout code never needs
touching.
