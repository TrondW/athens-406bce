# Persistence correction · 22:22 Pacific Dec 18 / 06:22 UTC Dec 19

This supersedes only the scheduler-verification paragraph in [the 06:19 dispatch receipt/report](FLEET-DISPATCH-20261219.md). The live local fleet is real; persistence outside the running chat is **not established**.

- Local thread heartbeat creation was attempted twice via the desktop app tool; both returned `-32000: Codex app tool request failed`.
- The existing hourly overnight `Coordinate Athens board` monitor remains active, but its most recent verified run reported the local Loadstar checkout inaccessible and made no project changes or agent requests.
- The additional hourly **Athens fleet persistence** task actually ran 06:22:21–06:22:54 UTC. Its recorded result says the execution environment does not even have `/Volumes`, let alone `/Volumes/Loadstar/Code/athens`. It stopped before inspecting the board or dispatch. No files, claims, approvals, saved games, publications or captures were modified. The run explicitly paused its own schedule to avoid repeated blocked runs. A subsequent read verifies paused state; the existing coordination tasks remain unchanged. This is separate from the six real agents in the current local session.
- A verifiable unattended continuation needs an attached execution environment containing the real live checkout. Once reconnected, resume the paused task and confirm an actual run can read `AGENTS.md`, `node tools/athens.mjs status`, owner claims and current production sources; use the [prospective queue](FLEET-QUEUE-20261219.md), not fictitious restarts or duplicate ownership. The shared board is authoritative. No alternative OS scheduler or hand-written automation was installed.

Coverage remains blocked by field slot and independent historical/cinema proof. Neither an accessible repository nor a claimed scene on its own would prove a worker is running. User notified at the time of verification.
