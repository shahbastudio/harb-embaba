# Street plates: the build that turns the image tool's plates into loops

`tools/build_street_plates.py SRC_DIR VERSION OUT_DIR [city ...]`

Reads `<city>-<version>.webp` (4000x800, 5:1) from `SRC_DIR` and writes the
720-tall looping plate the game draws.

## What it does, and why

1. **Kerb measured per image.** The row where the asphalt starts is found from
   the picture itself (first row from which the horizontal gradient stays flat to
   the bottom). It is never reused from a previous set: the plates arrive with
   their kerb anywhere from row 616 to 748 of 800.
2. **The vertical split.** The building band above the kerb is scaled into rows
   0..603 and the asphalt band into rows 604..719, each to its own height. This
   is what lets the frame keep its top edge and the kerb stay on 604 at the same
   time. A plain uniform downscale plus a shift would need up to 70 px of blank
   padding at the top (or a 70 px crop of the buildings) for the same plates.
   The buildings keep their aspect because the horizontal scale is the same as
   the vertical scale of the building band.
3. **The join.** The loop is cut where one facade can stand next to another:
   the two ends slide up to 450 px each looking for a pair with matching tone,
   strong vertical edges on both sides and a matching strip, and the join is
   dissolved over 90 px. A wide dissolve (340-520 px, as the previous set used)
   is wrong for plates whose buildings run to the top edge: it shows as two
   facades ghosted through each other. A short dissolve on a strong edge reads
   as the party wall between two buildings.
4. **The sky, when there is one.** `sky=` in the build's output is the
   difference between the top 80 rows of the two ends of the join. On a plate
   with open sky that number is the sky tone stepping at the party wall, which
   is the one thing that shows at full height; it has to be read together with
   the still of the join, not instead of it.
5. **Output.** webp q82, width capped at 4096 (the smallest MAX_TEXTURE_SIZE
   worth trusting on a phone GPU).
6. **title** is a slow pan, not a loop: it is only scaled to 720 tall.

## The set this was written for (rejected on framing, 2026-12-23)

Both versions arrived with the rooftops on the top edge and no sky. That framing
was rejected by the owner, so these numbers are a record of the method, not of
shipping art. Re-run the same script on the re-cut.

| city | v | kerb row in source | scale | cut p..q | plate | KB |
|---|---|---|---|---|---|---|
| alex | 1 | 616 | 0.980 | 234..3826 | 3502x720 | 626 |
| alex | 2 | 669 | 0.903 | 32..3569 | 3447x720 | 618 |
| aswan | 1 | 711 | 0.849 | 390..3020 | 2540x720 | 502 |
| aswan | 2 | 657 | 0.919 | 252..3551 | 3209x720 | 573 |
| attaba | 1 | 625 | 0.966 | 30..3590 | 3470x720 | 585 |
| attaba | 2 | 636 | 0.950 | 50..3547 | 3407x720 | 592 |
| bashtil | 1 | 636 | 0.950 | 53..3750 | 3607x720 | 692 |
| bashtil | 2 | 624 | 0.968 | 74..3752 | 3588x720 | 691 |
| cairo | 1 | 680 | 0.888 | 313..3487 | 3084x720 | 564 |
| cairo | 2 | 713 | 0.847 | 88..3177 | 2999x720 | 592 |
| embaba | 1 | 638 | 0.947 | 26..3637 | 3521x720 | 606 |
| embaba | 2 | 648 | 0.932 | 60..3688 | 3538x720 | 638 |
| giza | 1 | 652 | 0.926 | 66..3448 | 3292x720 | 571 |
| giza | 2 | 641 | 0.942 | 83..3697 | 3524x720 | 575 |
| luxor | 1 | 618 | 0.977 | 65..3689 | 3534x720 | 586 |
| luxor | 2 | 628 | 0.962 | 73..3643 | 3480x720 | 611 |
| munira | 1 | 669 | 0.903 | 107..3540 | 3343x720 | 593 |
| munira | 2 | 632 | 0.956 | 43..3774 | 3641x720 | 674 |
| portsaid | 1 | 725 | 0.833 | 384..3278 | 2804x720 | 558 |
| portsaid | 2 | 678 | 0.891 | 82..3496 | 3324x720 | 676 |
| warraq | 1 | 650 | 0.929 | 93..3568 | 3385x720 | 610 |
| warraq | 2 | 648 | 0.932 | 384..3683 | 3209x720 | 573 |

The kerb lands on 604 in every one of them by construction; the join was checked
by eye on all eleven streets of version 1 at 1:1 and reads as a building
boundary, with the pavement and asphalt bands continuous across it.
