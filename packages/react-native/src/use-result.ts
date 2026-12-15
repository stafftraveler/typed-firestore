import { limit, type FirestoreError } from "@react-native-firebase/firestore";
import { useMemo } from "react";
import type {
  CollectionReference,
  DocumentData,
  DocumentReference,
  DocumentSnapshot,
  QueryConstraints,
  QuerySnapshot,
  SnapshotListenOptions,
} from "./firestore-types";
import {
  useCollection_fork,
  useCollectionOnce_fork,
  useDocument_fork,
  useDocumentOnce_fork,
} from "./fork";
import { makeMutableDocument } from "./make-mutable-document";
import { doc, query } from "./typed-modular";
import { snapshotExists } from "./utils";

/** A missing document and a failed read both finish loading. Only failures carry an error. */
export type ReadResult<T> = {
  value: T | undefined;
  isLoading: boolean;
  error: FirestoreError | undefined;
};

function useDocumentValue<T extends DocumentData>([
  snapshot,
  isLoading,
  error,
]: [
  DocumentSnapshot<T> | undefined,
  boolean,
  FirestoreError | undefined,
  ...unknown[],
]) {
  const value = useMemo(
    () =>
      snapshot && snapshotExists(snapshot)
        ? makeMutableDocument(snapshot)
        : undefined,
    [snapshot],
  );
  return { value, isLoading, error, snapshot };
}

export function useSpecificDocumentResult<T extends DocumentData>(
  reference?: DocumentReference<T>,
  snapshotListenOptions?: SnapshotListenOptions,
) {
  return useDocumentValue(
    useDocument_fork(reference, { snapshotListenOptions }),
  );
}

export function useSpecificDocumentOnceResult<T extends DocumentData>(
  reference?: DocumentReference<T>,
) {
  return useDocumentValue(useDocumentOnce_fork(reference));
}

export function useDocumentResult<T extends DocumentData>(
  collection: CollectionReference<T>,
  id?: string,
  options?: SnapshotListenOptions,
) {
  return useSpecificDocumentResult(
    id ? doc(collection, id) : undefined,
    options,
  );
}

export function useDocumentOnceResult<T extends DocumentData>(
  collection: CollectionReference<T>,
  id?: string,
) {
  return useSpecificDocumentOnceResult(id ? doc(collection, id) : undefined);
}

function collectionQuery<T extends DocumentData>(
  collection: CollectionReference<T>,
  constraints: QueryConstraints,
) {
  return constraints.length
    ? query(collection, ...constraints)
    : query(collection, limit(500));
}

function useCollectionValue<T extends DocumentData>([
  snapshot,
  isLoading,
  error,
]: [
  QuerySnapshot<T> | undefined,
  boolean,
  FirestoreError | undefined,
  ...unknown[],
]) {
  const value = useMemo(
    () => snapshot?.docs.map((item) => makeMutableDocument(item)),
    [snapshot],
  );
  return { value, isLoading, error };
}

export function useCollectionResult<T extends DocumentData>(
  collection: CollectionReference<T>,
  ...constraints: QueryConstraints
) {
  return useCollectionValue(
    useCollection_fork(collectionQuery(collection, constraints)),
  );
}

export function useCollectionOnceResult<T extends DocumentData>(
  collection: CollectionReference<T>,
  ...constraints: QueryConstraints
) {
  return useCollectionValue(
    useCollectionOnce_fork(collectionQuery(collection, constraints)),
  );
}
