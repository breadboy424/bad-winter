/* KEEP IT DOWN :: seats.js
   Where everybody's head and shoulders are in each room picture, [x, y, w, h] in its own 640x270, so that whoever is speaking can be put in the frame. */
(function () {
  globalThis.KD.seats = {
    kitchen0: { diane: [230, 28, 116, 116] },
    kitchen1_d: { diane: [230, 28, 116, 116] },
    kitchen0_dx: { diane: [230, 28, 116, 116], dale: [470, 48, 164, 111] },
    kitchen1_dx: { diane: [230, 28, 116, 116], dale: [470, 48, 164, 111] },
    living0: { greg: [286, 24, 120, 121], dale: [50, 21, 184, 125] },
    living1_gx: { greg: [286, 24, 120, 121], dale: [50, 21, 184, 125] },
    living0_g: { greg: [286, 24, 120, 121] },
    living0_goff: { greg: [286, 24, 120, 121] },
    living1_g: { greg: [286, 30, 120, 121] },
    living3: { greg: [288, 60, 120, 121], dale: [40, 20, 204, 139] },
    mine0_d: { diane: [234, 54, 116, 116] },
    theirs0_d: { diane: [426, 38, 116, 116] },
    spare0_x: { dale: [240, 40, 176, 121] },
    dinner1: { greg: [218, 53, 116, 116], diane: [350, 47, 116, 116], dale: [468, 48, 172, 121] },
    dinner2: { greg: [218, 59, 116, 116], diane: [350, 46, 116, 116], dale: [464, 49, 176, 125] },
    dinner3: { greg: [218, 76, 116, 116], diane: [350, 45, 116, 116], dale: [461, 50, 179, 130] },
    broke: { greg: [218, 55, 116, 116], diane: [350, 41, 116, 116], dale: [461, 46, 179, 130] }
  };
})();
