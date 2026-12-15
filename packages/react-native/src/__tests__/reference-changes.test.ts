import { act } from "react";
import { expect, it, vi } from "vitest";
import { getDoc, onSnapshot } from "@react-native-firebase/firestore";
import type { DocumentReference, DocumentSnapshot } from "../firestore-types";
import { useDocument_fork, useDocumentOnce_fork } from "../fork";
import { renderHook } from "./render-hook";

const a = { path: "items/a" } as DocumentReference;
const b = { path: "others/a" } as DocumentReference;
const first = { ref: a } as DocumentSnapshot;
const second = { ref: b } as DocumentSnapshot;

it("masks previous state during render and ignores callbacks after cleanup", async () => {
  let ref = a;
  const unsubscribe = vi.fn();
  const listeners: {
    next: (snapshot: DocumentSnapshot) => void;
    fail: (error: Error) => void;
  }[] = [];
  vi.mocked(onSnapshot).mockImplementation(((
    _target: unknown,
    next: (typeof listeners)[number]["next"],
    fail: (typeof listeners)[number]["fail"],
  ) => {
    listeners.push({ next, fail });
    return unsubscribe;
  }) as unknown as typeof onSnapshot);
  const renders: unknown[] = [];
  const hook = await renderHook(() => {
    const value = useDocument_fork(ref);
    renders.push(value);
    return value;
  });
  await act(async () => listeners[0]!.fail(new Error("denied")));
  ref = b;
  renders.length = 0;
  await hook.rerender();
  expect(renders[0]).toEqual([undefined, true, undefined]);
  expect(unsubscribe).toHaveBeenCalledTimes(1);
  await act(async () => {
    listeners[1]!.next(second);
    listeners[0]!.next(first);
    listeners[0]!.fail(new Error("stale"));
  });
  expect(hook.current).toEqual([second, false, undefined]);
});

it.each(["resolve", "reject"])(
  "ignores a late %s after the replacement read completed",
  async (outcome) => {
    const pending = Promise.withResolvers<DocumentSnapshot>();
    vi.mocked(getDoc)
      .mockReturnValueOnce(pending.promise)
      .mockResolvedValueOnce(second);
    let ref = a;
    const hook = await renderHook(() => useDocumentOnce_fork(ref));
    ref = b;
    await hook.rerender();
    await act(async () => {
      if (outcome === "resolve") pending.resolve(first);
      else pending.reject(new Error("stale"));
    });
    expect(hook.current.slice(0, 3)).toEqual([second, false, undefined]);
  },
);

it("retains a native rejection even when it comes from another JS realm", async () => {
  const failure = {
    code: "permission-denied",
    message: "Denied",
    name: "Error",
  };
  vi.mocked(getDoc).mockRejectedValueOnce(failure);
  const hook = await renderHook(() => useDocumentOnce_fork(a));
  expect(hook.current[1]).toBe(false);
  expect(hook.current[2]).toBe(failure);
});
