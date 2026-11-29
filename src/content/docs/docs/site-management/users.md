---
title: User management
description: Manage ZPan accounts, access, quotas, and resource entitlements.
sidebar:
  order: 5
---

Files belong to personal or team spaces rather than directly to user records. Confirm which space is affected before changing access or capacity.

![The user list in the admin console](/images/docs/admin-users.png)

## Accounts and access

Use individual accounts rather than shared credentials. Disabling an account blocks sign-in without immediately deleting its files, which is appropriate while investigating access or arranging a handover.

Deletion is irreversible. Before deleting a user, resolve team ownership, retained personal-space data, active shares, API keys, WebDAV clients, and any operational or legal retention requirement. Keep at least one active site administrator.

## Invitations

To invite someone by email, choose **Invite User** on **Admin Console → Users**, enter the address, and choose **Send Invite**. They receive an email with a link to create their account. Email delivery must be configured first; see [Login and email](/docs/site-management/oauth/). An address that already has an account or a pending invitation is refused, and if the email cannot be sent, no invitation is kept, so you can try again once the provider works.

The **Invitations** tab on the same page lists every invitation with its status (Pending, Accepted, Expired, or Revoked), who sent it, and when it expires. From there you can resend an invitation, which issues a new link, or revoke it after confirming. Invite codes for invite-only sign-up are managed separately, under [Registration and invitations](/docs/site-management/public-url/#registration-and-invitations).

## Quotas and entitlements

Defaults apply only when a personal or team space is created. To adjust an existing space, open the user or team from the admin console, go to the **Entitlement** tab, and choose **Add entitlement**. Enter the additional storage as one **Amount** with its unit (MB, GB, or TB; decimals such as `1.5` are allowed), plus an optional expiry and note. Use the note to record why the capacity was granted, such as a trial, support case, or promotion. Editing a grant later shows the amount in the unit that reads most naturally.

Do not edit quota tables directly. The application workflow updates entitlement, usage, edition, and audit state together. Reducing a quota below current usage should be tested on the installed version; existing files should not disappear silently, but new uploads may be blocked.

Personal and team spaces are measured independently. Free capacity in one space does not resolve a full quota in another. Application quotas are also distinct from the object-storage provider's capacity and billing limits.

Review disabled users, administrators, manual grants, expired entitlements, and unusual usage regularly. Use [Audit logs](/docs/site-management/audit-logs/) to investigate sensitive changes.
