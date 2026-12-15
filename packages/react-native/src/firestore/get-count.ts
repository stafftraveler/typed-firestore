import { getCountFromServer } from "@react-native-firebase/firestore";
import type { DocumentData, Query } from "../firestore-types";
import { MiddlewareManager } from "./middleware-manager";

const manager = new MiddlewareManager<
  { query: Query },
  ReturnType<typeof getCountFromServer>
>(({ query }) => getCountFromServer(query));

export function getCount<T extends DocumentData>(query: Query<T>) {
  return manager.run({ query: query as Query });
}

export function experimental_registerGetCountMiddleware(
  middleware: Parameters<(typeof manager)["use"]>[0],
) {
  return manager.use(middleware);
}
