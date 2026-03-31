---
title: "SSRF via user-controlled logoUrl fetched server-side during PDF rendering"
date: 2026-03-31
problem_type: security_issue
component: service_object
root_cause: missing_validation
resolution_type: code_fix
severity: critical
tags:
  - ssrf
  - react-pdf
  - server-side-rendering
  - url-validation
  - cloud-metadata
symptoms:
  - "logoUrl field in business profile accepted arbitrary URLs without protocol restriction"
  - "Server-side @react-pdf/renderer Image component fetched the URL during PDF generation"
  - "Attacker could probe internal network (169.254.169.254 metadata endpoint, localhost services) via crafted logoUrl"
---

# SSRF via user-controlled logoUrl fetched server-side during PDF rendering

## Problem

The business profile `logoUrl` field accepted any URL validated only by `z.string().url()`. This URL was passed to `@react-pdf/renderer`'s `<Image src={logoUrl} />` component, which fetches the URL server-side during `renderToBuffer()`. An attacker could set `logoUrl` to `http://169.254.169.254/latest/meta-data/` or any internal HTTP endpoint, causing the server to exfiltrate cloud credentials or probe internal services.

## Symptoms

- `logoUrl` field accepted `http://`, `javascript:`, `file://` and any other scheme
- Server-side PDF generation fetched arbitrary URLs without restriction
- No error visible to the user — the PDF would simply include the fetched content or fail silently

## What Didn't Work

- Zod's `.url()` validator only checks URL syntax, not the destination. It happily accepts any scheme and any host, including private IPs and cloud metadata endpoints.

## Solution

Added a Zod `.refine()` requiring HTTPS-only:

```typescript
// Before — accepts any syntactically valid URL
logoUrl: z.string().url().nullish()

// After — restricts to HTTPS only
logoUrl: z
  .string()
  .url()
  .refine(
    (url) => url.startsWith("https://"),
    { message: "Logo URL must use HTTPS" }
  )
  .nullish()
```

## Why This Works

Internal services, cloud metadata endpoints (169.254.169.254), localhost, and private network resources expose HTTP-only endpoints — they do not have TLS certificates. Requiring HTTPS eliminates the entire class of SSRF targets. The attacker cannot point the server at `http://169.254.169.254` or `http://localhost:6379` because those fail the HTTPS prefix check before the URL ever reaches the PDF renderer.

## Prevention

- **Any user-provided URL that the server will fetch** — PDF images, email template images, webhook destinations, Open Graph scrapers, image proxies — must be validated beyond syntax. At minimum enforce HTTPS.
- **For production hardening**, also block private IP ranges (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16, 169.254.0.0/16) after DNS resolution but before the request is made.
- **Disable or limit HTTP redirects** in the fetching layer to prevent HTTPS-to-HTTP redirect attacks.
- **Consider an allowlist** of known-good image hosting domains when feasible.

## Related Issues

- CWE-918: Server-Side Request Forgery
- OWASP Top 10 2021: A10 Server-Side Request Forgery
