# 10. Prototype index

Each state comes from `../prototype/index.html?…`:

| Query | State |
|---|---|
| *(none)* | Room: bar, two watched tiles (Cal's screen followed, Dee's webcam muted at 720p), own webcam on air |
| `stage=empty` | Empty stage: standby CRT, "3 shares on air" and choice cards |
| `stage=empty&feeds=0` | Empty stage with nobody sharing: "No signal yet.", no cards |
| `reconnecting=1&budget=1` | Stage alerts; Eli reconnecting |
| `menu=avatar` | Avatar menu open |
| `view=owner` (`&sec=invites|rooms|usage`) | Owner pause menu and its sections |
| `view=you` | You config menu |
| `view=confirm` | Removal confirm over Owner |
