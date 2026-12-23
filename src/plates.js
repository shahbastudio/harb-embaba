/* One long street per station, baked from the owner's two plates: kerb row
   aligned, seam cut where the content allows it, 340 px dissolve at
   Alexandria where it does not. The street loops into itself at its ends. */
window.PLATES = {
 "active": true,
 "scale": 1,
 "stages": {
  "alex": {
   "skyColor": "#2a9df4",
   "scale": 1,
   "plates": [
    "pl_alex"
   ],
   "layers": {
    "flat": {
     "key": "pl_alex",
     "path": "assets/scenery/cities/alex.webp",
     "top": 0,
     "height": 720,
     "scroll": 1.0
    }
   },
   "platePaths": [
    "assets/scenery/cities/alex.webp"
   ]
  },
  "portsaid": {
   "skyColor": "#2fa2f4",
   "scale": 1,
   "plates": [
    "pl_portsaid"
   ],
   "layers": {
    "flat": {
     "key": "pl_portsaid",
     "path": "assets/scenery/cities/said.webp",
     "top": 0,
     "height": 720,
     "scroll": 1.0
    }
   },
   "platePaths": [
    "assets/scenery/cities/said.webp"
   ]
  },
  "cairo": {
   "skyColor": "#35a0f2",
   "scale": 1,
   "plates": [
    "pl_cairo"
   ],
   "layers": {
    "flat": {
     "key": "pl_cairo",
     "path": "assets/scenery/cities/cairo.webp",
     "top": 0,
     "height": 720,
     "scroll": 1.0
    }
   },
   "platePaths": [
    "assets/scenery/cities/cairo.webp"
   ]
  },
  "giza": {
   "skyColor": "#2f9df6",
   "scale": 1,
   "plates": [
    "pl_giza"
   ],
   "layers": {
    "flat": {
     "key": "pl_giza",
     "path": "assets/scenery/cities/giza.webp",
     "top": 0,
     "height": 720,
     "scroll": 1.0
    }
   },
   "platePaths": [
    "assets/scenery/cities/giza.webp"
   ]
  },
  "luxor": {
   "skyColor": "#3aa4f7",
   "scale": 1,
   "plates": [
    "pl_luxor"
   ],
   "layers": {
    "flat": {
     "key": "pl_luxor",
     "path": "assets/scenery/cities/luxor.webp",
     "top": 0,
     "height": 720,
     "scroll": 1.0
    }
   },
   "platePaths": [
    "assets/scenery/cities/luxor.webp"
   ]
  },
  "aswan": {
   "skyColor": "#38a2f6",
   "scale": 1,
   "plates": [
    "pl_aswan"
   ],
   "layers": {
    "flat": {
     "key": "pl_aswan",
     "path": "assets/scenery/cities/aswan.webp",
     "top": 0,
     "height": 720,
     "scroll": 1.0
    }
   },
   "platePaths": [
    "assets/scenery/cities/aswan.webp"
   ]
  },
  "embaba": {
   "skyColor": "#219ff8",
   "scale": 1,
   "layers": {
    "far": {
     "key": "pl_far",
     "path": "assets/scenery/plates/far.webp",
     "top": 0,
     "height": 364,
     "scroll": 0.16
    },
    "blocks": {
     "key": "pl_blocks",
     "path": "assets/scenery/plates/blocks.webp",
     "top": 0,
     "height": 398,
     "scroll": 0.32
    },
    "street": {
     "key": "pl_street",
     "path": "assets/scenery/plates/street.webp",
     "top": 398,
     "height": 164,
     "scroll": 0.72
    },
    "ground": {
     "key": "pl_ground",
     "path": "assets/scenery/plates/ground.webp",
     "top": 562,
     "height": 42,
     "scroll": 1.0
    },
    "foreground": {
     "key": "pl_foreground",
     "path": "assets/scenery/plates/foreground.webp",
     "top": 604,
     "height": 116,
     "scroll": 1.0
    }
   }
  },
  "warraq": {
   "skyColor": "#259cfd",
   "scale": 1,
   "plates": [
    "pl_s2_flat"
   ],
   "layers": {
    "flat": {
     "key": "pl_s2_flat",
     "path": "assets/scenery/plates/s2/flat.webp",
     "top": 0,
     "height": 720,
     "scroll": 1.0
    }
   },
   "platePaths": [
    "assets/scenery/plates/s2/flat.webp"
   ]
  },
  "bashtil": {
   "skyColor": "#3797f4",
   "scale": 1,
   "plates": [
    "pl_s3_flat"
   ],
   "layers": {
    "flat": {
     "key": "pl_s3_flat",
     "path": "assets/scenery/plates/s3/flat.webp",
     "top": 0,
     "height": 720,
     "scroll": 1.0
    }
   },
   "platePaths": [
    "assets/scenery/plates/s3/flat.webp"
   ]
  },
  "attaba": {
   "skyColor": "#409efc",
   "scale": 1,
   "plates": [
    "pl_s4_flat"
   ],
   "layers": {
    "flat": {
     "key": "pl_s4_flat",
     "path": "assets/scenery/plates/s4/flat.webp",
     "top": 0,
     "height": 720,
     "scroll": 1.0
    }
   },
   "platePaths": [
    "assets/scenery/plates/s4/flat.webp"
   ]
  },
  "munira": {
   "skyColor": "#2098ff",
   "scale": 1,
   "plates": [
    "pl_s5_flat"
   ],
   "layers": {
    "flat": {
     "key": "pl_s5_flat",
     "path": "assets/scenery/plates/s5/flat.webp",
     "top": 0,
     "height": 720,
     "scroll": 1.0
    }
   },
   "platePaths": [
    "assets/scenery/plates/s5/flat.webp"
   ]
  }
 }
};

/* ---------------------------------------------------------------------------
   the second art set: one flat street per city from the image tool, two versions
   each, kept beside the originals. The originals are untouched and still here.
     ?art=embaba:2,warraq:1   pick per city (1 or 2)
     ?art=embaba:0            go back to the original plate for that city
   With no parameter every city uses version 1, so the game runs on the new art.
   --------------------------------------------------------------------------- */
window.PLATE_ART = (function () {
  var pick = {};
  try {
    var q = new URLSearchParams(location.search).get('art') || '';
    q.split(',').forEach(function (pair) {
      var kv = pair.split(':');
      if (kv[0] && kv[1] !== undefined) pick[kv[0].trim()] = parseInt(kv[1], 10);
    });
  } catch (e) {}
  // the better of each pair, chosen by eye: the whole set is version 1 except
  // المنيرة, where version 1's road band was too thin to drive on
  var DEFAULT = { munira: 2 };
  // version 3 is the same plate cropped tighter, rooftops up to the frame: only
  // the two streets that were cut so far are built, so nothing else may ask for it
  var ZOOMED = { embaba: 1, attaba: 1 };
  return { pick: pick, zoomed: ZOOMED, versionFor: function (city) {
    var v = pick[city];
    if (v === undefined || isNaN(v)) v = DEFAULT[city] || 1;
    return v;
  } };
})();

(function () {
  var P = window.PLATES;
  if (!P || !P.stages) return;
  Object.keys(P.stages).forEach(function (city) {
    var stage = P.stages[city];
    var v = window.PLATE_ART.versionFor(city);
    if (v !== 1 && v !== 2 && !(v === 3 && window.PLATE_ART.zoomed[city])) return;  // 0 or anything else: keep the original
    var key = 'pl_v2_' + city + '_' + v;
    var path = 'assets/scenery/v2/' + city + '-' + v + '.webp';
    // the new art is one flat street: it already carries its own sky, its own
    // buildings and its own foreground, so it replaces the layer set rather than
    // sitting inside it. إمبابة loses its parallax this way - the image tool has
    // to give us the bands separately to get it back.
    stage.layers = { flat: { key: key, path: path, top: 0, height: 720, scroll: 1.0 } };
    stage.plates = [key];
    stage.platePaths = [path];
    stage.artVersion = v;
  });
})();
