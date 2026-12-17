/* Portable install help. Product markup owns wording; this controller owns no cache or worker. */
(function () {
  'use strict';
  if (window.TokenizerAppInstall) return;
  let api;

  function init() {
    if (api) return api;
    const root = document.querySelector('[data-app-install]');
    if (!root) return null;
    const dialog = root.querySelector('[data-install-dialog]');
    if (!dialog) return null;
    const invite = root.querySelector('[data-install-invite]');
    const triggers = Array.from(document.querySelectorAll('[data-install-open]'));
    const nativeSection = root.querySelector('[data-install-native]');
    const iosSection = root.querySelector('[data-install-ios]');
    const fallbackSection = root.querySelector('[data-install-fallback]');
    const promptButton = root.querySelector('[data-install-prompt]');
    const status = root.querySelector('[data-install-status]');
    const key = 'tokenizer.app-install.v1.' + (root.dataset.installKey || location.pathname) + '.dismissed-until';
    const delay = Math.max(0, Number(root.dataset.installDelay ?? 20000) || 0);
    const standalone = window.matchMedia ? window.matchMedia('(display-mode: standalone)') : null;
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent || '') ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    let pendingPrompt = null;
    let prompting = false;
    let installed = false;
    let dismissed = false;
    let engaged = false;
    let printing = false;
    let returnFocus = null;
    let timer = null;
    let remaining = delay;
    let visibleSince = document.visibilityState === 'hidden' ? null : Date.now();

    function isInstalled() {
      return installed || navigator.standalone === true || Boolean(standalone && standalone.matches);
    }
    function remembered() {
      try { return Number(window.localStorage.getItem(key)) > Date.now(); }
      catch (_) { return false; }
    }
    function remember() {
      dismissed = true;
      try { window.localStorage.setItem(key, String(Date.now() + 30 * 86400000)); }
      catch (_) { /* Installation remains usable when storage is unavailable. */ }
    }
    function mode() { return pendingPrompt ? 'native' : (ios ? 'ios' : 'browser'); }
    function render() {
      const current = mode();
      root.dataset.installMode = isInstalled() ? 'installed' : current;
      triggers.forEach(button => { button.hidden = isInstalled(); });
      if (nativeSection) nativeSection.hidden = current !== 'native';
      if (iosSection) iosSection.hidden = current !== 'ios';
      if (fallbackSection) fallbackSection.hidden = current !== 'browser';
      if (invite && isInstalled()) invite.hidden = true;
    }
    function isBusy() {
      const active = document.activeElement;
      const editing = active && active.matches && active.matches('input, textarea, select, [contenteditable]:not([contenteditable="false"])');
      const overlay = document.querySelector('dialog[open], .modal.show, .offcanvas.show, [aria-modal="true"]:not([hidden])');
      const viewport = window.visualViewport;
      const keyboard = viewport && viewport.height < window.innerHeight * 0.75;
      return printing || document.visibilityState === 'hidden' || editing || overlay || document.fullscreenElement || keyboard;
    }
    function checkInvite() {
      if (timer !== null) window.clearTimeout(timer);
      timer = null;
      if (!invite || !delay || dismissed || remembered() || isInstalled()) {
        if (invite) invite.hidden = true;
        return;
      }
      if (visibleSince !== null) {
        const now = Date.now();
        remaining = Math.max(0, remaining - (now - visibleSince));
        visibleSince = now;
      }
      invite.hidden = !engaged || remaining > 0 || mode() === 'browser' || Boolean(isBusy());
      if (remaining > 0 && visibleSince !== null && !printing) timer = window.setTimeout(checkInvite, remaining);
    }
    function setExpanded(value) {
      triggers.forEach(button => button.setAttribute('aria-expanded', String(value)));
    }
    function close() {
      if (typeof dialog.close === 'function' && dialog.open) dialog.close();
      else dialog.removeAttribute('open');
      setExpanded(false);
      let target = returnFocus;
      const visible = node => node && !node.hidden && node.getClientRects && node.getClientRects().length;
      // A menu may have closed or the invitation may be hidden since opening.
      if (!visible(target) || (target.closest && target.closest('[data-install-invite]'))) {
        target = triggers.find(button => visible(button) && !button.closest('[data-install-invite]'));
      }
      if (target && !isInstalled() && target.isConnected !== false && typeof target.focus === 'function') target.focus({ preventScroll: true });
      returnFocus = null;
    }
    function dismiss() {
      remember();
      if (invite) invite.hidden = true;
      if (timer !== null) window.clearTimeout(timer);
      timer = null;
    }
    function open() {
      if (isInstalled()) return false;
      if (dialog.open) return true;
      returnFocus = document.activeElement;
      dismiss();
      if (status) status.textContent = '';
      render();
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      setExpanded(true);
      const initial = dialog.querySelector('[data-install-close]');
      if (initial) initial.focus();
      return true;
    }

    triggers.forEach(button => button.addEventListener('click', event => { event.preventDefault(); open(); }));
    root.querySelectorAll('[data-install-dismiss]').forEach(button => button.addEventListener('click', dismiss));
    root.querySelectorAll('[data-install-close]').forEach(button => button.addEventListener('click', close));
    dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
    dialog.addEventListener('close', () => { setExpanded(false); });
    dialog.addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.preventDefault(); close(); }
      if (event.key !== 'Tab') return;
      const items = Array.from(dialog.querySelectorAll('button, a[href], input, select, textarea, [tabindex="0"]'))
        .filter(item => !item.disabled && !item.closest('[hidden]') && item.getClientRects().length);
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    });
    if (promptButton) promptButton.addEventListener('click', async () => {
      if (!pendingPrompt || prompting || isInstalled()) return;
      const event = pendingPrompt;
      pendingPrompt = null;
      prompting = true;
      promptButton.disabled = true;
      dismiss();
      try {
        const result = await event.prompt();
        const choice = event.userChoice ? await event.userChoice : result;
        if (isInstalled()) return;
        if (choice && choice.outcome === 'accepted') {
          if (status) status.textContent = 'Installation was requested. Complete any remaining browser steps to add the app.';
        }
        else if (status) status.textContent = 'Installation was cancelled. You can try again from your browser menu.';
      } catch (_) {
        if (!isInstalled() && status) status.textContent = 'The install prompt could not open. Try your browser menu, or reopen this help later.';
      } finally {
        prompting = false;
        promptButton.disabled = false;
        render();
      }
    });
    window.addEventListener('beforeinstallprompt', event => {
      if (typeof event.prompt !== 'function') return;
      event.preventDefault();
      if (pendingPrompt || prompting || isInstalled()) return;
      pendingPrompt = event;
      render();
      checkInvite();
    });
    window.addEventListener('appinstalled', () => {
      installed = true;
      pendingPrompt = null;
      dismiss();
      close();
      render();
    });
    document.addEventListener('visibilitychange', () => {
      if (visibleSince !== null) remaining = Math.max(0, remaining - (Date.now() - visibleSince));
      visibleSince = document.visibilityState === 'hidden' || printing ? null : Date.now();
      checkInvite();
    });
    document.addEventListener('focusin', checkInvite);
    document.addEventListener('focusout', () => window.setTimeout(checkInvite, 0));
    const engage = () => { engaged = true; checkInvite(); };
    document.addEventListener('pointerdown', engage, { once: true, passive: true });
    document.addEventListener('keydown', engage, { once: true });
    window.addEventListener('scroll', engage, { once: true, passive: true });
    document.addEventListener('click', () => window.setTimeout(checkInvite, 0));
    document.addEventListener('fullscreenchange', checkInvite);
    window.addEventListener('resize', checkInvite);
    window.addEventListener('beforeprint', () => {
      checkInvite();
      printing = true;
      visibleSince = null;
      checkInvite();
    });
    window.addEventListener('afterprint', () => {
      printing = false;
      visibleSince = document.visibilityState === 'hidden' ? null : Date.now();
      checkInvite();
    });
    if (window.visualViewport) window.visualViewport.addEventListener('resize', checkInvite);
    if (standalone && standalone.addEventListener) standalone.addEventListener('change', () => {
      if (isInstalled()) close();
      render();
      checkInvite();
    });
    api = { open, close, dismiss, canOpen: () => !isInstalled() };
    render();
    checkInvite();
    return api;
  }
  window.TokenizerAppInstall = {
    init,
    open: () => { const controller = init(); return controller ? controller.open() : false; },
    close: () => { const controller = init(); if (controller) controller.close(); },
    dismiss: () => { const controller = init(); if (controller) controller.dismiss(); },
    canOpen: () => { const controller = init(); return Boolean(controller && controller.canOpen()); }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
