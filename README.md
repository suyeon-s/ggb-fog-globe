# Golden Gate Fog Globe

I kept running into this [Golden Gate Bridge fog globe](https://store.parksconservancy.org/products/fog-globe-golden-gate-bridge) while walking around San Francisco. Every time, I wondered if I should spend $45 on it, so I made a digital one.

It's still a work in progress, but I put it online anyway. Open it on your phone and give it a shake to swirl the flakes.

Fully vibe-coded.

Three.js/WebGL interactive fog globe. The Golden Gate Bridge, headlands, glass shell, and shallow sculpted sea base are rendered in 3D. Dense silver microflakes create the fog appearance without a separate smoke overlay. There is no moving waterball layer.

Live site: https://suyeon-s.github.io/ggb-snow-globe/

## Local development

Run from this directory:

```sh
python3 -m http.server 4173 --bind 0.0.0.0
```

Open `http://localhost:4173/` on the same computer. Drag vertically with a mouse to simulate flipping the phone upside down and back, or horizontally to tilt and swirl the flakes. The glass globe and bridge stay fixed on screen; only the flakes respond to gravity, sideways jolts, and rotation. The flakes collect quickly while upside down, scatter when returned upright, then settle slowly. On phones that require motion permission, hold the phone upright and tap **Allow** to open the browser's permission prompt. The app calibrates the sensor's gravity sign from the phone orientation. Other phones start the sensor automatically.

Browsers generally require a secure context for motion sensors. Desktop `localhost` qualifies; a phone opening `http://<computer-LAN-IP>:4173` generally does not. A trusted local HTTPS setup is needed for phone sensor testing across the LAN.

Project preference: keep future previews on a local server. Do not publish this site to ChatGPT Sites unless the user explicitly asks.
