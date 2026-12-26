# Shared calculation test cases

Both apps implement the same tip model in different languages
([`calculateTip.ts`](src/utils/calculateTip.ts) and
[`TipCalculator.swift`](targets/watch/TipCalculator.swift)).
This table is the single source of truth for what that model should produce. Any
change to the calculation must keep both implementations passing every row here,
including rows 26–37 (tax & fees).

## How the model works

- **People** is a whole number, default 1. Anything below 1 is treated as 1.
- **Tax & fees** (default 0; on the watch it only comes from a scanned receipt) is added to what's owed but is **not
  tipped on** by default: `rawTip = bill × tip%`. In the rules below, `bill` means
  `bill + tax` everywhere except that tip calculation. With tax at 0 every rule
  reads exactly as written.
- **Tip on** (default *Before tax*): *After tax* tips on everything owed instead,
  `rawTip = (bill + tax) × tip%`. With tax at 0 the two are the same.
- **Round What = Tip:** round the raw tip, then `total = bill + tip`.
- **Round What = Total:** round `bill + rawTip`, clamp to at least `bill`, then
  `tip = total − bill`.
- **Round What = Per person:** round each person's share `(bill + rawTip) / people`,
  clamp it to at least `bill / people`, then `total = share × people` (clamped to
  at least `bill`, since `(bill / people) × people` can land a hair under `bill` in
  floating point and show a `-0.00` tip) and `tip = total − bill`. Rounding applies per head, so the group total can rise by
  up to `people − 1` dollars over rounding the total once.
- **Round How:** `Exact` (no rounding; "none" in the apps), `Up` (ceiling), `Down` (floor),
  `Standard` ("nearest" in the apps).
- A **0% tip** forces `Round How` to `Exact`, regardless of the selected mode.
- **Each pays** is `total / people` rounded **up to the next cent**, so the group
  never comes up short. When the total doesn't split evenly, the group overpays
  by at most `people − 1` cents.

## Cases

Rows 1–14 predate splitting and use 1 person, so *Each pays* equals the total.

| # | Bill | Tip % | People | Round What | Round How | Expected Tip | Expected Total | Each Pays | Covers |
|---|------|-------|-------:|------------|-----------|-------------:|---------------:|----------:|--------|
| 1 | 40.00 | 20 | 1 | Tip | Exact | 8.00 | 48.00 | 48.00 | Baseline, clean division |
| 2 | 40.00 | 18 | 1 | Tip | Exact | 7.20 | 47.20 | 47.20 | Fractional tip, no rounding |
| 3 | 40.00 | 18 | 1 | Tip | Up | 8.00 | 48.00 | 48.00 | Ceiling on the tip |
| 4 | 40.00 | 18 | 1 | Tip | Down | 7.00 | 47.00 | 47.00 | Floor on the tip |
| 5 | 40.00 | 18 | 1 | Tip | Standard | 7.00 | 47.00 | 47.00 | Nearest rounds **down** (7.20 → 7) |
| 6 | 40.00 | 19 | 1 | Tip | Standard | 8.00 | 48.00 | 48.00 | Nearest rounds **up** (7.60 → 8) |
| 7 | 42.75 | 20 | 1 | Total | Exact | 8.55 | 51.30 | 51.30 | Round-total target, no rounding |
| 8 | 42.75 | 20 | 1 | Total | Up | 9.25 | 52.00 | 52.00 | Ceiling on the total, tip absorbs the difference |
| 9 | 42.75 | 20 | 1 | Total | Down | 8.25 | 51.00 | 51.00 | Floor on the total |
| 10 | 42.75 | 20 | 1 | Total | Standard | 8.25 | 51.00 | 51.00 | Nearest total (51.30 → 51) |
| 11 | 50.40 | 0 | 1 | Total | Up | 0.00 | 50.40 | 50.40 | **Guardrail:** 0% tip disables rounding — no invented tip |
| 12 | 5.90 | 1 | 1 | Total | Down | 0.00 | 5.90 | 5.90 | **Guardrail:** total clamped to bill — tip never goes negative |
| 13 | 100.00 | 0 | 1 | Tip | Up | 0.00 | 100.00 | 100.00 | 0% tip stays 0 regardless of mode |
| 14 | *(empty)* | 20 | 1 | Tip | Exact | 0.00 | 0.00 | 0.00 | Empty/zero bill parses to 0 |
| 15 | 42.75 | 20 | 3 | Total | Exact | 8.55 | 51.30 | 17.10 | Even split, no rounding |
| 16 | 42.75 | 20 | 3 | Total | Up | 9.25 | 52.00 | 17.34 | **Penny rule:** 17.333… rounds up to the cent |
| 17 | 100.00 | 18 | 3 | Tip | Exact | 18.00 | 118.00 | 39.34 | Penny rule on the tip target (39.333… → 39.34) |
| 18 | 42.75 | 20 | 3 | Per person | Up | 11.25 | 54.00 | 18.00 | Ceiling per head (17.10 → 18); tip absorbs it |
| 19 | 42.75 | 20 | 3 | Per person | Down | 8.25 | 51.00 | 17.00 | Floor per head (17.10 → 17) |
| 20 | 42.75 | 20 | 2 | Per person | Standard | 9.25 | 52.00 | 26.00 | Nearest per head (25.65 → 26) |
| 21 | 42.75 | 20 | 3 | Per person | Exact | 8.55 | 51.30 | 17.10 | Per-person target, no rounding |
| 22 | 5.90 | 1 | 2 | Per person | Down | 0.00 | 5.90 | 2.95 | **Guardrail:** share clamped to bill ÷ people (2.9795 → 2 → 2.95) |
| 23 | 50.40 | 0 | 4 | Per person | Up | 0.00 | 50.40 | 12.60 | **Guardrail:** 0% tip disables per-person rounding too |
| 24 | *(empty)* | 20 | 3 | Per person | Up | 0.00 | 0.00 | 0.00 | Empty bill splits to 0 |
| 25 | 40.00 | 20 | 0 | Tip | Exact | 8.00 | 48.00 | 48.00 | **Guardrail:** fewer than 1 person is treated as 1 |

### Tax & fees

Bill is the pre-tax subtotal. Rows 26–32 tip before tax, on the bill alone;
rows 33–37 tip after tax, on bill + tax. A scanned receipt
fills Tax with everything between its subtotal and total (tax, service charges).
The watch has no tax keypad; its tax only arrives with a receipt scanned on
the phone and sent over Watch Connectivity.

| # | Bill | Tax | Tip % | People | Round What | Round How | Expected Tip | Expected Total | Each Pays | Covers |
|---|------|-----|-------|-------:|------------|-----------|-------------:|---------------:|----------:|--------|
| 26 | 40.00 | 3.20 | 20 | 1 | Tip | Exact | 8.00 | 51.20 | 51.20 | Tip on the subtotal only; tax added after |
| 27 | 42.75 | 3.53 | 20 | 1 | Total | Up | 8.72 | 55.00 | 55.00 | Round-total includes tax (54.83 → 55) |
| 28 | 42.75 | 3.53 | 20 | 3 | Per person | Up | 10.72 | 57.00 | 19.00 | Per-head share includes tax (18.28 → 19) |
| 29 | 50.40 | 4.00 | 0 | 1 | Total | Up | 0.00 | 54.40 | 54.40 | **Guardrail:** 0% tip still disables rounding with tax |
| 30 | 5.90 | 0.50 | 1 | 1 | Total | Down | 0.00 | 6.40 | 6.40 | **Guardrail:** total clamped to bill + tax (6.459 → 6 → 6.40) |
| 31 | 100.00 | 8.25 | 18 | 3 | Tip | Exact | 18.00 | 126.25 | 42.09 | Penny rule with tax (42.083… → 42.09) |
| 32 | 5.90 | 0.50 | 1 | 2 | Per person | Down | 0.00 | 6.40 | 3.20 | **Guardrail:** share clamped to (bill + tax) ÷ people |

#### Tip on: After tax

| # | Bill | Tax | Tip % | People | Round What | Round How | Expected Tip | Expected Total | Each Pays | Covers |
|---|------|-----|-------|-------:|------------|-----------|-------------:|---------------:|----------:|--------|
| 33 | 40.00 | 3.20 | 20 | 1 | Tip | Exact | 8.64 | 51.84 | 51.84 | Tip on bill + tax (row 26 tips 8.00) |
| 34 | 42.75 | 3.53 | 20 | 1 | Total | Up | 9.72 | 56.00 | 56.00 | Round-total after tax (55.536 → 56) |
| 35 | 42.75 | 3.53 | 20 | 3 | Per person | Down | 7.72 | 54.00 | 18.00 | Floor per head after tax (18.512 → 18) |
| 36 | 100.00 | 8.25 | 18 | 3 | Tip | Exact | 19.485 | 127.735 | 42.58 | Penny rule after tax (42.578… → 42.58) |
| 37 | 40.00 | 0.00 | 20 | 1 | Tip | Exact | 8.00 | 48.00 | 48.00 | No tax: after tax matches before tax |

### Why the guardrails matter

- **Row 11** — without the 0%-disables-rounding rule, `ceil(50.40) = 51` would
  charge a $0.60 tip on a bill the user explicitly marked as 0% tip.
- **Row 12** — `floor(5.90 + 0.059) = floor(5.959) = 5`, which is *below* the bill.
  The raw `tip = 5 − 5.90 = −0.90` is negative, so the model clamps the total up to
  the bill and reports a $0.00 tip instead.

- **Row 22** — `floor((5.90 + 0.059) / 2) = floor(2.9795) = 2`, below each
  person's 2.95 share of the bill. Same rule as row 12, applied per head.
- **Row 25** — dividing by 0 people would give `Infinity`/`NaN`. The UI can't
  produce 0, but the model shouldn't depend on that.

## A note on floating point

Values like `40 × 0.18` are not exactly representable in binary floating point
(you may see `7.200000000000001`). The rounding modes (`ceil`/`floor`/`round`)
absorb this for rows 3–10, but exact-value rows (2, 7) and any direct equality
check should compare within a small epsilon (e.g. `1e-9`) or after rounding to
cents, not with strict `==`.

*Each pays* rounds up to the cent, which magnifies this: `2.95 × 100` is
`295.00000000000006`, and a naive `ceil` turns that into 2.96 (row 22). Subtract a
tiny epsilon before the ceiling, or work in integer cents.
