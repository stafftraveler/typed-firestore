import type { DocumentData, DocumentReference } from "./firestore-types";
import type { FsMutableDocument } from "./types.js";

import {
  useSpecificDocumentResult,
  useSpecificDocumentOnceResult,
} from "./use-result";

export function useSpecificDocument<T extends DocumentData>(
  documentRef: DocumentReference<T>,
): [FsMutableDocument<T>, false] | [undefined, true] {
  const { value: document, error } = useSpecificDocumentResult(documentRef);
  if (error) {
    throw error;
  }
  return document ? [document, false] : [undefined, true];
}

/** A version of useDocument that doesn't throw when the document doesn't exist. */
export function useSpecificDocumentMaybe<T extends DocumentData>(
  documentRef: DocumentReference<T>,
): [FsMutableDocument<T> | undefined, boolean] {
  const {
    value: document,
    error,
    isLoading,
  } = useSpecificDocumentResult(documentRef);
  if (error) {
    throw error;
  }
  return [document, isLoading];
}

export function useSpecificDocumentData<T extends DocumentData>(
  documentRef: DocumentReference<T>,
): [T, false] | [undefined, true] {
  const [document, isLoading] = useSpecificDocument(documentRef);

  return isLoading ? [undefined, true] : [document.data, false];
}

export function useSpecificDocumentDataMaybe<T extends DocumentData>(
  documentRef: DocumentReference<T>,
): [T | undefined, boolean] {
  const [document, isLoading] = useSpecificDocumentMaybe(documentRef);
  return [document?.data, isLoading];
}

export function useSpecificDocumentOnce<T extends DocumentData>(
  documentRef: DocumentReference<T>,
): [FsMutableDocument<T>, false] | [undefined, true] {
  const { value: document, error } = useSpecificDocumentOnceResult(documentRef);
  if (error) {
    throw error;
  }
  return document ? [document, false] : [undefined, true];
}

export function useSpecificDocumentDataOnce<T extends DocumentData>(
  documentRef: DocumentReference<T>,
): [T, false] | [undefined, true] {
  const [document, isLoading] = useSpecificDocumentOnce(documentRef);

  return isLoading ? [undefined, true] : [document.data, false];
}
