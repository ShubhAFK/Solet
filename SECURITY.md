# Security Policy

## Credential & Secret Handling

- **Zero hardcoded secrets**: API keys, tokens, and project credentials must never be committed to source files, test scripts, or documentation.
- **Server-only inference boundary**: `GEMINI_API_KEY` is read exclusively inside server-side Next.js route handlers (`src/app/api/reason/route.ts`) and transmitted via the `x-goog-api-key` HTTP header rather than query parameters. Never expose it with a `NEXT_PUBLIC_` prefix.
- **Environment templates**: Use `.env.example` strictly for placeholder keys. Local credentials belong in `.env.local`, which is ignored by `.gitignore`.
- **Auth redirect hardening**: `src/app/auth/callback/route.ts` validates relative paths on the `next` query parameter to prevent open-redirect vulnerabilities.

## Incident Response (Exposed Credentials)

If a secret is ever committed to a repository:

1. **Revoke immediately** in the issuing provider console (Google Cloud / AI Studio, Supabase, etc.).
2. **Replace with environment variables** (`process.env.*`) and rotate the credential in local `.env.local` and deployment platform settings (e.g., Netlify/Vercel environment variables).
3. **Audit git history** (`git log --all -S "<prefix>"`) and, if necessary, rewrite history with `git filter-repo` before force-pushing.
4. **Resolve the alert** in GitHub Security → Secret Scanning once the leaked key has been revoked.

## Reporting a Vulnerability

Please open a private security advisory in GitHub (`Security` → `Advisories` → `Report a vulnerability`) rather than filing a public issue for security-sensitive bugs.
