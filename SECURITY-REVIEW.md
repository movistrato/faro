# Targeted Security Review

**Review date:** 2026-12-26  
**Scope:** Authentication/session handling, desktop OAuth deep links, and conversation messaging.  
**Method:** Read-only source review. This is a targeted review, not a complete audit; production configuration and live behavior were not inspected.

## Confirmed findings

| #   | Severity | Location                                                                                       | Finding                                                                                                                                                                                  | Confidence | Status                                                                             |
| --- | -------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------- |
| 1   | Medium   | [`src/app/mobile-auth-complete/page.tsx:47-48`](src/app/mobile-auth-complete/page.tsx#L47-L48) | A short-lived Clerk sign-in ticket is placed in a `myduolingo://` URL. Another installed application that handles the same custom URI scheme could receive the ticket before it expires. | 8/10       | Fixed in working tree; pending production deployment and Windows Tauri validation. |
| 2   | Medium   | [`src/actions/messages.ts:215-228`](src/actions/messages.ts#L215-L228)                         | `sendMessage` authenticates the caller but does not check that the caller is a participant in the target conversation before writing and notifying.                                      | 8/10       | Fixed in working tree; pending production deployment.                              |

## Recommended remediation

1. Replace the bearer ticket in the custom-scheme URL with a short-lived, app-bound code exchanged using a verifier (PKCE-style); use verified HTTPS app links where supported. Avoid logging or retaining callback URLs containing credentials.
2. Before inserting a message or notifying participants, verify that the authenticated user belongs to the requested conversation. Apply the same authorization invariant to related write operations.

## Remediation and limitations

The desktop handoff now encrypts the Clerk ticket server-side and binds redemption
to a PKCE verifier held by the Tauri WebView; the custom URI carries only the
encrypted code. `sendMessage` now checks conversation participation before
inserting. Focused regression tests cover both changes.

No exploit was run, no production service was queried, and the Windows-installed
Tauri flow has not yet been exercised. The source review remains targeted, not a
complete application audit.
