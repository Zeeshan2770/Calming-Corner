# Calming Corner

Everything for this project lives in three folders:

```
app/                   The whole app: React frontend + Supabase backend in one place.
                        This is what you deploy. All database SQL lives together under
                        app/supabase/:
                          migrations/       the 16 real migrations — applied automatically
                                            by `supabase db push`, in filename order.
                          manual-scripts/   7 optional content scripts (training modules,
                                            policy page drafts, extra emergency numbers).
                                            NOT auto-applied — run by hand in the SQL editor,
                                            only after reading manual-scripts/README.txt.
                                            Two of them need edits/review first.
                          functions/        the delete-account edge function.
                          tests/            the 89-check test suite (npm run test:db).
reports/                Final quality report and the Urdu translation review sheet.
```

There used to be a separate `1-backend-deploy-this` folder with just the Supabase
migrations and `DEPLOY.md`. It was a byte-for-byte duplicate of what's already inside
`app/supabase/`, so it's been removed — `app/` is the single source of truth for the
backend now too. The 3 optional content scripts, previously a separate root-level
folder, now live alongside the real migrations under `app/supabase/manual-scripts/`
instead of being kept in `migrations/` itself — that folder is auto-run by `db push`,
and these scripts aren't safe to run unreviewed.

## Start here

1. Read `reports/Calming-Corner_final_quality_report.md` first. It lists test results, what
   was not tested, and decisions that still need your approval (safety wording, the
   "Leave quickly" destination, Urdu review, legal review).
2. Deploy the backend: `app/DEPLOY.md` (Supabase project setup, migrations, edge
   function, first super admin).
3. Run the frontend:
   ```bash
   cd app
   npm install
   cp .env.example .env    # fill in your Supabase project URL + anon key
   npm run typecheck && npm test && npm run build
   npm run dev
   ```
4. Once the backend is live and you're ready for real content, read and run the
   scripts in `app/supabase/manual-scripts/` in order (its README explains what each
   one does and what you need to edit first).

## Status

Phases 1–10 are built and applied to `app/`. See `reports/Calming-Corner_final_quality_report.md`
for the full breakdown of what's tested, what isn't, and what's still open for your
decision (donations payment provider, under-18 policy, data retention periods,
application-level encryption for journal/safe-plan/support messages).
