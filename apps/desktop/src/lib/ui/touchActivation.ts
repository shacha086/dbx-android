/** Android WebView exposes pointerType on click in newer versions and
 * sourceCapabilities on compatibility mouse events in older ones. */
export function isTouchActivation(event: MouseEvent): boolean {
  const input = event as MouseEvent & {
    pointerType?: string;
    sourceCapabilities?: { firesTouchEvents?: boolean };
  };
  return input.pointerType === "touch" || input.sourceCapabilities?.firesTouchEvents === true;
}

/** Keep desktop press-to-dismiss, but let touch scrolling finish without
 * dismissing a popup merely because contact began somewhere outside. */
export function listenForOutsideActivation(target: Document | Window, listener: (event: MouseEvent) => void): () => void {
  const onPress = (event: Event) => {
    const input = event as PointerEvent;
    if (!isTouchActivation(input)) listener(input);
  };
  const onClick = (event: Event) => {
    const input = event as MouseEvent;
    if (isTouchActivation(input)) listener(input);
  };
  target.addEventListener("pointerdown", onPress, true);
  target.addEventListener("click", onClick, true);
  return () => {
    target.removeEventListener("pointerdown", onPress, true);
    target.removeEventListener("click", onClick, true);
  };
}

/** Reject touch-derived activations from an unfinished or cancelled gesture.
 * Never consumes touch/pointer events themselves, so native scrolling, input,
 * sliders and drag handles continue to see the full event stream. */
export function installTouchActivationGuard(target: Window): () => void {
  const thresholdPx = 12;
  const active = new Map<number, { x: number; y: number; invalid: boolean }>();
  let lastEnd: { invalid: boolean; time: number } | undefined;
  const down = (event: PointerEvent) => {
    if (event.pointerType !== "touch") return;
    const multi = active.size > 0 || event.isPrimary === false;
    if (multi) for (const contact of active.values()) contact.invalid = true;
    active.set(event.pointerId, { x: event.clientX, y: event.clientY, invalid: multi });
    lastEnd = undefined;
  };
  const move = (event: PointerEvent) => {
    const contact = active.get(event.pointerId);
    if (contact && Math.hypot(event.clientX - contact.x, event.clientY - contact.y) > thresholdPx) contact.invalid = true;
  };
  const end = (event: PointerEvent) => {
    if (event.pointerType !== "touch") return;
    move(event);
    const contact = active.get(event.pointerId);
    if (!contact) return;
    active.delete(event.pointerId);
    lastEnd = { invalid: contact.invalid || event.type === "pointercancel", time: event.timeStamp };
  };
  const reset = () => {
    active.clear();
    lastEnd = undefined;
  };
  const click = (event: MouseEvent) => {
    if (!isTouchActivation(event) || event.detail === 0) return;
    const recentCancelled = lastEnd?.invalid && event.timeStamp - lastEnd.time < 700;
    if (!active.size && !recentCancelled) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  target.addEventListener("pointerdown", down, true);
  target.addEventListener("pointermove", move, true);
  target.addEventListener("pointerup", end, true);
  target.addEventListener("pointercancel", end, true);
  target.addEventListener("blur", reset);
  target.addEventListener("click", click, true);
  return () => {
    target.removeEventListener("pointerdown", down, true);
    target.removeEventListener("pointermove", move, true);
    target.removeEventListener("pointerup", end, true);
    target.removeEventListener("pointercancel", end, true);
    target.removeEventListener("blur", reset);
    target.removeEventListener("click", click, true);
    reset();
  };
}
