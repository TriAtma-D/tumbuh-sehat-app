# Agent Notes

## Versioning rule (from the owner)
When asked to build/release a new APK version, ALWAYS keep the previous version's
APK file in the project root. Never delete old `Tumbuh-vX.Y.Z-debug.apk` files
when cutting a new release.

## Jev / TypeSafe as the standing judgment layer (owner rule)
For every decision, test, and confidence check on this project, route through
Jev (TypeSafe, `jev-latest`) where a judgment is involved. Follow the
typesafe-ai skill (`~/.pi/skills/typesafe-ai/SKILL.md`):

- **Split of labor:** Jev makes judgments (visible, correct, wrong, risky, which option). Code makes decisions (thresholds, arithmetic, dates, exact lookups). Never ask Jev to compute what code can compute exactly.
- **Confidence is not the gate.** Gate on the right statistic (Noul thresholds, Box + geometry, probability distributions), not on `confidence` alone.
- **Noul thresholds:** 0.7 = yes, 0.3 = no, between = unsettled — give it its own row in the decision table.
- **Bundle questions:** one request per shared state; ask speculatively; each question is one atomic judgment.
- **Live API testing:** API key from `TYPESAFE_API_KEY` env only — never commit it, never put it in client code. Keep exact request payloads so results can be rerun.
- **Wrong-looking answers:** check payload → state → options → scope → wording, then the jaggedness page (https://docs.typesafe.ai/go/jaggedness.md). Known weak spots: numeric precision, small-object spatial relations, counting, date arithmetic — route those to code.
- **No prompt gymnastics:** fix wording by making definitions clearer or improving state; never tune text to force a specific answer. Log any ungated Jev signal as a `shortcut:` comment with the reason.
- Live docs are the source of truth: https://docs.typesafe.ai/llms.txt

## Session memory
Read `CHANGELOG.md` at the start of every session to recover the last
checkpoint. Update it at the end of every session and every version bump:
log what changed, the tech stack state, and the next loose ends.
