# Place field SSR hydration

- Reproduced on localhost:8081 home at mobile width: React reported different `aria-controls` IDs (`place-options-_R_...`) between SSR and hydration. Stack surfaced TextField/TextInput, but the value originated from PlaceSearchField's useId under differing router trees.
- PlaceSearchField now derives the listbox/option identity from an explicit input nativeID when provided, retaining useId fallback for generic callers. Home destination uses `ymo-home-destination`; edit-journey pickup/destination use separate `ymo-edit-pickup` / `ymo-edit-destination` IDs. All current app call sites supply deterministic identities.
- No hydration-warning suppression, delayed client-only rendering or autocomplete/GPS behavior changes.
- Regression test in `tests/gps-place-confirmation.test.cjs` simulates differing server/client React IDs and verifies equal combobox relationships plus distinct editor field IDs. Existing GPS confirmation/stale-result tests remain green.
- Verified cache-bypassing home reload at mobile and desktop widths: no console warnings/errors, expected input ID and aria-controls, no horizontal overflow. Typecheck, scoped ESLint and 3 focused tests passed.
