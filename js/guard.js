// The Inner Circle 0.4.8: keyboard guard.
// Cause of the "delete/backspace does nothing" bug: handlers written as  el.onkeydown = e => e.key === 'Enter' && go()
// return false for every other key, and an on-event handler that returns false cancels the key. Android keyboards send
// Backspace as a real keydown (letters arrive through the IME), so only delete was blocked on the phone.
// The handlers are fixed, and this guard makes sure no onkeydown/onkeypress/onkeyup handler on a field can cancel a key by returning false.
(function () {
  'use strict';
  ['onkeydown', 'onkeypress', 'onkeyup'].forEach(function (p) {
    var d = Object.getOwnPropertyDescriptor(HTMLElement.prototype, p); if (!d || !d.set) return;
    Object.defineProperty(HTMLElement.prototype, p, {
      configurable: true, enumerable: d.enumerable,
      get: function () { return d.get.call(this); },
      set: function (fn) { d.set.call(this, typeof fn === 'function' ? function (e) { var r = fn.call(this, e); return r === false ? undefined : r; } : fn); }
    });
  });
})();
