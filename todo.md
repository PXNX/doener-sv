# Todo

Perf/UX batch pushed to `main` (`ed89c68..160cae7`). Remaining open items:

- [ ] Verify `drizzle/0003_trigram_search_indexes.sql` is applied on the production database (it is unjournaled and not in the Drizzle schema)
- [ ] Optional perf: image derivatives/`srcset` at upload
- [ ] Optional perf: per-locale i18n chunks
- [ ] Optional perf: review-wizard step unmounting (skipped earlier as risky)
- [ ] Optional perf: pagination for unbounded my-* lists
- [ ] Known flakes: `achievement-toast.spec.ts` and `map.spec.ts` can time out on a cold dev server (`layout`/`favorites` too, now mitigated by the 60s e2e timeout)
