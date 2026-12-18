// @vitest-environment happy-dom

import { afterEach, expect, it, vi } from "vitest";
import { installTouchActivationGuard, listenForOutsideActivation } from "../touchActivation";

const cleanup: Array<() => void> = [];
afterEach(() => { for (const stop of cleanup.splice(0)) stop(); });

function pointer(type: string, x = 0, id = 1, pointerType = "touch"): PointerEvent {
  return new PointerEvent(type, { pointerType, pointerId: id, isPrimary: id === 1, clientX: x, bubbles: true, cancelable: true });
}

function click(fromTouch = true, detail = 1): MouseEvent {
  const event = new MouseEvent("click", { bubbles: true, cancelable: true, detail });
  if (fromTouch) Object.defineProperty(event, "sourceCapabilities", { value: { firesTouchEvents: true } });
  return event;
}

it("blocks touch activation while down, after movement or cancel, but permits a fresh tap", () => {
  cleanup.push(installTouchActivationGuard(window));
  const button = document.createElement("button");
  document.body.append(button);
  cleanup.push(() => button.remove());
  const handler = vi.fn();
  button.addEventListener("click", handler);
  button.dispatchEvent(pointer("pointerdown"));
  expect(button.dispatchEvent(click())).toBe(false);
  expect(button.dispatchEvent(pointer("pointermove", 35))).toBe(true);
  button.dispatchEvent(pointer("pointerup", 35));
  expect(button.dispatchEvent(click())).toBe(false);

  button.dispatchEvent(pointer("pointerdown"));
  button.dispatchEvent(pointer("pointercancel"));
  expect(button.dispatchEvent(click())).toBe(false);

  button.dispatchEvent(pointer("pointerdown"));
  button.dispatchEvent(pointer("pointerup", 3));
  expect(button.dispatchEvent(click())).toBe(true);
  expect(handler).toHaveBeenCalledTimes(1);
});

it("does not trap mouse or keyboard when a finger is down", () => {
  cleanup.push(installTouchActivationGuard(window));
  document.body.dispatchEvent(pointer("pointerdown"));
  expect(document.body.dispatchEvent(click(false))).toBe(true);
  expect(document.body.dispatchEvent(click(true, 0))).toBe(true);
});

it("rejects a touch click after a multi-finger gesture", () => {
  cleanup.push(installTouchActivationGuard(window));
  document.body.dispatchEvent(pointer("pointerdown"));
  document.body.dispatchEvent(pointer("pointerdown", 0, 2));
  document.body.dispatchEvent(pointer("pointerup", 0, 2));
  document.body.dispatchEvent(pointer("pointerup"));
  expect(document.body.dispatchEvent(click())).toBe(false);
});

it("dismisses on completed touch click or mouse press, not on touch contact", () => {
  const outside = vi.fn();
  const stop = listenForOutsideActivation(document, outside);
  cleanup.push(stop);
  document.body.dispatchEvent(pointer("pointerdown"));
  document.body.dispatchEvent(pointer("pointercancel"));
  expect(outside).not.toHaveBeenCalled();
  document.body.dispatchEvent(click());
  expect(outside).toHaveBeenCalledTimes(1);
  document.body.dispatchEvent(pointer("pointerdown", 0, 1, "mouse"));
  document.body.dispatchEvent(click(false));
  expect(outside).toHaveBeenCalledTimes(2);
  stop();
  document.body.dispatchEvent(click());
  expect(outside).toHaveBeenCalledTimes(2);
});
