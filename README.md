# Jason Casanova Real Estate website

Static site for casanovatxhomes.com: Jason Casanova, REALTOR® with Collective Realty. Hosted on Netlify.

## Pages
- `/` home (services, about, contact form with optional SMS opt-in)
- `/privacy/` Privacy Policy (includes Follow Up Boss SMS terms)
- `/terms/` Terms of Use
- `/thanks/` shown after the contact form is sent

## How leads reach Follow Up Boss
1. The contact form is a Netlify Form named `contact`.
2. Every submission triggers `netlify/functions/submission-created.mjs`.
3. That function posts the lead to Follow Up Boss (`POST /v1/events`, type General Inquiry, source "casanovatxhomes.com"), tagged `SMS Opt-In` or `No SMS Consent`.

Set `FUB_API_KEY` in Netlify: Site configuration > Environment variables.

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
