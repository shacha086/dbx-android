import { computed, inject, type InjectionKey, type Ref } from "vue";

type Placement = "left" | "right" | "top" | "bottom";
export const compactWorkbenchKey: InjectionKey<Readonly<Ref<boolean>>> = Symbol("compactWorkbench");

export function compactTabPlacement(placement: Placement, compact: boolean): Placement {
  return compact ? "top" : placement;
}

export function useWorkbenchTabLayout(placement: () => Placement) {
  const compact = inject(compactWorkbenchKey, undefined);
  return { compact, placement: computed(() => compactTabPlacement(placement(), compact?.value ?? false)) };
}
