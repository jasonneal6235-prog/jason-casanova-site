// Runs automatically every time a Netlify form is submitted.
// Sends "contact" form leads into Follow Up Boss as a General Inquiry.
// Needs one environment variable in Netlify: FUB_API_KEY (Follow Up Boss > Admin > API).
export default async (req) => {
  const { payload } = await req.json();
  if (!payload || payload.form_name !== 'contact') return new Response('ignored');
  const d = payload.data || {};
  const key = process.env.FUB_API_KEY;
  if (!key) { console.error('FUB_API_KEY is not set'); return new Response('missing key', { status: 500 }); }

  const name = String(d.name || '').trim();
  const [firstName, ...rest] = name.split(/\s+/);
  const smsOk = d.sms_consent === 'yes';
  const person = {
    firstName: firstName || 'Website',
    lastName: rest.join(' ') || 'Lead',
    emails: d.email ? [{ value: String(d.email).trim() }] : [],
    phones: d.phone ? [{ value: String(d.phone).trim() }] : [],
    tags: ['Website', smsOk ? 'SMS Opt-In' : 'No SMS Consent'],
  };
  const body = {
    source: 'casanovatxhomes.com',
    system: 'Netlify',
    type: 'General Inquiry',
    message: String(d.message || ''),
    description: [
      `Interested in: ${d.interest || 'not given'}`,
      `Text consent: ${smsOk ? 'YES, checked opt-in box' : 'NO, do not text'}`,
      `Submitted: ${payload.created_at || new Date().toISOString()}`,
      `Page: ${payload.site_url || ''}`,
    ].join('\n'),
    person,
  };
  const res = await fetch('https://api.followupboss.com/v1/events', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Basic ' + Buffer.from(key + ':').toString('base64'),
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) console.error('Follow Up Boss error', res.status, await res.text());
  return new Response('ok');
};
