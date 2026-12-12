/**
 * Accessibility safety net: many forms render a bare <label> next to a
 * control without htmlFor/id, so screen readers and browser autofill can't
 * tell what the field is. This links each unlinked label to the single
 * form control that follows it (as a sibling, or inside the next sibling).
 * Labels that wrap their control, or already have `for`, are left alone.
 */
const CONTROL = 'input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, textarea';
let counter = 0;

function link(root: ParentNode) {
  root.querySelectorAll<HTMLLabelElement>('label:not([for])').forEach((label) => {
    if (label.querySelector(CONTROL)) return; // implicit association
    let sib = label.nextElementSibling;
    while (sib && sib.tagName === 'LABEL') sib = sib.nextElementSibling;
    if (!sib) return;
    const controls = sib.matches(CONTROL) ? [sib] : Array.from(sib.querySelectorAll(CONTROL));
    if (controls.length !== 1) return;
    const control = controls[0] as HTMLElement;
    if (!control.id) control.id = `fld-${++counter}`;
    label.htmlFor = control.id;
  });
}

export function startLabelLinking(): () => void {
  if (typeof document === 'undefined') return () => {};
  let queued = false;
  const run = () => {
    queued = false;
    link(document);
  };
  const observer = new MutationObserver(() => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(run);
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
  run();
  return () => observer.disconnect();
}
