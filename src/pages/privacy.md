---
layout: ../layouts/LegalLayout.astro
title: Privacy Policy
description: How ZPan collects, uses, shares, and protects information across zpan.space, ZPan Drive, ZPan Cloud, and self-hosted ZPan instances.
locale: en
updatedAt: 2026-11-23
---

This Privacy Policy explains how ZPan ("ZPan", "we", "us", or "our") handles information when you use the services we operate:

- **zpan.space**: the official website, documentation, and blog.
- **ZPan Drive** at [drive.zpan.space](https://drive.zpan.space): the official hosted cloud drive.
- **ZPan Cloud** at [cloud.zpan.space](https://cloud.zpan.space): accounts, licenses, subscriptions, and billing for ZPan Pro and Business.

ZPan is also open-source software that anyone can deploy. **If you use a ZPan instance that someone else operates, that operator controls your data and their own privacy policy applies.** We have no access to the files, accounts, or databases of self-hosted instances. The only data a self-hosted instance sends us is described in [Self-hosted instances](#self-hosted-instances).

## Information we collect

### Information you provide

- **Account information**: your name, username, email address, and password when you create an account. Passwords are stored only as salted hashes.
- **Files and content**: files, folders, file names, descriptions, image-hosting uploads, and share settings you create in ZPan Drive.
- **Team information**: team names, member invitations, roles, and the email addresses of people you invite.
- **Support and communications**: the content of emails and messages you send us.
- **Purchase information**: when you buy a license or subscription through ZPan Cloud, we receive your billing name, email address, country, and order details. Card details are collected and processed directly by our payment processor, Stripe; we never receive or store your full card number.

### Information from third-party sign-in

If you choose to sign in with Google, GitHub, Microsoft, or another identity provider, we receive the basic profile information that provider shares with us: a unique account identifier, your name, your email address and whether it is verified, and your profile picture. We request only the `openid`, `email`, and `profile` scopes (or the provider's equivalent). We do not request access to your Google Drive, Gmail, contacts, calendar, or any other data in your third-party account.

### Information collected automatically

- **Usage and log data**: IP address, browser type, device and operating system, pages visited, referring URL, request times, and error logs. These are used for security, abuse prevention, and troubleshooting.
- **Account activity**: sign-in events, active sessions, API key usage, share access counts, and audit log entries for actions such as uploads, deletions, and permission changes.
- **Cookies and similar technologies**: ZPan Drive and ZPan Cloud use strictly necessary cookies to keep you signed in, protect forms, and remember preferences such as language. The zpan.space website uses Google Analytics cookies to understand aggregate traffic. See [Cookies](#cookies).

## How we use information

We use information to:

- Provide, operate, and maintain the services, including storing your files and delivering shares you create.
- Create and secure your account, authenticate you, and keep you signed in.
- Process purchases, manage licenses and subscriptions, and prevent fraud.
- Send service emails such as verification codes, password resets, team invitations, security alerts, and billing receipts.
- Detect, investigate, and prevent abuse, spam, illegal content, and security incidents.
- Respond to support requests.
- Understand aggregate usage of our website and services so we can improve them.
- Comply with legal obligations and enforce our [Terms of Service](/terms/).

We do **not** sell your personal information, use your files to train AI models, or use your files or personal information for advertising.

## Google user data

When you sign in with Google, we use the information described above only to create and identify your ZPan account, display your name and avatar in the app, and contact you about your account. We do not transfer this data to others except as needed to provide the service, comply with law, or as part of a merger or acquisition with notice to you. We do not use it for advertising, and humans do not read it except with your consent, for security purposes, or to comply with law.

ZPan's use and transfer of information received from Google APIs adheres to the [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy), including the Limited Use requirements.

## How we share information

We share information only in these cases:

- **Service providers** that process data on our behalf under contractual confidentiality and security obligations:
  - **Cloudflare**: hosting, content delivery, databases, object storage for files in ZPan Drive, email delivery, and security protection.
  - **Stripe**: payment processing for ZPan Cloud purchases.
  - **Google Analytics**: aggregate website analytics on zpan.space.
  - **PostHog**: product telemetry from ZPan instances, sent to our own endpoint at `e.zpan.space`.
- **People you choose to share with**: when you create a share link, invite a team member, or publish an image, the recipients or the public can access what you shared according to the settings you choose.
- **Identity providers**: when you sign in with a third-party provider, that provider knows you signed in to ZPan.
- **Legal reasons**: when we believe in good faith that disclosure is required by law, regulation, legal process, or enforceable government request, or is necessary to protect the rights, property, or safety of ZPan, our users, or the public.
- **Business transfers**: if ZPan is involved in a merger, acquisition, or sale of assets, information may be transferred as part of that transaction, subject to this policy.

## Self-hosted instances

Self-hosted ZPan instances send an instance-level heartbeat to `e.zpan.space` after deployment and roughly every 12 hours. It contains a random instance ID, the instance's display name and public URL, the ZPan version, the runtime and deployment platform, and basic operating system information. The server's IP address is used to derive an approximate location; operators can turn this off by setting `ZPAN_TELEMETRY_ALLOW_IP=false`. The heartbeat does **not** contain any user accounts, email addresses, file names, or file content. We use it to understand how many instances run which versions and platforms.

When a self-hosted instance is bound to ZPan Cloud for Pro or Business features, ZPan Cloud also stores the binding, the instance ID, and license status so that entitlements can be verified.

## Data retention

- **Account data and files** are kept while your account is active. When you delete files they move to the trash and are permanently deleted when you empty the trash. When you delete your account, we delete your account data and files within 30 days, except where retention is required as described below.
- **Logs and audit records** are generally kept for up to 180 days unless needed longer to investigate abuse or a security incident.
- **Billing records** are kept as long as required by tax and accounting laws.
- **Website analytics** are kept according to the Google Analytics retention settings we configure, currently 14 months.

Backups may retain deleted data for a limited period until they are overwritten.

## Security

We protect information with encryption in transit (HTTPS/TLS), hashed passwords, scoped and revocable API keys, presigned URLs with short expiration, access controls, and audit logging. No method of transmission or storage is completely secure, so we cannot guarantee absolute security. If you discover a vulnerability, please report it through [GitHub Security Advisories](https://github.com/saltbo/zpan/security/advisories/new).

## International transfers

We and our service providers operate globally. Your information may be processed in countries other than the one where you live, including the United States. Where required, we rely on appropriate safeguards such as standard contractual clauses offered by our providers.

## Your rights and choices

Depending on where you live, you may have the right to access, correct, export, or delete your personal information, to object to or restrict certain processing, and to withdraw consent. You can:

- Update your profile and email address in your account settings.
- Download your files from ZPan Drive at any time.
- Revoke API keys and sign out of your sessions.
- Delete your account, or ask us to do so, by contacting us.
- Revoke ZPan's access at any time from your Google, GitHub, or Microsoft account settings.

To exercise a right, email [support@zpan.space](mailto:support@zpan.space). We may need to verify your identity first. We respond within 30 days. You may also lodge a complaint with your local data protection authority.

## Cookies

Strictly necessary cookies are required for sign-in and security and cannot be turned off without breaking the services. Google Analytics cookies on zpan.space help us measure aggregate traffic; you can block them through your browser settings or the [Google Analytics opt-out add-on](https://tools.google.com/dlpage/gaoptout). We do not use advertising cookies.

## Children

Our services are not directed to children under 13, or under the minimum age required in your country, and we do not knowingly collect their personal information. If you believe a child has provided us information, contact us and we will delete it.

## Changes to this policy

We may update this policy from time to time. We will post the new version on this page and update the "Last updated" date. If changes are material, we will notify signed-in users by email or in the app before they take effect.

## Contact us

If you have questions about this policy or our data practices, contact us at [support@zpan.space](mailto:support@zpan.space).
