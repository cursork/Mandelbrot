# Mandelbrot × EWC — end-to-end tests

Playwright e2e tests for the Mandelbrot Set Explorer running under **EWC**
(`ewc` + `ewc-client`), modelled on `ewc-client/e2e/demo`.

The app in `../source` is the original Brian Becker Mandelbrot with a **single
mechanical change** — native GUI system functions swapped to EWC covers
(`⎕WC→eWC`, `⎕WS→eWS`, `⎕WG→eWG`, `⎕WN→eWN`, `⎕NQ→eNQ`, `⎕EX→eEX`, `⎕DQ→eDQ`),
**arguments untouched** — plus two *added* harness files (`boot.aplf`,
`Initialise.aplf`, required by EWC's Browser-mode connect model). No app logic
is changed. Feeding EWC the app's exact `⎕WC` calls is how the gaps between
`⎕WC` and EWC are found; the gap log lives in `MANDELBROT-EWC-PORT.md`.

## Run

Requires `gritt` + Dyalog on PATH, the `ewc` source, and a built `ewc-client`
(`dist/`, referenced by `boot.aplf`'s `JSClientFolder`).

```bash
cd e2e
npm install                    # once (@playwright/test; browsers shared from cache)
npm test                       # starts the EWC backend, runs specs, tears down
EWC_SRC=/path/to/ewc npm test  # override the ewc source
```

## Layout

- `run.sh` — starts the EWC backend (`gritt` links `ewc` + `../source`, runs
  `mb.boot`), waits for `:22322`, runs `playwright test`, tears down.
- `tests/control-panel.spec.ts` — asserts the parts the mechanical port already
  renders correctly (form, buttons, radio groups, zoom combo, coord edits).
- `tests/gaps.spec.ts` — known EWC gaps as **expected failures** (`test.fail`):
  `colorbutton`, the speed `trackbar`, and the fractal canvas (blocked by the
  DIRECT-mode read `NONCE`). When EWC closes a gap, its test unexpectedly passes
  — Playwright flags it, and the `test.fail()` should be removed.
