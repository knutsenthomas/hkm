// Kontrollerer hvem som kaller et API, med Firebase-innloggingen fra nettsiden.
const PROJECT_ID = 'his-kingdom-ministry';
const API_KEY = process.env.FIREBASE_API_KEY || 'AIzaSyAelVsZnTU5xjQsjewWG7RjYEsQSHH-bkE';

export class AccessError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

/** Returnerer den innloggede kontoen, eller kaster AccessError. Firebase bekrefter selve nøkkelen. */
export async function requireUser(req) {
  const token = /^Bearer (\S+)$/.exec(req.headers?.authorization || '')?.[1];
  if (!token) throw new AccessError(401, 'Logg inn først.');
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken: token }),
  });
  if (response.status >= 500 || response.status === 429) throw new AccessError(503, 'Innloggingen kunne ikke kontrolleres. Prøv igjen.');
  const account = response.ok ? (await response.json()).users?.[0] : null;
  if (!account || account.disabled) throw new AccessError(401, 'Logg inn på nytt.');
  // Innholdet kan leses trygt nå, siden Firebase har godkjent nøkkelen over.
  const claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
  return {
    token,
    uid: account.localId,
    email: account.emailVerified === true && account.email ? account.email : '',
    secondFactor: Boolean(claims.firebase?.sign_in_second_factor),
  };
}

/** Krever bekreftet e-post, tofaktor og administratortilgang etter reglene i firestore.rules. */
export async function requireAdmin(user) {
  if (!user.email || !user.secondFactor) throw new AccessError(403, 'Krever administrator innlogget med tofaktor.');
  // «settings» kan bare leses av administratorer. Dokumentet finnes ikke: 404 betyr tilgang, 403 betyr avvist.
  const response = await fetch(
    `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/settings/api-access-check`,
    { headers: { Authorization: `Bearer ${user.token}` } },
  );
  if (response.status === 200 || response.status === 404) return;
  if (response.status === 401 || response.status === 403) throw new AccessError(403, 'Krever administratortilgang.');
  throw new AccessError(503, 'Tilgangen kunne ikke kontrolleres. Prøv igjen.');
}
