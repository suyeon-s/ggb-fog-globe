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

Open `http://localhost:4173/` in your browser.
