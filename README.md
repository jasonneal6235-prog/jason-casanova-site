# Jason Casanova Real Estate website

Static site for casanovatxhomes.com: Jason Casanova, REALTOR® with Collective Realty. Hosted on Netlify.

## Pages
- `/` home (services, about, contact form with optional SMS opt-in)
- `/privacy/` Privacy Policy (includes Follow Up Boss SMS terms)
- `/terms/` Terms of Use
- `/thanks/` shown after the contact form is sent
- `/open-house/` open house sign-in (QR code link: `casanovatxhomes.com/oh`), `/open-house/thanks/` after sign-in

## How leads reach Follow Up Boss
1. The contact form is a Netlify Form named `contact`.
2. Every submission triggers `netlify/functions/submission-created.mjs`.
3. That function posts the lead to Follow Up Boss (`POST /v1/events`, type General Inquiry, source "casanovatxhomes.com"), tagged `SMS Opt-In` or `No SMS Consent`.

Set `FUB_API_KEY` in Netlify: Site configuration > Environment variables.

## Open house sign-in
1. The QR code always points to `casanovatxhomes.com/oh`, so it never needs reprinting.
2. Before each open house, edit `open-houses.json`: add the home under `homes`, set `current` to its id, commit. Netlify redeploys in about a minute.
3. With `current` empty, visitors type the address themselves.
4. A specific home can be forced with `casanovatxhomes.com/oh?home=ID`.
5. Sign-ins go to Follow Up Boss as a **Visited Open House** event, source "Open House", with the property attached and tags: `Open House`, `OH: <street>`, `SMS Opt-In`/`No SMS Consent`, plus `Has Agent`, `Veteran/Military`, `Military Spouse`, `Possible Seller` when they apply.

## One-time setup
1. Netlify: Add new site > Import from GitHub > pick this repo. No build command; publish directory is `.`.
2. Netlify: Forms > enable form detection, then redeploy. Set an email notification for the `contact` form as a backup.
3. Add `FUB_API_KEY` (Follow Up Boss > Admin > API > Create API key), then redeploy.
4. Domain: casanovatxhomes.com. Buy it in Netlify (Domain management > Add a domain > Register) so DNS is set up automatically, or at any registrar and point it to Netlify. HTTPS is automatic.
5. Send a test lead from the live site and confirm it appears in Follow Up Boss.
6. Follow Up Boss > Admin > Business Registration, using the live domain.

## Before launch
- Replace the two `Placeholder` license numbers in the footer of every page.
- Make sure the sender name in the opt-in text matches the name on your Follow Up Boss Business Registration and EIN.

## TREC notices
- Footer link "Texas Real Estate Commission Information About Brokerage Services" opens `/assets/IABS-Jason-Casanova.pdf` (TREC IABS 1-2 with Collective Realty, Michael Campos and Jason's contact info filled in). Replace this file when TREC updates the form or any license/contact info changes.
- The Consumer Protection Notice (CN 1-5) has no fields to fill in and may not be altered, so the link goes to TREC's official copy.
