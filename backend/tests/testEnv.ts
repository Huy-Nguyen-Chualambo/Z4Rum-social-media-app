/** Import first: the JWT helper refuses to load without a secret. */
process.env.JWT_SECRET ||= 'test-only';
