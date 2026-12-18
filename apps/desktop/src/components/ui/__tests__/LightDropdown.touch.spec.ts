// @vitest-environment happy-dom

import { createApp, h, nextTick } from "vue";
import { expect, it, vi } from "vitest";
import LightDropdown from "@/components/ui/LightDropdown.vue";

it("does not choose a dropdown option on contact or a cancelled swipe", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  const changed = vi.fn();
  const app = createApp({
    render: () => h(LightDropdown, {
      modelValue: "a",
      items: [{ label: "A", value: "a" }, { label: "B", value: "b" }],
      "onUpdate:modelValue": changed,
    }),
  });
  try {
    app.mount(host);
    host.querySelector("button")!.click();
    await nextTick();
    const option = document.querySelectorAll<HTMLButtonElement>("[role=menuitem]")[1]!;
    const start = new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerType: "touch", pointerId: 1 });
    expect(option.dispatchEvent(start)).toBe(true);
    await nextTick();
    expect(changed).not.toHaveBeenCalled();
    option.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerType: "touch", pointerId: 1 }));
    expect(changed).not.toHaveBeenCalled();
    expect(option.isConnected).toBe(true);

    option.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
    await nextTick();
    expect(changed).toHaveBeenCalledExactlyOnceWith("b");
    expect(option.isConnected).toBe(false);
  } finally {
    app.unmount();
    host.remove();
  }
});
