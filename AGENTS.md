# AGENTS.md

<!-- handoff:learnings:begin -->
## Session Learnings (auto-updated by handoff)

### Implicit Rules
- Checks: claude plugin validate . and claude plugin test .
- brain.ts is claude-code/shader language, compiled not run; at most 8 values; keep scalar math.
- scene.ts mirrors brain.ts shape; change both together. MOONS and NEURONS duplicated between mind.ts and brain.ts.
- Avoid anything flashing over 3 times a second: app freezes such shaders.

### Key Decisions
- Decision: pack two numbers into one shader value (foldsCore, agentsAge) — Reason: shader allows max 8 values and all were used; pack in hooks/mind.ts, unpack in hooks/brain.ts.
- Decision: smooth unpacked values in a 2x1 float32 shader buffer ("mind" pass) — Reason: app eases packed values through every share; same buffer detects sleep and reply afterglow, so no extra events needed.
- Decision: story (turns, folds) stored in $.state with lasts "transcript" — Reason: resume restores it and /clear resets it; validated by storyOf since transcript file is editable.
- Decision: age derives from turns + 6x compactions, never falls, unlike growth — Reason: keeps sky/age monotonic over a chat's life.
- Decision: 60 fps — Reason: user said not to worry about others; cost: validator sharpness estimate 1.56 fast GPU / 0.61 weak.

<!-- handoff:learnings:end -->
