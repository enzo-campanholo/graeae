// Choosing the camera of a webcam share: which control the sharer is offered, which camera a
// new share starts with, and what is live after a switch that works or fails. The browser is a
// stand-in that opens cameras by name and says no the way Chromium does.

import { describe, expect, it } from "vitest";
import { cameraChoice, cameraName, facingOf, keptCamera, openWebcam, switchCamera, wantedCamera, type Camera, type CameraWanted, type LiveCamera } from "../src/app/lib/media/camera.ts";

const desk: Camera = { id: "desk", name: "Desk", facing: null };
const lid: Camera = { id: "lid", name: "Lid", facing: null };
const obs: Camera = { id: "obs", name: "OBS Virtual Camera", facing: null };
const front: Camera = { id: "front", name: "camera2 1, facing front", facing: "front" };
const back: Camera = { id: "back", name: "camera2 0, facing back", facing: "back" };
const wide: Camera = { id: "wide", name: "camera2 2, facing back", facing: "back" };

const liveOn = ({ id, facing }: Camera): LiveCamera => ({ id, facing: facing ?? null });

describe("what the sharer is offered", () => {
  it("is nothing with one camera, or none", () => {
    expect(cameraChoice(liveOn(desk), [])).toBeNull();
    expect(cameraChoice(liveOn(desk), [desk])).toBeNull();
  });

  it("is the other one with two cameras", () => {
    expect(cameraChoice(liveOn(desk), [desk, lid])).toEqual({ by: "other", to: lid });
    expect(cameraChoice(liveOn(lid), [desk, lid])).toEqual({ by: "other", to: desk });
  });

  it("is a list with three, or with two and no telling which one is live", () => {
    expect(cameraChoice(liveOn(lid), [desk, lid, obs])).toEqual({ by: "list", cameras: [desk, lid, obs], live: "lid" });
    expect(cameraChoice({ id: null, facing: null }, [desk, lid])).toEqual({ by: "list", cameras: [desk, lid], live: null });
  });

  it("is front and back on a phone, however many lenses its back has", () => {
    expect(cameraChoice(liveOn(front), [back, front])).toEqual({ by: "turn", to: "back" });
    expect(cameraChoice(liveOn(front), [back, front, wide])).toEqual({ by: "turn", to: "back" });
    expect(cameraChoice(liveOn(wide), [back, front, wide])).toEqual({ by: "turn", to: "front" });
  });

  it("is by name in a browser that says which way the live camera faces but not the others, as turning may reach none", () => {
    // Firefox, on a laptop whose own camera faces its user, with a second one plugged in.
    const [own, usb, phone] = [front, desk, back].map((camera) => ({ ...camera, facing: undefined }));
    expect(cameraChoice(liveOn(front), [own!, usb!])).toEqual({ by: "other", to: usb });
    expect(cameraChoice(liveOn(front), [own!, usb!, phone!])).toMatchObject({ by: "list" });
  });

  it("is by name where turning would leave a camera out of reach, or there is none on the other side", () => {
    expect(cameraChoice(liveOn(front), [front, back, desk])).toMatchObject({ by: "list" });
    expect(cameraChoice(liveOn(back), [back, wide])).toEqual({ by: "other", to: wide });
  });

  it("reads the browser's facing mode, and leaves the USB numbers out of a name", () => {
    expect(["user", "environment", "left", undefined].map(facingOf)).toEqual(["front", "back", null, null]);
    expect(cameraName("HD Pro Webcam C920 (046d:082d)")).toBe("HD Pro Webcam C920");
    expect(cameraName("camera2 0, facing back")).toBe("camera2 0, facing back");
  });
});

const held = new DOMException("Could not start video source", "NotReadableError");
const gone = new DOMException("", "OverconstrainedError");
const none = new DOMException("Requested device not found", "NotFoundError");
const refused = new DOMException("Permission denied", "NotAllowedError");

describe("the camera a share starts with", () => {
  /** Opens `chosen` where each camera fails as `fails` says, the browser's own pick as "any". */
  async function started(kept: string | null, fails: Record<string, DOMException> = {}) {
    const asked: string[] = [];
    const name = async (wanted: CameraWanted | null) => {
      const one = wanted === null ? "any" : "id" in wanted ? wanted.id : wanted.facing;
      asked.push(one);
      if (fails[one]) throw fails[one];
      return one;
    };
    const live = await openWebcam(name, wantedCamera(kept)).catch((error: unknown) => error);
    return { live, asked };
  }

  it("is the browser's own until one is chosen, then the chosen one", async () => {
    expect(await started(null)).toEqual({ live: "any", asked: ["any"] });
    expect(await started("desk")).toEqual({ live: "desk", asked: ["desk"] });
  });

  it("is whichever faces the way last chosen on a phone, whose ids may change", async () => {
    expect(keptCamera({ facing: "back" })).toBe("back");
    expect(keptCamera({ id: "desk" })).toBe("desk");
    expect((await started("back")).live).toBe("back");
    expect((await started("back", { back: gone })).live).toBe("any");
  });

  it("is the browser's own once the chosen one is no longer there", async () => {
    expect((await started("desk", { desk: gone })).live).toBe("any");
    expect((await started("desk", { desk: none })).live).toBe("any");
  });

  it("is not another one when the chosen one is there and does not start", async () => {
    expect(await started("desk", { desk: held })).toEqual({ live: held, asked: ["desk"] });
    expect(await started("desk", { desk: refused })).toEqual({ live: refused, asked: ["desk"] });
  });
});

describe("switching the camera of a live share", () => {
  /** A share live on `live`, on a device whose cameras fail as `fails` says; with `oneAtATime`, none opens while another is on. */
  function sharing(live: Camera, { fails = {}, oneAtATime = false }: { fails?: Record<string, DOMException>; oneAtATime?: boolean } = {}) {
    const share = { live: liveOn(live), on: live.id as string | null, sent: [live.id], opened: [] as string[], released: 0, ended: false, stopped: false, during: () => undefined as void };
    const run = (wanted: CameraWanted) =>
      switchCamera(wanted, {
        live: share.live,
        open: async (asked) => {
          const id = "id" in asked ? asked.id : asked.facing;
          share.opened.push(id);
          share.during();
          if (oneAtATime && share.on !== null) throw held;
          if (fails[id]) throw fails[id];
          return id;
        },
        use: async (id) => {
          if (share.stopped) return;
          share.on = id;
          share.sent.push(id);
        },
        release: () => {
          share.on = null;
          share.released++;
        },
        over: () => share.on === null,
        stopped: () => share.stopped,
        end: () => (share.ended = true),
      });
    return { share, run };
  }

  it("takes the new one, and never lets go of the old one first", async () => {
    const { share, run } = sharing(desk);
    await run({ id: "lid" });
    expect(share).toMatchObject({ on: "lid", sent: ["desk", "lid"], opened: ["lid"], released: 0, ended: false });
  });

  it("leaves the old one live when the new one does not start, and says why", async () => {
    const { share, run } = sharing(desk, { fails: { lid: held } });
    await expect(run({ id: "lid" })).rejects.toBe(held);
    expect(share).toMatchObject({ on: "desk", sent: ["desk"], opened: ["lid"], ended: false });
  });

  it("lets the old one go first on a phone that opens one camera at a time", async () => {
    const { share, run } = sharing(front, { oneAtATime: true });
    await run({ facing: "back" });
    expect(share).toMatchObject({ on: "back", sent: ["front", "back"], released: 1, ended: false });
  });

  it("takes the old one back when the new one then fails", async () => {
    const { share, run } = sharing(front, { oneAtATime: true, fails: { back: held } });
    await expect(run({ facing: "back" })).rejects.toBe(held);
    expect(share).toMatchObject({ on: "front", sent: ["front", "front"], ended: false });
  });

  it("ends the share when there is no camera left to go back to", async () => {
    const { share, run } = sharing(front, { oneAtATime: true, fails: { back: held, front: none } });
    await expect(run({ facing: "back" })).rejects.toBe(held);
    expect(share).toMatchObject({ on: null, ended: true });
  });

  it("goes on with the new one when the old one is unplugged meanwhile, and ends when both are gone", async () => {
    const took = sharing(desk);
    took.share.during = () => (took.share.on = null);
    await took.run({ id: "lid" });
    expect(took.share).toMatchObject({ on: "lid", ended: false });

    const lost = sharing(desk, { fails: { lid: gone, desk: none } });
    lost.share.during = () => (lost.share.on = null);
    await expect(lost.run({ id: "lid" })).rejects.toBe(gone);
    expect(lost.share.ended).toBe(true);
  });

  it("opens nothing more, and says nothing, once the share is stopped", async () => {
    const { share, run } = sharing(front, { fails: { back: held } });
    share.during = () => {
      share.stopped = true;
      share.on = null;
    };
    await run({ facing: "back" });
    expect(share).toMatchObject({ on: null, opened: ["back"], ended: false });
  });
});
