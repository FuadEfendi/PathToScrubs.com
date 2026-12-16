// A normal HTTPS link lets iOS decide whether to open the installed app.
if (/iPhone|iPod|iPad/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
  document.querySelectorAll('[data-ios-exam]').forEach(link => { link.hidden = false })
}
