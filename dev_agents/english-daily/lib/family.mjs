import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

// Family mode: one shared passcode, then each person picks their name.
// Every member keeps a separate notebook file; only the daily sentence is shared.
const COOKIE = 'one_page_family';
const DAYS = 180;
const equal = (left, right) => {
  const a = createHash('sha256').update(left).digest(), b = createHash('sha256').update(right).digest();
  return timingSafeEqual(a, b);
};

export function familyConfiguration(env, port = 4180) {
  if (!env.FAMILY_PASSCODE) return { enabled: false };
  if (env.FAMILY_PASSCODE.length < 8) throw new Error('FAMILY_PASSCODE must be at least 8 characters');
  const members = (env.FAMILY_MEMBERS || '').split(',').map(name => name.trim()).filter(Boolean);
  if (!members.length || members.length > 6 || members.some(name => name.length > 12) || new Set(members).size !== members.length) throw new Error('FAMILY_MEMBERS must list one to six different names of at most 12 characters');
  const app = new URL(env.APP_URL || `http://127.0.0.1:${port}`);
  const local = ['127.0.0.1', 'localhost'].includes(app.hostname);
  if (app.protocol !== 'https:' && !local) throw new Error('APP_URL must use HTTPS');
  return { enabled: true, origin: app.origin, secure: app.protocol === 'https:', local, members, passcode: env.FAMILY_PASSCODE };
}

export function createFamilyAuth(config, now = () => Date.now()) {
  // Changing the passcode changes the key, which signs everyone out.
  const key = createHash('sha256').update(`one-page-family:${config.passcode}`).digest();
  const sign = value => createHmac('sha256', key).update(value).digest('base64url');
  const user = index => ({ id: `m${index + 1}`, email: config.members[index], name: config.members[index] });
  let failures = [];
  const cookie = (value, maxAge) => `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${config.secure ? '; Secure' : ''}`;
  return {
    // Without a member it only checks the passcode and returns the names to choose from.
    login({ passcode, member } = {}) {
      failures = failures.filter(time => now() - time < 15 * 60000);
      if (failures.length >= 10) throw Object.assign(new Error('family_locked'), { httpStatus: 429 });
      if (typeof passcode !== 'string' || passcode.length > 200 || !equal(passcode, config.passcode)) {
        failures.push(now());
        throw Object.assign(new Error('family_passcode'), { httpStatus: 401 });
      }
      if (member == null) return { members: config.members };
      if (!Number.isInteger(member) || !config.members[member]) throw new Error('invalid_submission');
      const body = `${member}.${now() + DAYS * 86400000}`;
      return { user: user(member), cookie: cookie(`${body}.${sign(body)}`, DAYS * 86400) };
    },
    signOut: () => cookie('', 0),
    async authenticate(request) {
      const match = new RegExp(`(?:^|; )${COOKIE}=(\\d)\\.(\\d{13})\\.([A-Za-z0-9_-]{43})(?:;|$)`).exec(request.headers.cookie || '');
      const valid = match && equal(match[3], sign(`${match[1]}.${match[2]}`)) && Number(match[2]) > now() && config.members[Number(match[1])];
      if (!valid) throw Object.assign(new Error('authentication_required'), { httpStatus: 401 });
      return user(Number(match[1]));
    }
  };
}
