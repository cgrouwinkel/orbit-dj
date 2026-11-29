# Controllers (Web MIDI)

ORBIT talks to USB DJ controllers through Web MIDI. That exists in Chrome, Edge and Firefox on computers. Safari and every iPhone and iPad browser have none, so on the phone Setup → Real controller only explains this.

Two ways in, both in `js/midi.js`:

1. **Built-in preset.** A controller whose name matches a preset is mapped the moment it connects, lights included.
2. **MIDI learn.** For anything else, LEARN EVERYTHING asks for each control in turn; any single control can be learned again from the list.

## Pioneer DDJ-FLX4 / DDJ-400 preset (`pioneer-flx4`)

Recognised by a MIDI port name matching `DDJ-FLX4` or `DDJ-400`. If the player has already learned their own mapping, it is kept and the sheet offers the preset instead.

**Source of the message numbers:** the Mixxx project's mappings `res/controllers/Pioneer-DDJ-FLX4.midi.xml`, `Pioneer-DDJ-FLX4-script.js` and `Pioneer-DDJ-400.midi.xml` (github.com/mixxxdj/mixxx, commit `fae4009`, 2026-11-28). Only the message numbers were taken: they are facts about the hardware. No Mixxx code is used. Every core control in the table below is the same in Mixxx's DDJ-400 file.

| Control | Message (deck A; deck B is the next channel) | Notes |
|---|---|---|
| PLAY, CUE, BEAT SYNC | Note 0x0B, 0x0C, 0x58 on ch 1 | Lights on the same notes |
| LOOP IN / OUT, RELOOP / EXIT, CUE/LOOP CALL ◀ ▶ | Note 0x10, 0x11, 0x4D, 0x51, 0x53 | ORBIT: IN = 4-beat loop on/off, ◀ ▶ halve / double |
| Jog side, top (vinyl on), top (vinyl off) | CC 0x21, 0x22, 0x23, centre 64 | 720 ticks per turn (Mixxx's scratch setting) |
| Jog touch | Note 0x36 (0x67 with SHIFT) | |
| TEMPO | CC 0x00 + LSB CC 0x20 (14-bit) | Higher value = faster: see below |
| TRIM, HI, MID, LOW, channel fader | CC 0x04, 0x07, 0x0B, 0x0F, 0x13, each + LSB at +0x20 | 14-bit |
| CFX (filter) | CC 0x17 / 0x18 on ch 7, LSB 0x37 / 0x38 | 14-bit |
| Crossfader | CC 0x1F on ch 7, LSB 0x3F | 14-bit |
| Headphone CUE | Note 0x54 | Light on the same note |
| LOAD A / B | Note 0x46 / 0x47 on ch 7 | ORBIT loads the next track not on the other deck |
| Pad mode buttons | HOT CUE 0x1B, PAD FX1 0x1E, BEAT JUMP 0x20, SAMPLER 0x22; with SHIFT: PAD FX2 0x6B, BEAT LOOP 0x6D | Lit by ORBIT. KEYBOARD (0x69) and KEY SHIFT (0x6F) have no ORBIT match |
| Pads | Notes on ch 8 (deck A) / ch 10 (deck B); ch 9 / 11 with SHIFT. High nibble = mode: 0x0_ hot cue, 0x2_ beat jump, 0x3_ sampler, 0x6_ beat loop | Pad lights on the same notes |
| Beat FX ON | Note 0x47 on ch 5 (CH SELECT on 1) or ch 6 (on 2) | ORBIT turns its FX send on for that channel |
| Beat FX LEVEL / DEPTH, SELECT | CC 0x02 on ch 5; Note 0x63 on ch 5 | |
| Level meters | CC 0x02 on ch 1 / 2, 0–127 (MIDI out) | |
| Jog ring "track loaded" | Note 0x00 / 0x01 on ch 16, 127 (MIDI out) | |

### Not confirmed

- **PAD FX1 and PAD FX2 pad notes.** Mixxx does not map them and no published list was found. ORBIT does not guess: pads in an unrecognised block play ORBIT's current pad mode (PAD FX1's button switches ORBIT to its PAD FX mode, so those pads do brake / spin / reload / echo out / kills).
- **Tempo direction.** Mixxx computes `rate = 1 − value / 8192` so that the hardware and its on-screen slider move together, which means the far (top) end sends 0. Pioneer's manuals for other models (DDJ-T1, XDJ-RX2) say the speed rises toward the + side nearest the player and falls toward the − side away from them, so the preset treats a higher value as faster. The FLX4's own manual was not checked. If it runs backwards on real hardware, LEARN on TEMPO FADER fixes it.
- **Level meter curve.** ORBIT maps −40 dB to 0 dB onto 0–127; Mixxx sends its own meter value. The look on the hardware is untested.
- **Beat FX LEVEL fine half.** Not used; the coarse value is enough for a depth knob.
- Nothing here has been tried on a real controller. `tests/qa-midi.js` sends these exact messages to a simulated port named `DDJ-FLX4` and records every light message sent back.

## Adding another preset

Add an entry to `PRESETS` in `js/midi.js`: `name`, a `match` regex for the port name, `build()` returning `{ controlId: { keys, lsb?, inv?, enc?, res? } }` (control ids are in `CONTROLS`), optional `pads` (per-channel deck and mode blocks) and `lights`. Take numbers from the maker's published MIDI message list, or another open mapping, and record the source here.
