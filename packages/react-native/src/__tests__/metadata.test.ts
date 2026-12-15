import { act } from "react";
import { expect, expectTypeOf, it, vi } from "vitest";
import { onSnapshot } from "@react-native-firebase/firestore";
import {
  type CollectionReference,
  type DocumentSnapshot,
  useDocumentResult,
} from "../index";
import { renderHook } from "./render-hook";

it.each([true, false])(
  "delivers metadata-only updates when exists is %s",
  async (exists) => {
    const items = { path: "items" } as CollectionReference<{ price: number }>;
    const unsubscribe = vi.fn();
    vi.mocked(onSnapshot).mockClear().mockReturnValue(unsubscribe);
    let includeMetadataChanges = true;
    const hook = await renderHook(() =>
      useDocumentResult(items, "a", { includeMetadataChanges }),
    );
    expectTypeOf(hook.current.snapshot).toEqualTypeOf<
      DocumentSnapshot<{ price: number }> | undefined
    >();
    const call = vi.mocked(onSnapshot).mock.calls[0]!;
    expect(call[1]).toEqual({ includeMetadataChanges: true });
    const emit = call[2] as (value: unknown) => void;
    const data = exists ? { price: 1 } : undefined;
    for (const fromCache of [true, false]) {
      await act(async () =>
        emit({
          exists: () => exists,
          data: () => data,
          metadata: { fromCache },
        }),
      );
      expect(hook.current.snapshot?.metadata.fromCache).toBe(fromCache);
      expect(hook.current.value?.data).toEqual(data);
    }
    expect(onSnapshot).toHaveBeenCalledTimes(1);
    includeMetadataChanges = false;
    await hook.rerender();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
    expect(onSnapshot).toHaveBeenCalledTimes(2);
  },
);
