/** Clear the local demo login without deleting the user's trip records. */
export function clearLogin(local: Pick<Storage,'getItem'|'setItem'>, session: Pick<Storage,'removeItem'>) {
  session.removeItem('gashta-user');
  session.removeItem('gashta-session-only');
  const raw = local.getItem('gashta-v1');
  if (raw) {
    const stored = JSON.parse(raw);
    if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
      local.setItem('gashta-v1', JSON.stringify({...stored, user:null}));
    }
  }
}
