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
3. **The join: the cut.** The loop is cut where one facade can stand next to
   another. The two ends slide up to 450 px each, scoring every pair on tone,
   the pixel difference of the strips that will be dissolved together, the sky
   difference, the roofline difference, the strength of the vertical edge on
   both sides, and the pixels the cut throws away. The best pair wins; the
   whole 450 px search runs per plate because the right party wall is never in
   the same place twice.
4. **The join: the dissolve.** The two ends are dissolved per pixel with an
   alpha ramp, not with a fixed-width cross-fade. Below the roofline the ramp is
   `BLEND = 70` px: the two facades meet on a strong vertical edge and the join
   reads as the party wall between two buildings. Above the roofline the ramp is
   `SKY_BLEND = 480` px: the sky is a smooth field with clouds in it, so a short
   cross-fade would double a cloud into a ghost, and a hard mask would stripe
   it. The two ramps switch over 20 rows along a `roofline()` curve (median 31
   then a box blur of 9, pulled up 4 px), and the sky ramp is taken from the
   lower of the two ends' rooflines so the wide dissolve never reaches down into
   a building. A single wide dissolve over the whole height is wrong for these
   plates (it ghosts two facades through each other); a single narrow one is
   wrong for the sky (it leaves a step at the top).
5. **The sky, when there is one.** `sky=` in the build's output is the
   difference between the top 80 rows of the two ends of the join. On a plate
   with open sky that number is the sky tone stepping at the party wall, which
   is the one thing that shows at full height; it has to be read together with
   the still of the join, not instead of it. Under 25 is invisible at 1:1;
   25-50 needs the join still looked at; over 50 wants the pair re-picked.
6. **Output.** webp q82, width capped at 4096 (the smallest MAX_TEXTURE_SIZE
   worth trusting on a phone GPU).
7. **title** is a slow pan, not a loop: it is only scaled to 720 tall.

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

## The re-cut, shipped 2026-12-23 (set5)

Same twelve streets, framed the way the owner asked: a wide open sky with clouds
across the top and the rooftops well below the top edge. That framing is what
forced the two-band dissolve in step 4: the top half of the cut is sky, so there
is no party wall to hide the join behind up there.

The build output below is per version; `sky=` is the number to read first, then
the join still at 1:1. `v` is the version the game ships for that city
(`DEFAULT` in `src/plates.js`).

| city | v | kerb row in source | scale | cut p..q | sky= | plate | KB |
|---|---|---|---|---|---|---|---|
| alex | 1 | 624 | 0.968 | 425..3801 | 8.5 | 2896x720 | 382 |
| alex | **2** | 669 | 0.903 | 24..3563 | 13.3 | 3059x720 | 443 |
| aswan | 1 | 639 | 0.945 | 0..3635 | 17.2 | 3155x720 | 433 |
| aswan | **2** | 640 | 0.944 | 42..3636 | 22.9 | 3114x720 | 484 |
| attaba | **1** | 688 | 0.878 | 11..3081 | 46.9 | 2590x720 | 390 |
| attaba | 2 | 728 | 0.830 | 21..3273 | 35.0 | 2772x720 | 424 |
| bashtil | 1 | 706 | 0.856 | 448..3089 | 22.1 | 2161x720 | 333 |
| bashtil | **2** | 724 | 0.834 | 198..3296 | 21.1 | 2618x720 | 434 |
| cairo | **1** | 594 | 1.017 | 276..3962 | 22.2 | 3206x720 | 349 |
| cairo | 2 | 631 | 0.957 | 122..3645 | 3.7 | 3043x720 | 304 |
| embaba | **1** | 717 | 0.842 | 342..3237 | 14.6 | 2415x720 | 335 |
| embaba | 2 | 749 | 0.806 | 5..3181 | 35.5 | 2696x720 | 372 |
| giza | 1 | 632 | 0.956 | 23..3783 | 9.1 | 3280x720 | 421 |
| giza | **2** | 631 | 0.957 | 300..3787 | 28.3 | 3007x720 | 392 |
| luxor | 1 | 622 | 0.971 | 126..3817 | 28.2 | 3211x720 | 449 |
| luxor | **2** | 639 | 0.945 | 82..3724 | 22.8 | 3162x720 | 439 |
| munira | **1** | 669 | 0.903 | 123..3305 | 31.9 | 2702x720 | 349 |
| munira | 2 | 633 | 0.954 | 29..3775 | 27.0 | 3266x720 | 455 |
| portsaid | **1** | 644 | 0.938 | 24..3373 | 20.4 | 2869x720 | 406 |
| portsaid | 2 | 641 | 0.942 | 376..3715 | 43.7 | 2859x720 | 391 |
| warraq | **1** | 714 | 0.846 | 12..3326 | 38.2 | 2834x720 | 461 |
| warraq | 2 | 728 | 0.830 | 9..3173 | 59.2 | 2684x720 | 388 |
| title | **1** | - | - | - | - | 3600x720 | 429 |
| title | 2 | - | - | - | - | 3600x720 | 427 |

The kerb lands on 604 in every one of them by construction. The worst three in
the shipped set are العتبة 46.9, الوراق 38.2 and المنيرة 31.9; all three were
looked at 1:1 and the sky holds across the cut (no tone step, no cut cloud). The
worst number in the whole set belongs to a version that does not ship: الوراق v2
at 59.2, which is why it does not ship.
