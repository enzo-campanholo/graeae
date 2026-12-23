/** The two kinds of share (GLOSSARY.md): a screen share or a webcam share. */
export type { ShareKind } from "../../shared/socket/shares.ts";
import { t } from "./i18n/index.svelte.ts";

/**
 * Where this tab's own shares stand, as the share buttons show it: a kind is starting
 * once pressed (the picker may be open), then live while this tab sends it.
 */
export interface Sharing {
  /** This browser can capture a screen; where it cannot, Share screen is offered nowhere. */
  capturesScreens: boolean;
  screenLive: boolean;
  screenStarting: boolean;
  webcamLive: boolean;
  webcamStarting: boolean;
}

/**
 * What the share buttons say, in the bar and on the empty stage alike, and whether Share
 * screen is keyed: S shares a screen while there is none of this tab's to start.
 */
export function shareLabels(sharing: Sharing) {
  const copy = t().room.shareButtons;
  return {
    screen: sharing.screenStarting ? copy.starting : sharing.screenLive ? copy.screenLive : copy.shareScreen,
    webcam: sharing.webcamStarting ? copy.starting : sharing.webcamLive ? copy.webcamLive : copy.shareWebcam,
    keyed: sharing.capturesScreens && !sharing.screenLive && !sharing.screenStarting,
  };
}
