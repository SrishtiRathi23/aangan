# Accessibility

Target: WCAG 2.2 AA. Many users are older family members, so body text is 17 px and every control is at least 44 × 44 px.

## What is built in

| Need               | How                                                                                                                                                                                                                                       | Where                                                            |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Structure          | Skip link, `header` / `nav` / `main` / `footer`, one `h1` per page, nav links with `aria-current="page"`                                                                                                                                  | `src/routes/+layout.svelte`, `src/lib/components/SiteNav.svelte` |
| Floor plan         | Each room is a real `<button>`; its name is the visible text ("Bedroom 1 65 was 886") and `aria-describedby` adds "About 65 micrograms of PM2.5 per cubic metre, Moderate." A visually hidden table repeats every room's numbers          | `FloorPlan.svelte`, `RoomTable.svelte`                           |
| Colour never alone | Every room shows its number; the legend names each band with its range; text colour flips on the two darkest fills to keep ≥ 4.5:1                                                                                                        | `tokens.css`, `base.css` (`.band-*`)                             |
| Room sheet         | Not a modal, so no focus trap: opening moves focus to the sheet heading; Close returns focus to the room button                                                                                                                           | `RoomSheet.svelte`, `home/+page.svelte`                          |
| Live updates       | Ticking a fix announces "Kitchen now about 166 micrograms" once (`aria-live="polite"`); Poocho's streamed answer is announced once when complete, not per token                                                                           | `home/+page.svelte`, `poocho/+page.svelte`                       |
| Forms              | Visible labels, fieldsets with legends for radio groups, hints and errors linked with `aria-describedby`, error summary with `role="alert"`; the place search follows the ARIA combobox/listbox pattern with arrow keys, Enter and Escape | `setup/+page.svelte`, `PlaceSearch.svelte`, `Stepper.svelte`     |
| Day meter          | SVG with `role="img"` labelled by a one-sentence summary ("ranges from 90 to 246 µg/m³; cleanest at 2 pm")                                                                                                                                | `Meter.svelte`                                                   |
| Hindi              | Every UI string exists in `src/lib/i18n/hi.ts` (typed, so a missing key fails `npm run check`); `<html lang>` switches; Devanagari font; the language link works without JavaScript                                                       | `i18n/`, `LangSwitch.svelte`, `hooks.server.ts`                  |
| Icons              | Ten 1.5 px line icons, always next to visible text and hidden from assistive technology (`aria-hidden`, not focusable)                                                                                                                    | `Icon.svelte`, `src/lib/ui/icons.ts`                             |
| Focus              | 3 px ink outline with a 2 px white halo on every focusable element                                                                                                                                                                        | `base.css`                                                       |
| Motion             | Only the room colour cross-fades (150 ms); off under `prefers-reduced-motion`                                                                                                                                                             | `FloorPlan.svelte`, `base.css`                                   |
| Small screens      | Single column under 960 px with a bottom tab bar; works at 320 px without horizontal scroll; scroll padding keeps focused items clear of the tab bar                                                                                      | `+layout.svelte`, `SiteNav.svelte`                               |
| No JavaScript      | Today and Mohalla work fully; setup explains in a `<noscript>` note why it needs JavaScript                                                                                                                                               | `today/`, `mohalla/`, `setup/`                                   |

## Contrast (measured from the tokens)

| Pair                                | Ratio    |
| ----------------------------------- | -------- |
| `--ink` #18211F on `--bg` #F5F6F4   | ≈ 15:1   |
| `--ink-2` #4B5652 on `--bg`         | ≥ 7:1    |
| `--accent` #9C3D22 on white         | ≥ 6:1    |
| Ink on the Poor fill #D4876A        | ≈ 5.8:1  |
| White on the Very Poor fill #A8492C | ≈ 5.7:1  |
| White on the Severe fill #6E2414    | ≈ 10.9:1 |

## How it was tested

- **axe-core (automated, every build):** `tests/e2e/a11y.spec.ts` runs axe with the WCAG 2.0/2.1/2.2 A and AA rule sets on Setup, Today, Home, Swaps, Mohalla, Poocho and How we estimate, on Home with the room sheet open, and on Today in Hindi, on desktop Chrome and a Pixel 5 viewport. Result: 0 violations.
- **Keyboard (automated):** the same file checks that the skip link is the first Tab stop and that a room can be opened with Enter, moving focus to the sheet heading.
- **Lighthouse (mobile, live site, 29 Nov 2026):** Accessibility 100 on Today, Mohalla and How we estimate.
- **Component tests:** `src/lib/components/components.dom.test.ts` checks room button names and descriptions, the sheet's checkboxes, the meter's text summary, the step indicator and the stepper's labelled buttons.
- **Not yet done:** a manual pass with NVDA and TalkBack. Until then, screen-reader support rests on the automated checks above.
