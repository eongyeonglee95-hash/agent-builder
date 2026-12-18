// Family passcode login: one shared passcode, a signed cookie per device.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

const COOKIE = 'hankki';
const LIFETIME = 180 * 24 * 60 * 60 * 1000;
const WINDOW = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;
const digest = value => createHash('sha256').update(String(value)).digest();

export class Gate {
  constructor(passcode, secret, {cookie=COOKIE,lifetime=LIFETIME}={}) {
    this.cookieName=cookie;
    this.lifetime=lifetime;
    this.enabled = Boolean(passcode);
    if (this.enabled && passcode.length < 8) throw new Error('FAMILY_PASSCODE must be at least 8 characters');
    this.passcode = digest(passcode || '');
    // Changing the passcode signs everyone out.
    this.key = createHmac('sha256', secret).update(this.passcode).digest();
    this.attempts = new Map();
  }
  sign(expires) { return createHmac('sha256', this.key).update(String(expires)).digest('hex'); }
  allowed(address, now = Date.now()) {
    const entry = this.attempts.get(address);
    return !entry || now - entry.first > WINDOW || entry.count < MAX_ATTEMPTS;
  }
  check(input, address, now = Date.now()) {
    if (!this.allowed(address, now)) return 'locked';
    if (typeof input === 'string' && input.length <= 200 && timingSafeEqual(digest(input), this.passcode)) {
      this.attempts.delete(address);
      return 'ok';
    }
    const entry = this.attempts.get(address);
    if (!entry || now - entry.first > WINDOW) this.attempts.set(address, { first: now, count: 1 });
    else entry.count += 1;
    if (this.attempts.size > 5000) this.attempts.clear();
    return 'wrong';
  }
  cookie(secure, now = Date.now()) {
    const expires = now + this.lifetime;
    return `${this.cookieName}=${expires}.${this.sign(expires)}; Path=/; Max-Age=${this.lifetime / 1000}; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`;
  }
  clear(secure) { return `${this.cookieName}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`; }
  valid(header, now = Date.now()) {
    if (!this.enabled) return true;
    const match = new RegExp(`(?:^|;\\s*)${this.cookieName}=(\\d{1,16})\\.([0-9a-f]{64})(?:;|$)`).exec(header || '');
    if (!match || Number(match[1]) < now) return false;
    return timingSafeEqual(Buffer.from(match[2], 'hex'), Buffer.from(this.sign(match[1]), 'hex'));
  }
}
