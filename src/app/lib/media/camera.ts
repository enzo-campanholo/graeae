// The camera of a webcam share, as pure rules both media clients use: which control the
// sharer is offered, which camera a new share starts with, and how a live share goes from one
// camera to another. Which way a camera faces is the browser's to say (`facingMode`): a phone
// has a front and a back one, and a desktop's cameras face neither way.

/** The way a phone's camera faces: "front" is the one that shows whoever holds it. */
export type Facing = "front" | "back";

/** One of the device's cameras, as the browser lists it. */
export interface Camera {
  /** The browser's id for it, kept across visits, and this instance's alone. */
  id: string;
  /** The name to list it by, or "" when the browser gives none. */
  name: string;
  /** The way it faces, null for neither; undefined in a browser whose list does not say. */
  facing?: Facing | null | undefined;
}

/** The camera a live webcam share is on. */
export interface LiveCamera {
  id: string | null;
  facing: Facing | null;
}

/** A camera to open: one by its id, or whichever faces a way. */
export type CameraWanted = { id: string } | { facing: Facing };

/** What the sharer is offered: the other way round on a phone, the other camera of two, or a list of more. */
export type CameraChoice =
  | { by: "turn"; to: Facing }
  | { by: "other"; to: Camera }
  | { by: "list"; cameras: readonly Camera[]; live: string | null };

/** The choice kept on the device, as text: a way to face, or a camera's id. */
export const keptCamera = (wanted: CameraWanted): string => ("id" in wanted ? wanted.id : wanted.facing);

/** The choice kept as `text`, or null when none is. No browser gives a camera a way to face for its id. */
export function wantedCamera(text: string | null): CameraWanted | null {
  if (!text) return null;
  return text === "front" || text === "back" ? { facing: text } : { id: text };
}

/** The way a browser's `facingMode` faces. */
export function facingOf(mode: string | undefined): Facing | null {
  return mode === "user" ? "front" : mode === "environment" ? "back" : null;
}

/** A camera's `label` without the USB numbers Chromium ends it with: "HD Webcam (046d:082d)". */
export function cameraName(label: string): string {
  return label.replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)$/i, "");
}

/**
 * What the sharer of a webcam on `live` is offered, of `cameras`; null with no other camera.
 * A phone is turned, however many lenses it lists on its back. Where one of the cameras faces
 * neither way, or the browser does not say, or none faces the other way, turning might not
 * reach them all, or reach none: they are offered by name.
 */
export function cameraChoice(live: LiveCamera, cameras: readonly Camera[]): CameraChoice | null {
  if (cameras.length < 2) return null;
  if (live.facing !== null) {
    const to: Facing = live.facing === "front" ? "back" : "front";
    if (cameras.every(({ facing }) => facing) && cameras.some(({ facing }) => facing === to)) return { by: "turn", to };
  }
  const others = cameras.filter(({ id }) => id !== live.id);
  if (others.length === 1) return { by: "other", to: others[0]! };
  return { by: "list", cameras, live: live.id };
}

/** The name of an error, whatever it is: `OverconstrainedError` is no `DOMException` in every browser. */
const nameOf = (error: unknown) => (error as { name?: unknown } | null | undefined)?.name;

/** Whether `error` says the camera asked for is not there. */
export const isGone = (error: unknown) => nameOf(error) === "OverconstrainedError" || nameOf(error) === "NotFoundError";

/**
 * Opens the camera a new share starts with, through `open`: the one last chosen on this
 * device, or the browser's own pick (null) when none was or it is no longer there. One that is
 * there and does not start is not swapped for another, which might show what it was chosen to hide.
 */
export async function openWebcam<Taken>(open: (wanted: CameraWanted | null) => Promise<Taken>, chosen: CameraWanted | null): Promise<Taken> {
  if (chosen === null) return open(null);
  try {
    return await open(chosen);
  } catch (error) {
    if (!isGone(error)) throw error;
    return open(null);
  }
}

/** A live webcam share, as a switch of its camera changes it. */
export interface CameraSwitch<Taken> {
  /** The camera it is on as the switch starts. */
  live: LiveCamera;
  /** Starts a camera. */
  open(wanted: CameraWanted): Promise<Taken>;
  /**
   * Sends what `open` took in place of what is sent now, then lets go of that. Lets go of
   * what was taken instead, once the share is stopped, or when it throws.
   */
  use(taken: Taken): Promise<void>;
  /** Lets go of the camera now, the share going on with no picture. */
  release(): void;
  /** Whether the share has no camera: let go of, or ended by the browser. */
  over(): boolean;
  /** Whether the share was stopped meanwhile. */
  stopped(): boolean;
  /** The share has no camera left: it ends as one whose camera is unplugged does. */
  end(): void;
}

/**
 * Takes a live share to the camera `wanted`. The new one starts before the old one is let go
 * of, so the picture only changes. A phone may refuse a second camera while one is on (as a
 * camera something else holds, or by running out of time): there, where the live one faces a
 * way, the old one is let go of first. Throws why the new one did not start, the share then
 * being on the old one, taken back if it was let go of, or over if that is gone too.
 */
export async function switchCamera<Taken>(wanted: CameraWanted, share: CameraSwitch<Taken>): Promise<void> {
  const { live } = share;
  const take = async (camera: CameraWanted) => share.use(await share.open(camera));
  try {
    await take(wanted);
  } catch (error) {
    if (share.stopped()) return;
    let why = error;
    if (live.facing !== null && ["NotReadableError", "AbortError"].includes(String(nameOf(error)))) {
      share.release();
      try {
        return await take(wanted);
      } catch (again) {
        why = again;
      }
    }
    if (share.stopped()) return;
    const before: CameraWanted | null = live.id !== null ? { id: live.id } : live.facing !== null ? { facing: live.facing } : null;
    if (share.over() && before) await take(before).catch(() => undefined);
    throw why;
  } finally {
    if (!share.stopped() && share.over()) share.end();
  }
}
