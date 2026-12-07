// The app's 30 icons, by name. Every icon in the app is drawn by `Icon.svelte` from this
// list: the Lucide icon of the same name in Dark, Light and Match system, and Persona 4's
// own glyph (src/app/themes/persona4/icons.ts) under Persona 4.

import type { Component } from "svelte";
import Check from "@lucide/svelte/icons/check";
import CircleAlert from "@lucide/svelte/icons/circle-alert";
import Copy from "@lucide/svelte/icons/copy";
import DoorOpen from "@lucide/svelte/icons/door-open";
import EyeClosed from "@lucide/svelte/icons/eye-closed";
import EyeOff from "@lucide/svelte/icons/eye-off";
import Eye from "@lucide/svelte/icons/eye";
import Gauge from "@lucide/svelte/icons/gauge";
import Headphones from "@lucide/svelte/icons/headphones";
import House from "@lucide/svelte/icons/house";
import KeyRound from "@lucide/svelte/icons/key-round";
import LayoutGrid from "@lucide/svelte/icons/layout-grid";
import LayoutPanelTop from "@lucide/svelte/icons/layout-panel-top";
import Link from "@lucide/svelte/icons/link";
import Maximize from "@lucide/svelte/icons/maximize";
import Minimize from "@lucide/svelte/icons/minimize";
import Monitor from "@lucide/svelte/icons/monitor";
import PanelLeftClose from "@lucide/svelte/icons/panel-left-close";
import PanelLeftOpen from "@lucide/svelte/icons/panel-left-open";
import Pencil from "@lucide/svelte/icons/pencil";
import Plus from "@lucide/svelte/icons/plus";
import Settings from "@lucide/svelte/icons/settings";
import UserRound from "@lucide/svelte/icons/user-round";
import Users from "@lucide/svelte/icons/users";
import Video from "@lucide/svelte/icons/video";
import Volume1 from "@lucide/svelte/icons/volume-1";
import Volume2 from "@lucide/svelte/icons/volume-2";
import VolumeOff from "@lucide/svelte/icons/volume-off";
import Volume from "@lucide/svelte/icons/volume";
import X from "@lucide/svelte/icons/x";

export const LUCIDE = {
  check: Check,
  "circle-alert": CircleAlert,
  copy: Copy,
  "door-open": DoorOpen,
  eye: Eye,
  "eye-closed": EyeClosed,
  "eye-off": EyeOff,
  gauge: Gauge,
  headphones: Headphones,
  house: House,
  "key-round": KeyRound,
  "layout-grid": LayoutGrid,
  "layout-panel-top": LayoutPanelTop,
  link: Link,
  maximize: Maximize,
  minimize: Minimize,
  monitor: Monitor,
  "panel-left-close": PanelLeftClose,
  "panel-left-open": PanelLeftOpen,
  pencil: Pencil,
  plus: Plus,
  settings: Settings,
  "user-round": UserRound,
  users: Users,
  video: Video,
  volume: Volume,
  "volume-1": Volume1,
  "volume-2": Volume2,
  "volume-off": VolumeOff,
  x: X,
} satisfies Record<string, Component<Record<string, unknown>>>;

/** An icon's name: Lucide's, for all 30 the app uses. */
export type IconName = keyof typeof LUCIDE;

export const ICON_NAMES = Object.keys(LUCIDE) as IconName[];
