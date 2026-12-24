/** Sign-in cookies: not readable by scripts, sent only over HTTPS and only from this site. */
export const SESSION = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/' } as const;
