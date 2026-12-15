import type {
  CollectionReference,
  DocumentData,
  QueryConstraints,
} from "./firestore-types";
import type { FsMutableDocument } from "./types";
import { getErrorMessage } from "./utils";

import { useCollectionResult, useCollectionOnceResult } from "./use-result";

export function useCollection<T extends DocumentData>(
  collectionRef: CollectionReference<T>,
  ...queryConstraints: QueryConstraints
): [FsMutableDocument<T>[], false] | [undefined, true] {
  const { value: docs, error } = useCollectionResult(
    collectionRef,
    ...queryConstraints,
  );
  if (error) {
    throw new Error(
      `Failed to execute query on ${collectionRef.path}: ${getErrorMessage(error)}`,
    );
  }
  return docs ? [docs, false] : [undefined, true];
}

export function useCollectionOnce<T extends DocumentData>(
  collectionRef: CollectionReference<T>,
  ...queryConstraints: QueryConstraints
): [FsMutableDocument<T>[], false] | [undefined, true] {
  const { value: docs, error } = useCollectionOnceResult(
    collectionRef,
    ...queryConstraints,
  );
  if (error) {
    throw new Error(
      `Failed to execute query on ${collectionRef.path}: ${getErrorMessage(error)}`,
    );
  }
  return docs ? [docs, false] : [undefined, true];
}

export function useCollectionMaybe<T extends DocumentData>(
  collectionRef: CollectionReference<T>,
  ...queryConstraints: QueryConstraints
): [FsMutableDocument<T>[] | undefined, boolean] {
  const {
    value: docs,
    error,
    isLoading,
  } = useCollectionResult(collectionRef, ...queryConstraints);
  if (error) {
    throw new Error(
      `Failed to execute query on ${collectionRef.path}: ${getErrorMessage(error)}`,
    );
  }
  return [docs, isLoading];
}
