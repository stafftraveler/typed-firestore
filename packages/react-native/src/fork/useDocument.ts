import { getDoc, onDocSnapshot } from "../firestore";
import { useCallback, useEffect, useMemo, useRef } from "react";
import type {
  DocumentData,
  DocumentReference,
  DocumentSnapshot,
} from "~/firestore-types";
import { snapshotExists } from "~/utils";
import {
  isRefEqual,
  useIsFirestoreRefEqual,
  useIsMounted,
  useLoadingValue,
} from "./helpers";
import type {
  DataOptions,
  DocumentDataHook,
  DocumentDataOnceHook,
  DocumentHook,
  DocumentOnceHook,
  OnceDataOptions,
  OnceOptions,
  Options,
} from "./types";

export const useDocument_fork = <T extends DocumentData>(
  docRef?: DocumentReference<T>,
  options?: Options,
): DocumentHook<T> => {
  const { error, loading, reset, setError, setValue, value } = useLoadingValue<
    DocumentSnapshot<T>,
    Error
  >();
  const ref = useIsFirestoreRefEqual(docRef, reset);

  useEffect(() => {
    if (!ref.current) {
      setValue(undefined);
      return;
    }
    let active = true;
    const onNext = (snapshot: DocumentSnapshot<T>) => {
      if (active) setValue(snapshot);
    };
    const onError = (error: Error) => {
      if (active) setError(error);
    };
    const unsubscribe = onDocSnapshot(
      ref.current,
      options?.snapshotListenOptions,
      onNext,
      onError,
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [
    ref.current,
    options?.snapshotListenOptions?.includeMetadataChanges,
    options?.snapshotListenOptions?.source,
  ]);

  /** The comparison ref updates in an effect, one render after the prop. */
  if (!isRefEqual(docRef, ref.current)) return [undefined, true, undefined];
  return [value, loading, error];
};

export function useDocumentOnce_fork<T extends DocumentData>(
  docRef?: DocumentReference<T>,
  options?: OnceOptions,
): DocumentOnceHook<T> {
  const { error, loading, reset, setError, setValue, value } = useLoadingValue<
    DocumentSnapshot<T>,
    Error
  >();
  const isMounted = useIsMounted();
  const ref = useIsFirestoreRefEqual(docRef, reset);

  const generation = useRef(0);
  const reloadData = useCallback(async () => {
    const request = ++generation.current;
    const reference = ref.current;
    if (!reference) {
      setValue(undefined);
      return;
    }

    try {
      const result = await getDoc(reference, options?.getOptions?.source);
      if (isMounted.current && request === generation.current) setValue(result);
    } catch (error) {
      if (
        isMounted.current &&
        request === generation.current &&
        error instanceof Error
      ) {
        setError(error);
      }
    }
  }, [ref, options?.getOptions?.source, isMounted, setValue, setError]);

  useEffect(() => {
    void reloadData();
    return () => {
      generation.current++;
    };
  }, [ref.current, reloadData]);

  if (!isRefEqual(docRef, ref.current))
    return [undefined, true, undefined, reloadData];
  return [value, loading, error, reloadData];
}

export function useDocumentData_fork<T extends DocumentData>(
  docRef?: DocumentReference<T>,
  options?: DataOptions,
): DocumentDataHook<T> {
  const [snapshot, loading, error] = useDocument_fork<T>(docRef, options);

  const value = getValueFromSnapshot(snapshot);

  return [value, loading, error];
}

export function useDocumentDataOnce_fork<T extends DocumentData>(
  docRef?: DocumentReference<T>,
  options?: OnceDataOptions,
): DocumentDataOnceHook<T> {
  const [snapshot, loading, error, reloadData] = useDocumentOnce_fork<T>(
    docRef,
    options,
  );

  const value = getValueFromSnapshot<T>(snapshot);

  return [value, loading, error, reloadData];
}

const getValueFromSnapshot = <T extends DocumentData>(
  snapshot: DocumentSnapshot<T> | undefined,
  initialValue?: T,
): T | undefined => {
  return useMemo(
    () =>
      snapshot && snapshotExists(snapshot) ? snapshot.data() : initialValue,
    [snapshot, initialValue],
  );
};
