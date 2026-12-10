// Runs automatically every time a Netlify form submission is verified.
// "contact" form      -> Follow Up Boss General Inquiry (source casanovatxhomes.com)
// "open-house" form   -> Follow Up Boss Visited Open House (source Open House), with the property attached
// Needs the Follow Up Boss API key in Netlify as FUB_API_KEY (or "Followupboss", the name used on this site).

const clean = (v) => String(v ?? '').trim();
const isYes = (v) => ['yes', 'on', 'true'].includes(clean(v).toLowerCase());

function nameParts(d, payload) {
  let firstName = clean(d.first_name);
  let lastName = clean(d.last_name);
  if (!firstName && !lastName) {
    const parts = clean(d.name || payload.name).split(/\s+/).filter(Boolean);
    firstName = parts.shift() || '';
    lastName = parts.join(' ');
  }
  return { ...(firstName ? { firstName } : {}), ...(lastName ? { lastName } : {}) };
}

function contactEvent(payload) {
  const d = payload.data || {};
  const smsOk = isYes(d.sms_consent);
  const email = clean(d.email || payload.email);
  const phone = clean(d.phone);
  return {
    source: 'casanovatxhomes.com',
    system: 'Netlify',
    type: 'General Inquiry',
    message: clean(d.message),
    description: [
      `Interested in: ${d.interest || 'not given'}`,
      `Text consent: ${smsOk ? 'YES, checked opt-in box' : 'NO, do not text'}`,
      `Submitted: ${payload.created_at || new Date().toISOString()}`,
    ].join('\n'),
    person: {
      ...nameParts(d, payload),
      emails: email ? [{ value: email }] : [],
      phones: phone ? [{ value: phone }] : [],
      tags: ['Website', smsOk ? 'SMS Opt-In' : 'No SMS Consent'],
    },
  };
}

function openHouseEvent(payload) {
  const d = payload.data || {};
  const smsOk = isYes(d.sms_consent);
  const email = clean(d.email || payload.email);
  const phone = clean(d.phone);
  const street = clean(d.property_street) || clean(d.property_typed);
  const hasAgent = clean(d.has_agent) === 'Yes';
  const military = clean(d.military);
  const owns = clean(d.owns_home);
  const selling = /thinking of selling/i.test(owns);

  const tags = ['Open House', smsOk ? 'SMS Opt-In' : 'No SMS Consent'];
  if (street) tags.push(`OH: ${street}`);
  if (hasAgent) tags.push('Has Agent');
  if (military === 'Yes') tags.push('Veteran/Military');
  if (military === 'Military spouse') tags.push('Military Spouse');
  if (selling) tags.push('Possible Seller');

  const where = [street, clean(d.property_city)].filter(Boolean).join(', ') || 'address not given';
  const property = street
    ? {
        street,
        ...(clean(d.property_city) ? { city: clean(d.property_city) } : {}),
        ...(clean(d.property_state) ? { state: clean(d.property_state) } : {}),
        ...(clean(d.property_zip) ? { code: clean(d.property_zip) } : {}),
      }
    : undefined;

  return {
    source: 'Open House',
    system: 'Netlify',
    type: 'Visited Open House',
    message: clean(d.notes),
    description: [
      `Open house sign-in: ${where}`,
      `Working with an agent: ${clean(d.has_agent) || '-'}`,
      ...(hasAgent
        ? [`Their agent: ${[clean(d.agent_name), clean(d.agent_brokerage), clean(d.agent_phone), clean(d.agent_email)].filter(Boolean).join(' | ') || 'not given'}`]
        : []),
      `Buying timeline: ${clean(d.timeline) || '-'}`,
      `Pre-approved / cash: ${clean(d.financing) || '-'}`,
      `Owns a home: ${owns || '-'}`,
      `Veteran / military: ${military || '-'}`,
      `SMS opt-in: ${smsOk ? 'YES (checkbox checked)' : 'No'}`,
      `Notes: ${clean(d.notes) || '-'}`,
      `Signed in: ${payload.created_at || new Date().toISOString()}`,
    ].join('\n'),
    ...(property ? { property } : {}),
    person: {
      ...nameParts(d, payload),
      emails: email ? [{ value: email }] : [],
      phones: phone ? [{ value: phone }] : [],
      tags,
    },
  };
}

const BUILDERS = { contact: contactEvent, 'open-house': openHouseEvent };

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
  const build = payload && BUILDERS[formName];
  if (!build) return { statusCode: 200, body: 'ignored' };

  const key = (process.env.FUB_API_KEY || process.env.Followupboss || '').trim();
  if (!key) {
    console.error('FUB_API_KEY is not set or not available to functions');
    return { statusCode: 500, body: 'missing key' };
  }

  const body = build(payload);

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
      console.log(`Follow Up Boss accepted ${formName} lead:`, res.status);
    } else {
      console.error('Follow Up Boss error', res.status, text.slice(0, 500));
    }
    return { statusCode: 200, body: 'ok' };
  } catch (e) {
    console.error('Request to Follow Up Boss failed', e);
    return { statusCode: 502, body: 'upstream failed' };
  }
};
