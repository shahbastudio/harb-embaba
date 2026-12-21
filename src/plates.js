/* the owner's named street plates: two per station, alternated as the level
   scrolls. The boards carry Arabic shop names, so the plates are never mirrored.
   Every plate is baked with its kerb on the same row, tone-matched to its partner
   and given a 120 px cross-fade on its left edge, so the A|B join has no cut. */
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
    0,
    0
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
    0,
    0
   ],
   "layers": {
    "flat": {
     "key": "pl_portsaid_1",
     "path": "assets/scenery/cities/said-1.webp",
     "top": 0,
     "height": 720,
     "scroll": 1.0
    }
   },
   "platePaths": [
    "assets/scenery/cities/said-1.webp",
    "assets/scenery/cities/said-2.webp"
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
    0,
    0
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
    0,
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
    0,
    0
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
    0,
    0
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
    0,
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
