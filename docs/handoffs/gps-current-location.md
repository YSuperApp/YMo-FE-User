# Current location fallback

- Cause: `useMapLocation` discarded coordinates with accuracy worse than 100m or missing accuracy. Removing the warning left these attempts with no visible result.
- Accurate coordinates still populate the address immediately. `PlaceSearchField` now receives approximate coordinates through an optional callback and opens the existing map picker at that position. Only explicit map confirmation changes the address; cancel preserves it.
- A shared 15-second deadline covers permission and position requests. Late results after unmount or manual address edits are ignored. Permission/time-out errors retain existing fallback messages.
- Focused hook/field tests cover precise/coarse results, confirmation/cancel, permission deadlines and stale responses. Included in the 56-test verification with TypeScript and scoped lint. Actual user-device GPS accuracy/permissions were not hardware-tested.
