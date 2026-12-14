import { clsx, type ClassValue } from "clsx";
import { merge } from "./merge.ts";

/** Joins classes, a later one replacing an earlier of the same kind, the theme's own tokens included (`merge.ts`). */
export function cn(...inputs: ClassValue[]) {
  return merge(clsx(inputs));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WithoutChild<T> = T extends { child?: any } ? Omit<T, "child"> : T;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WithoutChildren<T> = T extends { children?: any } ? Omit<T, "children"> : T;
export type WithoutChildrenOrChild<T> = WithoutChildren<WithoutChild<T>>;
export type WithElementRef<T, U extends HTMLElement = HTMLElement> = T & { ref?: U | null };
