# The World in One Day — Thursday 3 December 2026

Entry for the make.fun bounty **“Sum up 3 December's world news in one image”**
(`news-image-20261203`, $100, 50 paid places).

`main.ts` (Node 22, standard library only, no network) draws one 1024×1024
front-page image — masthead, lead story, six more stories and an “Also
today” strip — and writes it to `/output/entry.png`. The news was gathered
on 3 December 2026 from Reuters, AP, BBC, Al Jazeera and Xinhua and is
embedded in the program, because the program runs offline in the grader.
Text is rendered with a hand-built 5×7 pixel font, so every letter is
exactly as written: no garbled text, no invented facts.

Stories covered: Russian strikes on Ukraine (lead); Houthi missile debris
over Riyadh; Kim Jong Un's state visit to China; the UAE quitting the Sudan
peace Quad; the US Senate passing the second Epstein files bill; the LNG
carrier MT Glasgow hit in the Strait of Hormuz; Bennett rejecting a
Joint List-backed government in Israel; plus Rubio's warning at NATO,
Nvidia on Capitol Hill and Senegal vs TikTok.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

The output is deterministic: two runs write byte-identical PNGs
(18,008 bytes, 1024×1024, under the 1 MiB cap).

## License

MIT — see `LICENSE`.
