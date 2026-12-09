// Runs automatically every time a Netlify form submission is verified.
// Sends "contact" form leads into Follow Up Boss as a General Inquiry.
// Needs the Follow Up Boss API key in Netlify as FUB_API_KEY (or "Followupboss", the name used on this site).
export const handler = async (event) => {
  let payload;
  try {
    payload = JSON.parse(event.body || '{}').payload;
  } catch (e) {
    console.error('Could not parse submission body', e);
    return { statusCode: 400, body: 'bad body' };
  }
  const formName = payload && (payload.form_name || (payload.data && payload.data['form-name']));
  console.log('submission-created fired for form:', formName);
  if (!payload || formName !== 'contact') return { statusCode: 200, body: 'ignored' };

  const key = (process.env.FUB_API_KEY || process.env.Followupboss || '').trim();
  if (!key) {
    console.error('FUB_API_KEY is not set or not available to functions');
    return { statusCode: 500, body: 'missing key' };
  }

  const d = payload.data || {};
  // New form sends first_name / last_name; older submissions sent one "name" field.
  let firstName = String(d.first_name || '').trim();
  let lastName = String(d.last_name || '').trim();
  if (!firstName && !lastName) {
    const parts = String(d.name || payload.name || '').trim().split(/\s+/).filter(Boolean);
    firstName = parts.shift() || '';
    lastName = parts.join(' ');
  }
  const smsOk = String(d.sms_consent || '').toLowerCase() === 'yes' || d.sms_consent === 'on';
  const email = String(d.email || payload.email || '').trim();
  const phone = String(d.phone || '').trim();

  const body = {
    source: 'casanovatxhomes.com',
    system: 'Netlify',
    type: 'General Inquiry',
    message: String(d.message || ''),
    description: [
      `Interested in: ${d.interest || 'not given'}`,
      `Text consent: ${smsOk ? 'YES, checked opt-in box' : 'NO, do not text'}`,
      `Submitted: ${payload.created_at || new Date().toISOString()}`,
    ].join('\n'),
    person: {
      ...(firstName ? { firstName } : {}),
      ...(lastName ? { lastName } : {}),
      emails: email ? [{ value: email }] : [],
      phones: phone ? [{ value: phone }] : [],
      tags: ['Website', smsOk ? 'SMS Opt-In' : 'No SMS Consent'],
    },
  };

  try {
    const res = await fetch('https://api.followupboss.com/v1/events', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: 'Basic ' + Buffer.from(key + ':').toString('base64'),
      },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    if (res.ok) {
      console.log('Follow Up Boss accepted lead:', res.status);
    } else {
      console.error('Follow Up Boss error', res.status, text.slice(0, 500));
    }
    return { statusCode: 200, body: 'ok' };
  } catch (e) {
    console.error('Request to Follow Up Boss failed', e);
    return { statusCode: 502, body: 'upstream failed' };
  }
};
