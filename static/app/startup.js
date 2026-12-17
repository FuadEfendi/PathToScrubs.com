(() => {
  const launch = document.getElementById('scrubs-launch');
  const status = document.getElementById('launch-status');
  const progress = document.getElementById('launch-progress');
  const help = document.getElementById('launch-help');
  status.textContent = 'Opening the app…';
  progress.hidden = false;

  function showHelp(message) {
    status.textContent = message;
    progress.hidden = true;
    help.hidden = false;
  }

  const startupTimer = window.setTimeout(() => {
    showHelp('The app is taking longer than expected to open.');
  }, 12000);
  window.addEventListener('flutter-first-frame', () => {
    window.clearTimeout(startupTimer);
    launch.remove();
  }, { once: true });

  document.getElementById('app-bootstrap').addEventListener('error', () => {
    window.clearTimeout(startupTimer);
    showHelp('The app could not open. Try again or visit the website.');
  }, { once: true });
})();
