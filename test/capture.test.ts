// A screen share's capture: what graeae asks the browser's picker for, taking the browser
// family, and which audio the picker gives is screen audio. The expected values come from
// the spec's Screen audio section and Chromium's own track labels, not from the code.

import { describe, expect, it } from "vitest";
import { blockedBy, browserFamily, isScreenAudio, pickDisplay, screenCapture, screenSound, stereoOpus, type ScreenCaptureRequest } from "../src/app/lib/media/capture.ts";
import { logLine } from "../src/shared/log.ts";

describe("a screen capture on Chromium", () => {
  const asked = screenCapture("chromium");

  it("asks for screen audio in stereo, with echo cancellation, noise suppression and automatic gain off", () => {
    expect(asked.audio).toMatchObject({
      channelCount: 2,
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
    });
  });

  it("always leaves the sharing page's own audio out", () => {
    expect(asked.audio).toMatchObject({ restrictOwnAudio: true });
    expect(asked.selfBrowserSurface).toBe("exclude");
  });

  it("never asks for the whole system's sound, and asks a window for its own application's", () => {
    expect(asked.systemAudio).toBe("exclude");
    expect(asked.windowAudio).toBe("window");
  });

  it("asks the picker to have its audio checkbox ticked", () => {
    expect(asked.audioSelection).toBe("preferred");
  });

  it("asks for a picture up to 1080p at 120 fps, so a full 60 gets through to the sender", () => {
    expect(asked.video).toEqual({ width: { max: 1920 }, height: { max: 1080 }, frameRate: { ideal: 120, max: 120 } });
  });
});

describe("a screen capture on Firefox", () => {
  const asked = screenCapture("firefox");

  it("asks for video only, which is all Firefox captures", () => {
    expect(asked.audio).toBe(false);
  });

  it("asks for a picture up to 1080p at 30 fps, and nothing of Chromium's picker", () => {
    expect(asked).toEqual({
      video: { width: { max: 1920 }, height: { max: 1080 }, frameRate: { ideal: 30, max: 30 } },
      audio: false,
    });
  });
});

describe("what keeps a capture from starting", () => {
  // As Chromium names and words them (user_media_request.cc and user_media_processor.cc).
  const denied = new DOMException("Permission denied", "NotAllowedError");
  const dismissed = new DOMException("Permission dismissed", "NotAllowedError");
  const none = new DOMException("Requested device not found", "NotFoundError");
  const held = new DOMException("Could not start video source", "NotReadableError");
  const bySystem = new DOMException("Permission denied by system", "NotAllowedError");
  const timedOut = new DOMException("Timeout starting video source", "AbortError");

  it("is told apart for a webcam by the error's name, and the system's refusal by its words, and a prompt closed with no answer is no refusal", () => {
    expect([denied, dismissed, none, held, bySystem].map((error) => blockedBy("webcam", error))).toEqual(["refused", null, "missing", "held", "system"]);
  });

  it("is a missing camera too when the one asked for is not there, though that is no DOMException everywhere", () => {
    expect(blockedBy("webcam", Object.assign(new Error(""), { name: "OverconstrainedError" }))).toBe("missing");
  });

  it("is nothing the member can mend for any other error", () => {
    expect([timedOut, new TypeError("no mediaDevices"), undefined].map((error) => blockedBy("webcam", error))).toEqual([null, null, null]);
  });

  it("is only the system's refusal for a screen, whose picker the member may close", () => {
    expect([bySystem, denied, none, held].map((error) => blockedBy("screen", error))).toEqual(["system", null, null, null]);
  });

  it("is an error from the picker when the system refuses, and silence when the member closes it", async () => {
    const refusing = (error: DOMException) => pickDisplay({ getDisplayMedia: () => Promise.reject(error) }, "chromium");
    await expect(refusing(bySystem)).rejects.toBe(bySystem);
    await expect(refusing(denied)).resolves.toBeNull();
  });
});

describe("the browser family", () => {
  it("is Firefox for Firefox", () => {
    expect(browserFamily("Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:145.0) Gecko/20100101 Firefox/145.0")).toBe(
      "firefox",
    );
  });

  it("is Chromium for Chrome, and for any other browser, which takes what it understands of the request", () => {
    expect(
      browserFamily(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36",
      ),
    ).toBe("chromium");
    expect(
      browserFamily(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_6) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
      ),
    ).toBe("chromium");
  });
});

describe("which captured audio is screen audio", () => {
  it("is a tab's sound or one application's, by the names Chromium gives them", () => {
    expect(isScreenAudio("Tab audio")).toBe(true);
    expect(isScreenAudio("Application Audio")).toBe(true);
  });

  it("is never the whole system's sound, a track with no name, or a name spelt otherwise", () => {
    expect(isScreenAudio("System Audio")).toBe(false);
    expect(isScreenAudio("")).toBe(false);
    expect(isScreenAudio("tab audio")).toBe(false);
  });
});

describe("screen audio's description", () => {
  const offer = [
    "v=0",
    "m=audio 9 UDP/TLS/RTP/SAVPF 111 63",
    "a=rtpmap:111 opus/48000/2",
    "a=fmtp:111 minptime=10;useinbandfec=1",
    "a=rtpmap:63 red/48000/2",
    "a=fmtp:63 111/111",
    "",
  ].join("\r\n");

  it("asks for Opus in stereo, both ways", () => {
    expect(stereoOpus(offer)).toContain("a=fmtp:111 minptime=10;useinbandfec=1;stereo=1;sprop-stereo=1\r\n");
  });

  it("leaves every other codec alone", () => {
    expect(stereoOpus(offer)).toContain("a=fmtp:63 111/111\r\n");
  });

  it("is said once however often it is applied", () => {
    expect(stereoOpus(stereoOpus(offer))).toBe(stereoOpus(offer));
  });
});

describe("opening the screen picker", () => {
  it("asks getDisplayMedia with the browser's screen capture request and mediaDevices as this", async () => {
    const stream = { id: "stream-1" };
    let receivedOptions: ScreenCaptureRequest | undefined;
    const devices = {
      async getDisplayMedia(this: unknown, options: ScreenCaptureRequest) {
        expect(this).toBe(devices);
        receivedOptions = options;
        return stream;
      },
    };

    const picked = await pickDisplay(devices, "chromium");

    expect(picked).toBe(stream);
    expect(receivedOptions).toEqual(screenCapture("chromium"));
  });

  it("returns null when the picker is closed (NotAllowedError) so the room client logs capture.refused once", async () => {
    const devices = {
      async getDisplayMedia() {
        throw new DOMException("Permission denied", "NotAllowedError");
      },
    };

    await expect(pickDisplay(devices, "chromium")).resolves.toBeNull();
  });

  it("rethrows other capture errors unchanged", async () => {
    const failure = new DOMException("Could not start video source", "NotReadableError");
    const devices = {
      async getDisplayMedia() {
        throw failure;
      },
    };

    await expect(pickDisplay(devices, "chromium")).rejects.toBe(failure);
  });

  it("throws NotSupportedError when mediaDevices or getDisplayMedia is missing, as on iOS Safari", async () => {
    for (const devices of [undefined, {}]) {
      const error = await pickDisplay(devices, "chromium").catch((thrown: unknown) => thrown);
      expect(error).toBeInstanceOf(DOMException);
      expect((error as DOMException).name).toBe("NotSupportedError");
      expect((error as DOMException).message).toBe("Screen sharing is not supported in this browser");

      const line = logLine("tab", "capture.refused", { kind: "screen", error });
      expect(line).toMatchObject({
        source: "tab",
        event: "capture.refused",
        kind: "screen",
        error: { name: "NotSupportedError", message: "Screen sharing is not supported in this browser" },
      });
    }
  });
});

describe("the sound of a live screen share whose source changes", () => {
  const sound = (carries: boolean, found: boolean, off = false) => screenSound({ carries, found, off });

  it("follows the source of a share that started with some", () => {
    expect([sound(true, true), sound(true, false)]).toEqual(["on", null]);
  });

  it("stays off on every source once its sharer turned it off", () => {
    expect([sound(true, true, true), sound(true, false, true)]).toEqual(["off", null]);
  });

  it("cannot be sent by a share that started without, which says so only where there is some", () => {
    expect([sound(false, true), sound(false, true, true), sound(false, false)]).toEqual(["unsent", "unsent", null]);
  });
});
