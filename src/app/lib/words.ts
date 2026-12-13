// Small pieces of the app's language that more than one page uses, delegated to the
// active locale's catalog.

import { t, type Part } from "./i18n/index.svelte.ts";

export type { Part };

/** Who is watching one of your shares, in parts so the names can stand out. */
export function watchersLine(names: readonly string[]): Part[] {
  return t().words.watchersLine(names);
}

/** Gigabytes as the owner's meter shows them: whole from 10 up, to a tenth below. */
export function gigabytes(value: number): string {
  return t().words.gigabytes(value);
}

/** A whole number formatted for the active locale (e.g. "1,000" / "1.000"). */
export function wholeNumber(value: number): string {
  return t().words.wholeNumber(value);
}

/** A list of names as a sentence (e.g. "A, B and C" / "A, B e C"), names set apart for `<bdi>`. */
export function andList(names: readonly string[]): Part[] {
  return t().words.andList(names);
}

/** How long until a moment, as an invite's expiry is shown (e.g. "in 7 days" / "em 7 dias"). */
export function timeLeft(until: number, now: number): string {
  return t().words.timeLeft(until, now);
}

/** The same, as an invite's line in a list puts it (e.g. "7 days left" / "7 dias restantes"). */
export function timeRemaining(until: number, now: number): string {
  return t().words.timeRemaining(until, now);
}

/** How long ago a moment was, as a device's last use is shown. */
export function timeAgo(at: number, now: number): string {
  return t().words.timeAgo(at, now);
}

/** A device as its member knows it: "Chrome on Windows" / "Chrome no Windows". */
export function deviceLabel(browser: string, os: string): string {
  return t().words.deviceLabel(browser, os);
}

/** Dollars as the owner reads a cost, to the cent. */
export function dollars(value: number): string {
  return t().words.dollars(value);
}

/** A UTC calendar day without weekday (e.g. "15 December" / "15 de dezembro"). */
export function day(ms: number): string {
  return t().words.day(ms);
}

/** Who is present in a room, as the list of rooms shows it: up to six names, then how many more, names set apart for `<bdi>`. */
export function namesLine(names: readonly string[]): Part[] {
  return t().words.namesLine(names);
}
