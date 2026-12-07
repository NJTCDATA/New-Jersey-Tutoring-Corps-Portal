(async () => {
  const CT_DEPTS = ['hr','finance','programming','data','training','leadership','kb'];
  const BASE = '/New-Jersey-Tutoring-Corps-Portal';

  // getStoredToken() already handles URL hash extraction internally.
  // sessionFor('central') also finds a Central sign-in kept alongside a
  // Partner/Program one in this browser (see auth.js).
  const session = NJTCAuth.sessionFor ? await NJTCAuth.sessionFor('central') : await NJTCAuth.currentSession();

  if (!session || !CT_DEPTS.includes(session.dept)) {
    // ?for=central: the login page shows the sign-in box even when this browser
    // is signed in to another portal, instead of bouncing back to it.
    window.location.replace(BASE + '/index.html?for=central');
    return;
  }

  // KB doesn't need a separate portal (Central Team feedback, Oct 2026): the KB
  // login is still accepted and opens the Leadership view.
  if (session.dept === 'kb') session.dept = 'leadership';

  window.NJTC_SESSION = session;
})();
