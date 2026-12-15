# Mandelbrot × EWC — end-to-end tests

Playwright e2e tests for the Mandelbrot Set Explorer running under **EWC**
(`ewc` + `ewc-client`), modelled on `ewc-client/e2e/demo`.

The app in `../source` is the original Brian Becker Mandelbrot with a **single
mechanical change** — native GUI system functions swapped to EWC covers
(`⎕WC→eWC`, `⎕WS→eWS`, `⎕WG→eWG`, `⎕WN→eWN`, `⎕NQ→eNQ`, `⎕EX→eEX`, `⎕DQ→eDQ`),
**arguments untouched** — plus two *added* harness files (`boot.aplf`,
`Initialise.aplf`, required by EWC's Browser-mode connect model). No app logic
is changed. Feeding EWC the app's exact `⎕WC` calls is how the gaps between
`⎕WC` and EWC are found.

## Run

Requires `gritt` + Dyalog on PATH and the `ewc` monorepo (single tree:
`EWC/` APL source + `client/`). Build the client first — `yarn build` at the
monorepo root produces `client/dist/`, referenced by `boot.aplf`'s
`JSClientFolder`.

```bash
cd e2e
npm install                        # once (@playwright/test; browsers shared from cache)
npm test                           # starts the EWC backend, runs specs, tears down
EWC_SRC=/path/to/EWC npm test      # override the APL source (default: the monorepo's EWC/)
CLIENT=/path/to/client/dist/ npm test  # override the built client
```

## Layout

- `run.sh` — starts the EWC backend (`gritt` links the monorepo's `EWC/` +
  `../source`, runs `mb.boot`), waits for the port, runs `playwright test`,
  tears down.
- `tests/control-panel.spec.ts` — asserts the parts the mechanical port already
  renders correctly (form, buttons, radio groups, zoom combo, coord edits).
- `tests/gaps.spec.ts` — formerly-open EWC gaps, now plain feature assertions:
  `colorbutton`, the speed `trackbar`, and the fractal canvas.
- `tests/interact.spec.ts` — the event loop under real interaction: Draw,
  Reset, drag-select zoom, Colorize, the palette radio.
