/* the owner's street plates: two per station, alternated (and mirrored) as the
   level scrolls, so the road visibly changes without a hard seam. Six stations,
   in the order missions.js lists them; 'embaba' is the campaign's name for Giza.
   offsets: each plate is nudged vertically so its kerb lands on the same row as
   its partner's, otherwise the seam shows a step in the pavement. */
window.PLATES = {
 "active": true,
 "scale": 1,
 "stages": {
  "alex": {
   "skyColor": "#2a9df4",
   "scale": 1,
   "plates": [
    "pl_alex_1",
    "pl_alex_2"
   ],
   "offsets": [
    17,
    11
   ],
   "layers": {
    "flat": {
     "key": "pl_alex_1",
     "path": "assets/scenery/cities/alex-1.webp",
     "top": 0,
     "height": 720,
     "scroll": 1.0
    }
   },
   "platePaths": [
    "assets/scenery/cities/alex-1.webp",
    "assets/scenery/cities/alex-2.webp"
   ]
  },
  "portsaid": {
   "skyColor": "#2fa2f4",
   "scale": 1,
   "plates": [
    "pl_portsaid_1",
    "pl_portsaid_2"
   ],
   "offsets": [
    -6,
    -6
   ],
   "layers": {
    "flat": {
     "key": "pl_portsaid_1",
     "path": "assets/scenery/cities/portsaid-1.webp",
     "top": 0,
     "height": 720,
     "scroll": 1.0
    }
   },
   "platePaths": [
    "assets/scenery/cities/portsaid-1.webp",
    "assets/scenery/cities/portsaid-2.webp"
   ]
  },
  "cairo": {
   "skyColor": "#35a0f2",
   "scale": 1,
   "plates": [
    "pl_cairo_1",
    "pl_cairo_2"
   ],
   "offsets": [
    -15,
    -16
   ],
   "layers": {
    "flat": {
     "key": "pl_cairo_1",
     "path": "assets/scenery/cities/cairo-1.webp",
     "top": 0,
     "height": 720,
     "scroll": 1.0
    }
   },
   "platePaths": [
    "assets/scenery/cities/cairo-1.webp",
    "assets/scenery/cities/cairo-2.webp"
   ]
  },
  "giza": {
   "skyColor": "#2f9df6",
   "scale": 1,
   "plates": [
    "pl_giza_1",
    "pl_giza_2"
   ],
   "offsets": [
    9,
    0
   ],
   "layers": {
    "flat": {
     "key": "pl_giza_1",
     "path": "assets/scenery/cities/giza-1.webp",
     "top": 0,
     "height": 720,
     "scroll": 1.0
    }
   },
   "platePaths": [
    "assets/scenery/cities/giza-1.webp",
    "assets/scenery/cities/giza-2.webp"
   ]
  },
  "luxor": {
   "skyColor": "#3aa4f7",
   "scale": 1,
   "plates": [
    "pl_luxor_1",
    "pl_luxor_2"
   ],
   "offsets": [
    5,
    6
   ],
   "layers": {
    "flat": {
     "key": "pl_luxor_1",
     "path": "assets/scenery/cities/luxor-1.webp",
     "top": 0,
     "height": 720,
     "scroll": 1.0
    }
   },
   "platePaths": [
    "assets/scenery/cities/luxor-1.webp",
    "assets/scenery/cities/luxor-2.webp"
   ]
  },
  "aswan": {
   "skyColor": "#38a2f6",
   "scale": 1,
   "plates": [
    "pl_aswan_1",
    "pl_aswan_2"
   ],
   "offsets": [
    3,
    10
   ],
   "layers": {
    "flat": {
     "key": "pl_aswan_1",
     "path": "assets/scenery/cities/aswan-1.webp",
     "top": 0,
     "height": 720,
     "scroll": 1.0
    }
   },
   "platePaths": [
    "assets/scenery/cities/aswan-1.webp",
    "assets/scenery/cities/aswan-2.webp"
   ]
  },
  "embaba": {
   "skyColor": "#2f9df6",
   "scale": 1,
   "plates": [
    "pl_giza_1",
    "pl_giza_2"
   ],
   "offsets": [
    9,
    0
   ],
   "layers": {
    "flat": {
     "key": "pl_giza_1",
     "path": "assets/scenery/cities/giza-1.webp",
     "top": 0,
     "height": 720,
     "scroll": 1.0
    }
   },
   "platePaths": [
    "assets/scenery/cities/giza-1.webp",
    "assets/scenery/cities/giza-2.webp"
   ]
  }
 }
};
