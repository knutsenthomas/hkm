import { AccessError, requireAdmin, requireUser } from './_lib/firebase-session.js';

export const maxDuration = 60; // Allow Vercel serverless function up to 60s

export default async function handler(req, res) {
  // Bare nettsiden selv bruker dette API-et, så det er ikke åpent for andre domener.
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = req.body || {};
  const bulk = Array.isArray(body.contacts);
  let user;
  try {
    user = await requireUser(req);
    if (req.method === 'GET' || bulk) await requireAdmin(user);
  } catch (err) {
    if (err instanceof AccessError) return res.status(err.status).json({ error: err.message });
    console.error('Access check failed:', err.message);
    return res.status(503).json({ error: 'Tilgangen kunne ikke kontrolleres. Prøv igjen.' });
  }

  const appId = process.env.PLANNING_CENTER_APP_ID;
  const secret = process.env.PLANNING_CENTER_SECRET;

  if (!appId || !secret) {
    return res.status(500).json({ error: 'Planning Center credentials are not configured.' });
  }

  const authHeader = 'Basic ' + Buffer.from(`${appId}:${secret}`).toString('base64');

  try {
    if (req.method === 'GET') {
      const pcoRes = await fetchPCO('https://api.planningcenteronline.com/people/v2/people?per_page=1', {
        headers: { Authorization: authHeader }
      });
      const data = await pcoRes.json();
      if (!pcoRes.ok) {
        return res.status(pcoRes.status).json({ error: data.errors?.[0]?.detail || 'Planning Center API error' });
      }
      // Bare antallet: admin trenger ikke personene selv.
      return res.status(200).json({ success: true, count: data.meta?.total_count || 0 });
    }

    if (req.method === 'POST') {
      // Handle Bulk Sync Array
      if (bulk) {
        let syncedCount = 0;
        const results = [];

        for (const c of body.contacts) {
          const fn = c.firstName || (c.name ? c.name.split(' ')[0] : 'Medlem');
          const ln = c.lastName || (c.name ? c.name.split(' ').slice(1).join(' ') : '');
          try {
            const syncRes = await createOrSyncPerson(authHeader, {
              firstName: fn,
              lastName: ln,
              email: c.email,
              phone: c.phone,
              createFollowupTask: false
            });
            if (syncRes && syncRes.success) syncedCount++;
            results.push({ success: !!syncRes?.success });
          } catch (e) {
            console.warn('Bulk sync item error:', e.message);
            results.push({ success: false, error: e.message });
          }
          // Small 150ms delay between items to respect Planning Center rate limits
          await new Promise(resolve => setTimeout(resolve, 150));
        }

        return res.status(200).json({ success: true, syncedCount, total: body.contacts.length, results });
      }

      // Handle Single Contact Sync
      // Medlemmet kan bare melde inn seg selv, med e-posten kontoen er bekreftet med.
      const { firstName, lastName, phone } = body;
      if (!firstName && !lastName) {
        return res.status(400).json({ error: 'firstName eller lastName er påkrevd.' });
      }

      const syncRes = await createOrSyncPerson(authHeader, { firstName, lastName, email: user.email, phone });
      return res.status(syncRes.success ? 200 : 502).json({ success: !!syncRes.success });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Planning Center People API Error:', err);
    return res.status(500).json({ error: err.message || 'Serverfeil ved koble mot Planning Center' });
  }
}

// Robust fetch helper with automatic 429 Rate Limit retries
async function fetchPCO(url, options, retries = 4) {
  for (let attempt = 0; attempt < retries; attempt++) {
    const res = await fetch(url, options);
    if (res.status === 429) {
      const retryHeader = res.headers.get('retry-after');
      const waitMs = retryHeader ? parseInt(retryHeader, 10) * 1000 + 800 : 2500;
      console.warn(`PCO API Rate Limit 429 hit. Retrying in ${waitMs}ms (Attempt ${attempt + 1}/${retries})...`);
      await new Promise(r => setTimeout(r, waitMs));
      continue;
    }
    return res;
  }
  return await fetch(url, options);
}

async function findExistingPerson(authHeader, firstName, lastName, email) {
  try {
    if (email) {
      const emailRes = await fetchPCO(`https://api.planningcenteronline.com/people/v2/people?where[search_name_or_email]=${encodeURIComponent(email)}`, {
        headers: { Authorization: authHeader }
      });
      const emailData = await emailRes.json();
      if (emailData.data && emailData.data.length > 0) {
        return emailData.data[0];
      }
    }
    if (firstName && lastName) {
      const nameRes = await fetchPCO(`https://api.planningcenteronline.com/people/v2/people?where[first_name]=${encodeURIComponent(firstName)}&where[last_name]=${encodeURIComponent(lastName)}`, {
        headers: { Authorization: authHeader }
      });
      const nameData = await nameRes.json();
      if (nameData.data && nameData.data.length > 0) {
        return nameData.data[0];
      }
    }
  } catch (err) {
    console.warn('Find existing person error:', err);
  }
  return null;
}

async function createOrSyncPerson(authHeader, { firstName, lastName, email, phone, note, createFollowupTask }) {
  // Search for existing person first to avoid creating duplicates in Planning Center
  const existingPerson = await findExistingPerson(authHeader, firstName, lastName, email);
  let personId = existingPerson?.id;
  let personData = existingPerson;

  if (!personId) {
    const pcoRes = await fetchPCO('https://api.planningcenteronline.com/people/v2/people', {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        data: {
          type: 'Person',
          attributes: {
            first_name: firstName || 'Medlem',
            last_name: lastName || ''
          }
        }
      })
    });

    const data = await pcoRes.json();
    if (!pcoRes.ok) {
      return { success: false, error: data.errors?.[0]?.detail || 'Kunne ikke opprette person i Planning Center', details: data };
    }

    personId = data.data?.id;
    personData = data.data;
  }

  // Add email if provided and not already associated
  if (email && personId && !existingPerson) {
    await fetchPCO(`https://api.planningcenteronline.com/people/v2/people/${personId}/emails`, {
      method: 'POST',
      headers: { Authorization: authHeader, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        data: {
          type: 'Email',
          attributes: { address: email, location: 'Home' }
        }
      })
    }).catch(() => {});
  }

  // Add phone if provided and not already associated
  if (phone && personId && !existingPerson) {
    let cleanPhone = String(phone).trim().replace(/[^0-9+]/g, '');
    if (!cleanPhone.startsWith('+') && cleanPhone.length === 8) {
      cleanPhone = '+47' + cleanPhone;
    }
    await fetchPCO(`https://api.planningcenteronline.com/people/v2/people/${personId}/phone_numbers`, {
      method: 'POST',
      headers: { Authorization: authHeader, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        data: {
          type: 'PhoneNumber',
          attributes: { number: cleanPhone, location: 'Mobile' }
        }
      })
    }).catch(() => {});
  }

  // Automatically create a Follow-up Workflow Task in Planning Center if requested
  let taskData = null;
  if (createFollowupTask !== false && personId && !existingPerson) {
    const workflowId = await ensureWorkflow(authHeader);
    if (workflowId) {
      taskData = await createWorkflowCard(authHeader, workflowId, personId, note || `Ny oppfølgingsoppgave for ${firstName} ${lastName}`.trim());
    }
  }

  return {
    success: true,
    person: personData,
    isExisting: !!existingPerson,
    taskCreated: !!taskData
  };
}

async function ensureWorkflow(authHeader) {
  try {
    const listRes = await fetchPCO('https://api.planningcenteronline.com/people/v2/workflows', {
      headers: { Authorization: authHeader }
    });
    const listData = await listRes.json();
    let wf = (listData.data || []).find(w => w.attributes?.name === 'Oppfølging fra HKM Nettside');
    
    if (wf) return wf.id;

    const createRes = await fetchPCO('https://api.planningcenteronline.com/people/v2/workflows', {
      method: 'POST',
      headers: { Authorization: authHeader, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        data: {
          type: 'Workflow',
          attributes: {
            name: 'Oppfølging fra HKM Nettside'
          }
        }
      })
    });
    const createData = await createRes.json();
    return createData.data?.id;
  } catch (err) {
    console.warn('Workflow creation warning:', err);
    return null;
  }
}

async function createWorkflowCard(authHeader, workflowId, personId, note = '') {
  if (!workflowId || !personId) return null;
  try {
    const cardRes = await fetchPCO(`https://api.planningcenteronline.com/people/v2/workflows/${workflowId}/cards`, {
      method: 'POST',
      headers: { Authorization: authHeader, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        data: {
          type: 'WorkflowCard',
          attributes: {
            note: note || 'Ny registrering/henvendelse fra HKM Nettside'
          },
          relationships: {
            person: {
              data: {
                type: 'Person',
                id: personId
              }
            }
          }
        }
      })
    });
    return await cardRes.json();
  } catch (err) {
    console.warn('Workflow card creation warning:', err);
    return null;
  }
}
