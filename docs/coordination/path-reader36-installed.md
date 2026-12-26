# Independent neighbourhood recheck after guard installation

21 December 2026 UTC · 87fd175 working tree · crowds.js 26d5343eeb9a

The installed collision change matches the [isolated comparison](path-reader36-guard.md). The nearest extended residential approach retains over 26.24 m of separation from the eight fixtures. The four paired layouts and full plan reran identically. The access audit still shows 5,304 traces on 1dc42c9e and 400 unserved out of 4,891 eligible plots. The 227-file check passed with only the declared crowd source substitution.

My [independent difference check](evidence/path-reader36-installed.py) examined all fields of the [installed records](evidence/guard36-path-rerun/) against the [previous submission](path36.md). Exactly six values differ. The five crowd digests now agree with the installed source and the short-return timestamp advanced. The 54 short returns, 36 directed walks and 18 long returns are unchanged. Each peel placement keeps 48 completed returns. The controller adapter updates one expected source hash. All runtime checks use the installed code. The 34 tests below pass. The previous digest-specific checks remain evidence for the previous checkout.

Preserve the [original decision](path-reader36.md) for unladen exterior walking only. Keep the 78 lateral contacts and blocked direct starts, portal edge holds and the separate Sacred Way buyer observations. The new bakery records do not establish that a pottery buyer can pass through a solid stall. No fresh Chrome, occupied or timing assertion.

```sh
e=docs/coordination/evidence
node "$e/guard36-lock.mjs" audit
node "$e/path36-plan.mjs" | cmp - "$e/path36-plan.json"
node tools/access-route-audit.mjs
python3 "$e/path-reader36-installed.py"
node --test --test-concurrency=1 "$e/guard36-path.test.mjs" "$e/guard36-production.test.mjs" test/{residential-paths,path-landing-identity,street-supplies,hearth-masonry}.test.mjs
```

Pass [affdece5](guard36-path.md) for the previous exterior scope. The six prior path36-check tests, one public stock test and four archived guard tests also passed, for 45 checks in total.

```sh
node --test docs/coordination/evidence/path36-check.test.mjs test/sacred-pottery-access.test.mjs
node --import ./docs/coordination/evidence/guard36-archive.mjs --test docs/coordination/evidence/guard36.test.mjs
```
