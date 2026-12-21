(function () {
  function checkPageAccess() {
    let authenticated = false;
    try {
      authenticated = sessionStorage.getItem('attendance_admin_authenticated') === 'true';
    } catch (error) {
      console.error('Unable to verify the login session:', error);
    }
    document.documentElement.hidden = !authenticated;
    if (!authenticated) {
      const destination = document.documentElement.dataset.loginDestination;
      window.location.replace(destination === 'cash' ? 'log-in.html?return=cash' : 'log-in.html');
    }
  }
  checkPageAccess();
  window.addEventListener('pageshow', checkPageAccess);
})();
