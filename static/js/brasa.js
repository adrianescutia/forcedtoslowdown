/*! Brasa 2D engine (public). Source: skills/brasa-animation/lib/brasa.js. Drill data comes from the members API. */
/*!
 * Brasa rig — side-view character rig for Forced to Slow Down (FTSD) drill animations.
 * Dependency-free. Works as a classic <script src="brasa.js"> (exposes window.Brasa)
 * and in Node (const Brasa = require('./brasa.js')).
 *
 * Coordinate system (SVG user units, y grows DOWN):
 *   - Ground line: y = 730 (bottom of the shoe sole).
 *   - Standing Brasa: ankle at (200, 700), hip/pelvis at (200, 425), shoulder at (200, 205).
 *   - Brasa faces +x (right). Use opts.facing = -1 to mirror.
 *
 * Angle convention (degrees) for every segment, measured from STRAIGHT DOWN,
 * positive = rotated toward the way Brasa faces:
 *   0 = down, 90 = forward (horizontal), 180 = up, -90 = backward.
 *   Direction vector d(θ) = (sin θ, cos θ).
 *   Segments run proximal → distal: torso pelvis→shoulder (standing = 180),
 *   head neck→crown (upright = 180), thigh hip→knee (standing = 0),
 *   shin knee→ankle (standing = 0), foot ankle→toe (flat = 90),
 *   upperArm shoulder→elbow (hanging = 0), forearm elbow→wrist.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Brasa = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------------------------------------------------------------- constants
  var PALETTE = {
    skin: '#B9774E',
    skinShade: '#8E5536',
    skinFar: '#94603E',
    mask: '#1C1B20',
    maskDetail: '#2B2A31',
    ember: '#FF5A1F',
    gold: '#FFC23D',
    bone: '#F4F1EA',
    ink: '#141318',
    shorts: '#1E1D24',
    rosa: '#E6007E',
    work: '#FF3D2E', // muscle contracting / producing force
    stretch: '#3A9BFF', // muscle lengthening under control
    cue: '#FFC23D', // arrows
    ground: '#2C2B31',
    background: '#0E0E10',
  };

  var BODY = {
    torso: 220, // pelvis → shoulder
    thigh: 145, // hip → knee
    shin: 130, // knee → ankle
    foot: 46, // ankle → toe (shoe drawn around it)
    upperArm: 112,
    forearm: 104,
    neckFrom: 20,
    neckTo: 60,
    headOffset: 100, // shoulder → head centre, along the head angle
    hipHalf: 26, // front view: pelvis centre → each hip joint
    shoulderHalf: 54, // front view: shoulder centre → each shoulder joint
  };

  var GROUND_Y = 730;

  // Mask (side profile). Drawn upright with its centre at (200, 98), face toward +x.
  var MASK_SIDE = {
    head: 'M200 40 C236 40 254 70 252 100 C251 112 258 120 256 128 C254 136 248 138 246 146 C242 160 228 164 214 160 L186 156 C164 150 150 128 150 100 C150 64 170 40 200 40 Z',
    crest: 'M242 100 C228 92 214 86 206 70 C214 72 218 66 214 56 C222 60 228 56 228 44 C240 54 252 72 250 92 Z',
    crestCore: 'M244 96 C236 88 228 84 224 74 C230 76 234 72 234 64 C240 72 246 82 244 96 Z',
    eyeFlare: 'M218 104 C206 100 196 92 190 80 C200 90 210 94 222 98 Z',
    eye: 'M218 104 C226 96 240 96 248 102 C242 110 226 112 218 104 Z',
    laces: 'M156 92 L164 100 L156 108 L164 116 L158 124 L166 132',
  };

  // Shoe drawn with the ankle at (200, 700) and the foot flat (θ = 90).
  var SHOE = {
    upper: 'M182 692 L208 692 C222 698 238 704 246 712 C250 718 248 724 240 726 L180 726 C176 714 176 700 182 692 Z',
    sole: 'M178 722 L244 722 Q250 726 244 730 L178 730 Z',
    laces: 'M204 698 L214 702 M210 694 L220 699',
  };

  // ---------------------------------------------------------------- math
  var DEG = Math.PI / 180;
  function dir(theta) {
    return [Math.sin(theta * DEG), Math.cos(theta * DEG)];
  }
  function add(p, v, k) {
    k = k === undefined ? 1 : k;
    return [p[0] + v[0] * k, p[1] + v[1] * k];
  }
  function sub(a, b) {
    return [a[0] - b[0], a[1] - b[1]];
  }
  function len(v) {
    return Math.sqrt(v[0] * v[0] + v[1] * v[1]);
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function lerpPt(a, b, t) {
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  }
  function angleOf(v) {
    return Math.atan2(v[0], v[1]) / DEG;
  }
  /** Shortest-path angle interpolation, so 170° → -170° doesn't spin the long way. */
  function lerpAngle(a, b, t) {
    var d = ((((b - a) % 360) + 540) % 360) - 180;
    return a + d * t;
  }
  function clamp(x, lo, hi) {
    return Math.max(lo, Math.min(hi, x));
  }
  function fmt(n) {
    return (Math.round(n * 10) / 10).toString();
  }
  function pt(p) {
    return fmt(p[0]) + ' ' + fmt(p[1]);
  }

  var ease = {
    linear: function (t) {
      return t;
    },
    in: function (t) {
      return t * t;
    },
    out: function (t) {
      return 1 - (1 - t) * (1 - t);
    },
    inOut: function (t) {
      return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    },
  };

  // ---------------------------------------------------------------- solver
  var warned = {};
  function warnOnce(key, msg) {
    if (warned[key]) return;
    warned[key] = true;
    if (typeof console !== 'undefined') console.warn('[Brasa] ' + msg);
  }

  /**
   * Two-bone IK. Returns {upper, lower} angles placing the end at `target`.
   * bend = +1 bends the middle joint toward the facing direction (knees forward
   * when standing); -1 bends it the other way (elbows behind when arms hang).
   */
  function solveTwoBone(root, target, l1, l2, bend, key) {
    var v = sub(target, root);
    var d = len(v);
    var dMax = l1 + l2 - 0.01;
    var dMin = Math.abs(l1 - l2) + 0.01;
    if (d > dMax + 1) warnOnce(key + 'far', key + ': target is out of reach by ' + fmt(d - dMax) + ' units; limb straightened.');
    d = clamp(d, dMin, dMax);
    var base = angleOf(v);
    var a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) / DEG;
    var upper = base + (bend >= 0 ? a : -a);
    var mid = add(root, dir(upper), l1);
    var lower = angleOf(sub(target, mid));
    return { upper: upper, lower: lower };
  }

  function solveLimb(rootPt, spec, kind, key) {
    // kind: 'leg' | 'arm'
    var l1 = kind === 'leg' ? BODY.thigh : BODY.upperArm;
    var l2 = kind === 'leg' ? BODY.shin : BODY.forearm;
    var a1, a2;
    var target = kind === 'leg' ? spec.ankle : spec.wrist;
    if (target) {
      var bend = spec.bend !== undefined ? spec.bend : kind === 'leg' ? 1 : -1;
      var s = solveTwoBone(rootPt, target, l1, l2, bend, key);
      a1 = s.upper;
      a2 = s.lower;
    } else {
      a1 = kind === 'leg' ? spec.thigh : spec.upperArm;
      a2 = kind === 'leg' ? spec.shin : spec.forearm;
      if (a1 === undefined) a1 = kind === 'leg' ? 0 : 4;
      if (a2 === undefined) a2 = kind === 'leg' ? 0 : 16;
    }
    var mid = add(rootPt, dir(a1), l1);
    var end = add(mid, dir(a2), l2);
    var out = { root: rootPt, a1: a1, a2: a2, mid: mid, end: end };
    if (kind === 'leg') {
      out.foot = spec.foot !== undefined ? spec.foot : 90;
      out.toe = add(end, dir(out.foot), BODY.foot);
    }
    return out;
  }

  /**
   * Resolve a pose into joint positions.
   *
   * pose = {
   *   pelvis: [x, y],              // hip joint
   *   torso: 180,                  // or torsoTo: [x, y] to aim the shoulder at a point
   *   shoulder: [x, y],            // alternative root for hand-supported poses: give shoulder + torso, pelvis is derived
   *   head: 180,                   // optional, defaults to the torso angle
   *   near: { ankle: [x,y], bend, foot } | { thigh, shin, foot },   // legs: IK or FK
   *   far:  same as near (optional; defaults to near shifted back),
   *   nearArm: { wrist: [x,y], bend } | { upperArm, forearm },
   *   farArm:  same (optional),
   *   anchor: { joint: 'nearAnkle'|'nearToe'|'farAnkle'|'nearWrist'|'pelvis'|'shoulder', at: [x,y] }  // optional, FK poses
   * }
   */
  function solve(pose) {
    var torso, pelvis, shoulder;
    if (pose.shoulder) {
      // Shoulder-rooted pose (hands on the floor): pelvis derived from shoulder + torso angle,
      // so interpolated frames keep the torso length exact and planted hands stay planted.
      if (pose.torso === undefined) throw new Error('A pose with `shoulder` needs a `torso` angle.');
      torso = pose.torso;
      shoulder = pose.shoulder.slice();
      pelvis = add(shoulder, dir(torso), -BODY.torso);
    } else {
      pelvis = pose.pelvis ? pose.pelvis.slice() : [200, 425];
      torso = pose.torsoTo ? angleOf(sub(pose.torsoTo, pelvis)) : pose.torso !== undefined ? pose.torso : 180;
      shoulder = add(pelvis, dir(torso), BODY.torso);
    }
    var head = pose.head !== undefined ? pose.head : torso;

    // Front view (pose.frontal = 1 | -1): Brasa faces the camera. The hips and shoulders spread
    // across the image, so each limb gets its own root: `near` limbs on the +lat side, `far` on
    // the −lat side, where lat = frontal × (the torso's front normal, now an in-image direction).
    var frontal = pose.frontal ? (pose.frontal < 0 ? -1 : 1) : 0;
    var lat = frontal ? front(torso, true).map(function (x) { return x * frontal; }) : null;
    var nearHip = frontal ? add(pelvis, lat, BODY.hipHalf) : pelvis;
    var farHip = frontal ? add(pelvis, lat, -BODY.hipHalf) : pelvis;
    var nearSh = frontal ? add(shoulder, lat, BODY.shoulderHalf) : shoulder;
    var farSh = frontal ? add(shoulder, lat, -BODY.shoulderHalf) : shoulder;

    var near = solveLimb(nearHip, pose.near || {}, 'leg', 'near leg');
    var far = solveLimb(farHip, pose.far || pose.near || {}, 'leg', 'far leg');
    var nearArm = solveLimb(nearSh, pose.nearArm || {}, 'arm', 'near arm');
    var farArm = solveLimb(farSh, pose.farArm || pose.nearArm || {}, 'arm', 'far arm');

    var j = {
      pelvis: pelvis,
      shoulder: shoulder,
      torso: torso,
      head: head,
      near: near,
      far: far,
      nearArm: nearArm,
      farArm: farArm,
      farIsCopy: !pose.far,
      farArmIsCopy: !pose.farArm,
      frontal: frontal,
      lat: lat,
      curl: pose.curl ? clamp(pose.curl, 0, 1) : 0,
    };

    if (pose.anchor) {
      var names = {
        nearAnkle: near.end,
        nearToe: near.toe,
        nearKnee: near.mid,
        farAnkle: far.end,
        farToe: far.toe,
        nearWrist: nearArm.end,
        farWrist: farArm.end,
        pelvis: pelvis,
        shoulder: shoulder,
      };
      var p = names[pose.anchor.joint];
      if (!p) throw new Error('Unknown anchor joint: ' + pose.anchor.joint);
      translateJoints(j, sub(pose.anchor.at, p));
    }
    return j;
  }

  function translateJoints(j, v) {
    function mv(p) {
      p[0] += v[0];
      p[1] += v[1];
    }
    mv(j.pelvis);
    mv(j.shoulder);
    [j.near, j.far, j.nearArm, j.farArm].forEach(function (l) {
      // root of legs is the pelvis and of arms the shoulder: already moved (shared refs)
      if (l.root !== j.pelvis && l.root !== j.shoulder) mv(l.root); // own root (front view)
      mv(l.mid);
      mv(l.end);
      if (l.toe) mv(l.toe);
    });
  }

  // ---------------------------------------------------------------- interpolation
  var ANGLE_KEYS = { torso: 1, head: 1, thigh: 1, shin: 1, foot: 1, upperArm: 1, forearm: 1 };

  /** Interpolate two poses (numbers, [x,y] points and nested objects). */
  function lerpPose(a, b, t) {
    if (a === undefined) return b;
    if (b === undefined) return a;
    if (typeof a === 'number' && typeof b === 'number') return lerp(a, b, t);
    if (Array.isArray(a) && Array.isArray(b)) return a.map(function (v, i) {
      return lerp(v, b[i], t);
    });
    if (typeof a === 'object' && typeof b === 'object') {
      var out = {};
      var keys = {};
      Object.keys(a).forEach(function (k) {
        keys[k] = 1;
      });
      Object.keys(b).forEach(function (k) {
        keys[k] = 1;
      });
      Object.keys(keys).forEach(function (k) {
        if (ANGLE_KEYS[k] && typeof a[k] === 'number' && typeof b[k] === 'number') out[k] = lerpAngle(a[k], b[k], t);
        else if (k === 'anchor' || k === 'bend' || k === 'joint') out[k] = t < 0.5 ? (a[k] !== undefined ? a[k] : b[k]) : b[k] !== undefined ? b[k] : a[k];
        else out[k] = lerpPose(a[k], b[k], t);
      });
      return out;
    }
    return t < 0.5 ? a : b;
  }

  // ---------------------------------------------------------------- drawing helpers
  function line(a, b) {
    return 'M' + pt(a) + ' L' + pt(b);
  }
  function stroke(d, color, width, extra) {
    return '<path d="' + d + '" stroke="' + color + '" stroke-width="' + width + '" stroke-linecap="round" fill="none"' + (extra || '') + '></path>';
  }
  function front(theta, isTrunk) {
    // Front-of-body normal for a segment. Limbs point away from the trunk, so
    // their front is d(θ+90); trunk segments (torso, head) use d(θ-90).
    return dir(isTrunk ? theta - 90 : theta + 90);
  }

  function shoe(ankle, footAngle, color, opacity) {
    var rot = 90 - footAngle;
    return (
      '<g transform="translate(' + pt(sub(ankle, [200, 700])) + ') rotate(' + fmt(rot) + ' 200 700)"' + (opacity !== undefined ? ' opacity="' + opacity + '"' : '') + '>' +
      '<path d="M200 684 L200 698" stroke="' + PALETTE.bone + '" stroke-width="37"></path>' +
      '<path d="' + SHOE.upper + '" fill="' + color + '"></path>' +
      '<path d="' + SHOE.sole + '" fill="' + PALETTE.bone + '"></path>' +
      '<path d="' + SHOE.laces + '" stroke="' + PALETTE.bone + '" stroke-width="2.5" stroke-linecap="round" fill="none"></path>' +
      '</g>'
    );
  }

  function leg(l, skin, palette, isFar) {
    var s = '';
    if (!isFar) {
      // calf: behind the upper shin
      var w = dir(l.a2);
      var back = front(l.a2, false).map(function (x) {
        return -x;
      });
      var calf = add(lerpPt(l.mid, l.end, 0.32), back, 10);
      s += '<ellipse cx="' + fmt(calf[0]) + '" cy="' + fmt(calf[1]) + '" rx="14" ry="32" fill="' + skin + '" transform="rotate(' + fmt(-l.a2) + ' ' + pt(calf) + ')"></ellipse>';
      void w;
    }
    s += stroke(line(l.mid, l.end), skin, isFar ? 34 : 36);
    s += stroke(line(l.root, l.mid), skin, isFar ? 50 : 54);
    if (!isFar) s += '<circle cx="' + fmt(l.mid[0]) + '" cy="' + fmt(l.mid[1]) + '" r="19" fill="' + skin + '"></circle>';
    s += shoe(l.end, l.foot, palette.rosa, isFar ? 0.75 : undefined);
    return s;
  }

  function arm(a, skin, palette, isFar) {
    var s = '';
    if (!isFar) s += '<circle cx="' + fmt(a.root[0]) + '" cy="' + fmt(a.root[1] + 2) + '" r="20" fill="' + skin + '"></circle>';
    s += stroke(line(a.root, a.mid), skin, isFar ? 28 : 32);
    s += stroke(line(a.mid, a.end), skin, isFar ? 24 : 28);
    s += '<path d="' + line(lerpPt(a.mid, a.end, 0.75), lerpPt(a.mid, a.end, 0.9)) + '" stroke="' + palette.gold + '" stroke-width="' + (isFar ? 26 : 30) + '" fill="none"></path>';
    var fist = add(a.end, dir(a.a2), 12);
    s += '<circle cx="' + fmt(fist[0]) + '" cy="' + fmt(fist[1]) + '" r="' + (isFar ? 14 : 16) + '" fill="' + skin + '"></circle>';
    return s;
  }

  function torsoShape(j) {
    var u = dir(j.torso);
    var f = front(j.torso, true);
    var top = add(j.shoulder, u, 10);
    var SH = sub(j.shoulder, j.pelvis);
    // curl (0..1): spinal flexion. The back bows out and the belly draws in between the
    // same pelvis and shoulder joints (Jefferson curl, cat). 0 = the usual long spine.
    var k = j.curl || 0;
    var p1 = add(j.pelvis, f, -26);
    var p2 = add(j.pelvis, f, 22);
    var p3 = add(top, f, 22);
    var p4 = add(top, f, -20);
    var c1 = add(add(j.pelvis, SH, 0.35), f, 26 - 34 * k);
    var c2 = add(add(j.pelvis, SH, 0.75), f, 40 - 40 * k);
    var c3 = add(add(j.pelvis, SH, 0.75), f, -26 - 80 * k);
    var c4 = add(add(j.pelvis, SH, 0.3), f, -14 - 80 * k);
    return 'M' + pt(p1) + ' L' + pt(p2) + ' C' + pt(c1) + ' ' + pt(c2) + ' ' + pt(p3) + ' L' + pt(p4) + ' C' + pt(c3) + ' ' + pt(c4) + ' ' + pt(p1) + ' Z';
  }

  function headGroup(j, palette, clipId) {
    var hd = dir(j.head);
    var c = add(add(j.shoulder, hd, BODY.headOffset), front(j.head, true), 4);
    var rot = 180 - j.head;
    return (
      stroke(line(add(j.shoulder, hd, BODY.neckFrom), add(j.shoulder, hd, BODY.neckTo)), palette.skin, 26) +
      '<g transform="translate(' + pt(c) + ') rotate(' + fmt(rot) + ') translate(-200 -98)">' +
      '<path d="' + MASK_SIDE.head + '" fill="' + palette.mask + '"></path>' +
      '<g clip-path="url(#' + clipId + ')"><path d="' + MASK_SIDE.crest + '" fill="' + palette.ember + '"></path><path d="' + MASK_SIDE.crestCore + '" fill="' + palette.gold + '"></path></g>' +
      '<path d="' + MASK_SIDE.eyeFlare + '" fill="' + palette.ember + '"></path>' +
      '<path d="' + MASK_SIDE.eye + '" fill="' + palette.bone + '" stroke="' + palette.gold + '" stroke-width="2.5"></path>' +
      '<circle cx="238" cy="103" r="4" fill="' + palette.ink + '"></circle>' +
      '<ellipse cx="241" cy="141" rx="7" ry="9" fill="' + palette.skin + '" stroke="' + palette.gold + '" stroke-width="2.5"></ellipse>' +
      '<path d="' + MASK_SIDE.laces + '" stroke="' + palette.gold + '" stroke-width="2.5" stroke-linejoin="round" fill="none"></path>' +
      '</g>'
    );
  }

  function shorts(j, palette) {
    var f = front(j.torso, true);
    var c = add(j.pelvis, f, -6);
    var waistMid = add(j.pelvis, dir(j.torso), 26);
    var s = '';
    s += '<circle cx="' + fmt(c[0]) + '" cy="' + fmt(c[1]) + '" r="36" fill="' + palette.shorts + '"></circle>';
    s += '<path d="' + line(j.pelvis, lerpPt(j.pelvis, j.near.mid, 0.42)) + '" stroke="' + palette.shorts + '" stroke-width="60" fill="none"></path>';
    s += '<path d="' + line(add(waistMid, f, -28), add(waistMid, f, 24)) + '" stroke="' + palette.rosa + '" stroke-width="10" fill="none"></path>';
    return s;
  }


  // ---------------------------------------------------------------- front view
  // Used when a pose has `frontal`. Same joints, drawn facing the camera: belly, face and
  // toes toward the viewer. Feet are seen toe-on, so a foot lying on its outer edge
  // (side plank) rests on the floor with the side of the shoe.
  function shoeFront(l, color) {
    // local +y runs along the shin (knee → ankle → sole); x across the foot
    return (
      '<g transform="translate(' + pt(l.end) + ') rotate(' + fmt(-l.a2) + ')">' +
      '<rect x="-20" y="-6" width="40" height="14" rx="5" fill="' + PALETTE.bone + '"></rect>' +
      '<path d="M-23 4 L23 4 Q28 4 28 10 L28 32 Q28 42 18 42 L-18 42 Q-28 42 -28 32 L-28 10 Q-28 4 -23 4 Z" fill="' + color + '"></path>' +
      '<ellipse cx="0" cy="24" rx="16" ry="11" fill="' + PALETTE.ink + '" opacity="0.18"></ellipse>' +
      '<path d="M-10 12 L10 12 M-8 18 L8 18" stroke="' + PALETTE.bone + '" stroke-width="2.5" stroke-linecap="round"></path>' +
      '<rect x="-29" y="39" width="58" height="9" rx="4" fill="' + PALETTE.bone + '"></rect>' +
      '</g>'
    );
  }
  function legFront(l, skin, palette) {
    var s = '';
    s += stroke(line(l.mid, l.end), skin, 36);
    s += stroke(line(l.root, l.mid), skin, 54);
    s += '<circle cx="' + fmt(l.mid[0]) + '" cy="' + fmt(l.mid[1]) + '" r="19" fill="' + skin + '"></circle>';
    s += '<ellipse cx="' + fmt(l.mid[0]) + '" cy="' + fmt(l.mid[1]) + '" rx="9" ry="11" fill="' + palette.skinShade + '" opacity="0.25" transform="rotate(' + fmt(-l.a1) + ' ' + pt(l.mid) + ')"></ellipse>';
    s += shoeFront(l, palette.rosa);
    return s;
  }
  function torsoFront(j, palette) {
    var u = dir(j.torso);
    var n = j.lat;
    var SH = sub(j.shoulder, j.pelvis);
    function P(t, w) {
      return add(add(j.pelvis, SH, t), n, w);
    }
    var top = add(j.shoulder, u, 14);
    var d =
      'M' + pt(P(-0.08, 44)) +
      ' C' + pt(P(0.2, 44)) + ' ' + pt(P(0.4, 36)) + ' ' + pt(P(0.55, 40)) +
      ' C' + pt(P(0.72, 50)) + ' ' + pt(P(0.9, 54)) + ' ' + pt(add(top, n, 46)) +
      ' L' + pt(add(top, n, -46)) +
      ' C' + pt(P(0.9, -54)) + ' ' + pt(P(0.72, -50)) + ' ' + pt(P(0.55, -40)) +
      ' C' + pt(P(0.4, -36)) + ' ' + pt(P(0.2, -44)) + ' ' + pt(P(-0.08, -44)) + ' Z';
    var s = '<path d="' + d + '" fill="' + palette.skin + '"></path>';
    // belly toward the camera: centre line, navel, chest line
    s += stroke(line(P(0.3, 0), P(0.72, 0)), palette.skinShade, 2.5, ' opacity="0.45"');
    s += '<ellipse cx="' + fmt(P(0.3, 0)[0]) + '" cy="' + fmt(P(0.3, 0)[1]) + '" rx="3.5" ry="4.5" fill="' + palette.skinShade + '"></ellipse>';
    s += '<path d="M' + pt(P(0.72, 40)) + ' Q' + pt(P(0.68, 14)) + ' ' + pt(P(0.74, 2)) + ' M' + pt(P(0.72, -40)) + ' Q' + pt(P(0.68, -14)) + ' ' + pt(P(0.74, -2)) + '" stroke="' + palette.skinShade + '" stroke-width="2.5" fill="none" opacity="0.5"></path>';
    return s;
  }
  function shortsFront(j, palette) {
    var u = dir(j.torso);
    var n = j.lat;
    var w1 = add(add(j.pelvis, u, 26), n, 45);
    var w2 = add(add(j.pelvis, u, 26), n, -45);
    var crotch = add(j.pelvis, u, -34);
    var s = '';
    s += stroke(line(j.near.root, lerpPt(j.near.root, j.near.mid, 0.4)), palette.shorts, 62);
    s += stroke(line(j.far.root, lerpPt(j.far.root, j.far.mid, 0.4)), palette.shorts, 62);
    s += '<path d="M' + pt(w1) + ' L' + pt(w2) + ' L' + pt(add(j.far.root, n, -30)) + ' L' + pt(crotch) + ' L' + pt(add(j.near.root, n, 30)) + ' Z" fill="' + palette.shorts + '"></path>';
    s += stroke(line(w1, w2), palette.rosa, 10);
    return s;
  }
  function headFront(j, palette) {
    var hd = dir(j.head);
    var c = add(j.shoulder, hd, BODY.headOffset);
    var rot = 180 - j.head;
    var eye = 'M-34 4 C-28 -6 -12 -6 -8 4 C-14 12 -28 12 -34 4 Z';
    var flare = 'M-38 -4 C-32 -18 -18 -22 -6 -14 C-18 -12 -28 -8 -38 -4 Z';
    return (
      stroke(line(add(j.shoulder, hd, BODY.neckFrom), add(j.shoulder, hd, BODY.neckTo)), palette.skin, 34) +
      '<g transform="translate(' + pt(c) + ') rotate(' + fmt(rot) + ')">' +
      '<path d="M0 -58 C30 -58 48 -34 48 -4 C48 20 40 44 22 56 C14 62 -14 62 -22 56 C-40 44 -48 20 -48 -4 C-48 -34 -30 -58 0 -58 Z" fill="' + palette.mask + '"></path>' +
      // ember crest up the forehead, gold core
      '<path d="M0 -12 C-12 -24 -16 -40 -6 -56 C-2 -48 4 -48 6 -58 C16 -42 16 -24 0 -12 Z" fill="' + palette.ember + '"></path>' +
      '<path d="M0 -18 C-6 -26 -8 -36 -2 -46 C0 -40 4 -40 6 -46 C10 -36 8 -26 0 -18 Z" fill="' + palette.gold + '"></path>' +
      '<path d="' + flare + '" fill="' + palette.ember + '"></path><path d="' + flare + '" fill="' + palette.ember + '" transform="scale(-1 1)"></path>' +
      '<path d="' + eye + '" fill="' + palette.bone + '" stroke="' + palette.gold + '" stroke-width="2.5"></path>' +
      '<path d="' + eye + '" fill="' + palette.bone + '" stroke="' + palette.gold + '" stroke-width="2.5" transform="scale(-1 1)"></path>' +
      '<circle cx="-20" cy="4" r="4" fill="' + palette.ink + '"></circle><circle cx="20" cy="4" r="4" fill="' + palette.ink + '"></circle>' +
      '<ellipse cx="0" cy="38" rx="9" ry="8" fill="' + palette.skin + '" stroke="' + palette.gold + '" stroke-width="2.5"></ellipse>' +
      '</g>'
    );
  }
  // Muscles visible from the front; the rest are skipped in this view.
  var FRONT_MUSCLES = {
    core: function (j, c, op) {
      return stroke(line(lerpPt(j.pelvis, j.shoulder, 0.15), lerpPt(j.pelvis, j.shoulder, 0.62)), c, 30, ' opacity="' + op + '"');
    },
    obliques: function (j, c, op) {
      var a = lerpPt(j.pelvis, j.shoulder, 0.12), b = lerpPt(j.pelvis, j.shoulder, 0.55);
      return [1, -1].map(function (k) {
        return stroke(line(add(a, j.lat, k * 32), add(b, j.lat, k * 32)), c, 16, ' opacity="' + op + '"');
      }).join('');
    },
    glutes: function (j, c, op) {
      // glute medius on the outer hip
      return [j.near.root, j.far.root].map(function (r, i) {
        var g = add(r, j.lat, (i ? -1 : 1) * 22);
        return '<circle cx="' + fmt(g[0]) + '" cy="' + fmt(g[1]) + '" r="20" fill="' + c + '" opacity="' + op + '"></circle>';
      }).join('');
    },
    shoulders: function (j, c, op) {
      return [j.nearArm.root, j.farArm.root].map(function (r) {
        return '<circle cx="' + fmt(r[0]) + '" cy="' + fmt(r[1]) + '" r="21" fill="' + c + '" opacity="' + op + '"></circle>';
      }).join('');
    },
    quads: function (j, c, op) {
      return [j.near, j.far].map(function (l) {
        return stroke(line(lerpPt(l.root, l.mid, 0.3), lerpPt(l.root, l.mid, 0.88)), c, 24, ' opacity="' + op + '"');
      }).join('');
    },
    adductors: function (j, c, op) {
      return [[j.near, -1], [j.far, 1]].map(function (x) {
        var l = x[0];
        return stroke(line(add(lerpPt(l.root, l.mid, 0.3), j.lat, x[1] * 14), add(lerpPt(l.root, l.mid, 0.8), j.lat, x[1] * 12)), c, 12, ' opacity="' + op + '"');
      }).join('');
    },
    chest: function (j, c, op) {
      return stroke(line(add(lerpPt(j.pelvis, j.shoulder, 0.8), j.lat, 30), add(lerpPt(j.pelvis, j.shoulder, 0.8), j.lat, -30)), c, 22, ' opacity="' + op + '"');
    },
  };
  function frontBody(j, palette, opts, body) {
    // support (near) arm and legs behind the trunk, then trunk, then the top arm in front
    body.push(arm(j.nearArm, palette.skinFar, palette, false));
    body.push(legFront(j.near, palette.skinFar, palette));
    body.push(legFront(j.far, palette.skin, palette));
    body.push(torsoFront(j, palette));
    body.push(shortsFront(j, palette));
    var hl = opts.highlights || {};
    Object.keys(hl).forEach(function (m) {
      var h = hl[m];
      if (!h || !FRONT_MUSCLES[m]) return;
      var level = h.level === undefined ? 1 : h.level;
      if (level <= 0) return;
      body.push(FRONT_MUSCLES[m](j, h.state === 'stretch' ? palette.stretch : palette.work, fmt(clamp(0.2 + 0.75 * level, 0, 0.95))));
    });
    if (opts.spine) {
      // body line: between the feet → between the shoulders, through the hips
      var a = lerpPt(j.near.end, j.far.end, 0.5);
      var b = add(j.shoulder, dir(j.head), 40);
      body.push('<path d="' + line(a, b) + '" stroke="' + palette.bone + '" stroke-width="3" stroke-dasharray="8 7" opacity="0.7" fill="none"></path>');
    }
    body.push(headFront(j, palette));
    body.push(arm(j.farArm, palette.skin, palette, false));
  }

  // ---------------------------------------------------------------- muscles
  /**
   * Muscle regions, drawn on the NEAR side as translucent overlays.
   * Each returns SVG for a colour + opacity.
   */
  var MUSCLES = {
    glutes: function (j, color, op) {
      var l = j.near;
      var v = dir(l.a1);
      var back = front(l.a1, false).map(function (x) {
        return -x;
      });
      var g = add(add(j.pelvis, back, 16), v, 4);
      return '<ellipse cx="' + fmt(g[0]) + '" cy="' + fmt(g[1]) + '" rx="22" ry="28" fill="' + color + '" opacity="' + op + '" transform="rotate(' + fmt(-l.a1) + ' ' + pt(g) + ')"></ellipse>';
    },
    hamstrings: function (j, color, op) {
      return segStrip(j.near.root, j.near.mid, j.near.a1, false, -1, 0.25, 0.9, 16, 12, 20, color, op);
    },
    quads: function (j, color, op) {
      return segStrip(j.near.root, j.near.mid, j.near.a1, false, 1, 0.3, 0.88, 14, 10, 22, color, op);
    },
    hipFlexors: function (j, color, op) {
      var f = front(j.torso, true);
      var a = add(add(j.pelvis, dir(j.torso), 30), f, 12);
      var b = add(lerpPt(j.near.root, j.near.mid, 0.3), front(j.near.a1, false), 14);
      return stroke(line(a, b), color, 16, ' opacity="' + op + '"');
    },
    adductors: function (j, color, op) {
      return segStrip(j.near.root, j.near.mid, j.near.a1, false, 0, 0.35, 0.8, 0, 0, 14, color, op);
    },
    calves: function (j, color, op) {
      return segStrip(j.near.mid, j.near.end, j.near.a2, false, -1, 0.15, 0.6, 12, 8, 20, color, op);
    },
    shins: function (j, color, op) {
      return segStrip(j.near.mid, j.near.end, j.near.a2, false, 1, 0.15, 0.8, 8, 8, 10, color, op);
    },
    core: function (j, color, op) {
      return segStrip(j.pelvis, j.shoulder, j.torso, true, 1, 0.15, 0.6, 18, 22, 20, color, op);
    },
    obliques: function (j, color, op) {
      return segStrip(j.pelvis, j.shoulder, j.torso, true, 0, 0.12, 0.55, 0, 0, 26, color, op);
    },
    lowerBack: function (j, color, op) {
      var k = j.curl || 0; // follow the bowed back
      return segStrip(j.pelvis, j.shoulder, j.torso, true, -1, 0.1, 0.45, 18 + 30 * k, 16 + 58 * k, 14, color, op);
    },
    upperBack: function (j, color, op) {
      var k = j.curl || 0;
      return segStrip(j.pelvis, j.shoulder, j.torso, true, -1, 0.55, 0.92, 16 + 58 * k, 14 + 28 * k, 18, color, op);
    },
    chest: function (j, color, op) {
      return segStrip(j.pelvis, j.shoulder, j.torso, true, 1, 0.65, 0.9, 30, 24, 18, color, op);
    },
    shoulders: function (j, color, op) {
      return '<circle cx="' + fmt(j.shoulder[0]) + '" cy="' + fmt(j.shoulder[1] + 2) + '" r="21" fill="' + color + '" opacity="' + op + '"></circle>';
    },
    triceps: function (j, color, op) {
      var a = j.nearArm;
      return segStrip(a.root, a.mid, a.a1, false, -1, 0.2, 0.85, 9, 7, 12, color, op);
    },
  };

  function segStrip(p0, p1, theta, isTrunk, side, t0, t1, off0, off1, width, color, op) {
    var n = front(theta, isTrunk);
    var a = add(lerpPt(p0, p1, t0), n, side * off0);
    var b = add(lerpPt(p0, p1, t1), n, side * off1);
    return stroke(line(a, b), color, width, ' opacity="' + op + '"');
  }

  // ---------------------------------------------------------------- cues
  var JOINT_NAMES = ['pelvis', 'shoulder', 'nearKnee', 'nearAnkle', 'nearToe', 'nearElbow', 'nearWrist', 'head'];
  function jointPoint(j, name) {
    switch (name) {
      case 'pelvis':
        return j.pelvis;
      case 'shoulder':
        return j.shoulder;
      case 'nearKnee':
        return j.near.mid;
      case 'nearAnkle':
        return j.near.end;
      case 'nearToe':
        return j.near.toe;
      case 'farKnee':
        return j.far.mid;
      case 'nearElbow':
        return j.nearArm.mid;
      case 'nearWrist':
        return j.nearArm.end;
      case 'head':
        return add(j.shoulder, dir(j.head), BODY.headOffset);
      default:
        throw new Error('Unknown joint "' + name + '". Use one of: ' + JOINT_NAMES.join(', '));
    }
  }

  function arrowSvg(from, to, color, label) {
    var v = sub(to, from);
    var L = len(v) || 1;
    var u = [v[0] / L, v[1] / L];
    var n = [-u[1], u[0]];
    var shaftEnd = add(to, u, -12);
    var h1 = add(add(to, u, -16), n, 10);
    var h2 = add(add(to, u, -16), n, -10);
    var s = stroke(line(from, shaftEnd), color, 5);
    s += '<path d="M' + pt(to) + ' L' + pt(h1) + ' L' + pt(h2) + ' Z" fill="' + color + '"></path>';
    if (label) {
      var mid = lerpPt(from, to, 0.5);
      var lp = add(mid, [0, -1], 18);
      s += '<text x="' + fmt(lp[0]) + '" y="' + fmt(lp[1]) + '" text-anchor="middle" font-family="Inter, IBM Plex Sans, Arial, sans-serif" font-size="14" font-weight="700" letter-spacing="1.5" fill="' + color + '">' + escapeXml(label) + '</text>';
    }
    return s;
  }

  function escapeXml(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  // ---------------------------------------------------------------- render
  var uid = 0;

  /**
   * Render a pose to an SVG string.
   * opts: {
   *   viewBox: [x, y, w, h]  (default [0, 20, 520, 760]),
   *   width, height           (attributes; default 100% / auto via viewBox),
   *   facing: 1 | -1,
   *   background: colour | null,
   *   ground: true,
   *   highlights: { glutes: { state: 'work'|'stretch', level: 0..1 }, ... },
   *   spine: true | false     (dashed "keep it long" line along the back),
   *   arrows: [{ from: 'pelvis', vector: [-70, 0], offset: [0, -2], label: 'HIPS BACK' }],
   *   props: [{ type: 'wall', x: 60, side: 'left' }, { type: 'block', x, y, w, h }],
   *   palette: { ...overrides },
   *   title: 'accessible description'
   * }
   */
  function renderSVG(pose, opts) {
    opts = opts || {};
    var palette = Object.assign({}, PALETTE, opts.palette || {});
    var j = pose && pose.pelvis !== undefined && pose.near && pose.near.end ? pose : solve(pose);
    var vb = opts.viewBox || [0, 20, 520, 760];
    var clipId = 'brasaHead' + ++uid;
    var parts = [];

    if (opts.background) parts.push('<rect x="' + vb[0] + '" y="' + vb[1] + '" width="' + vb[2] + '" height="' + vb[3] + '" fill="' + opts.background + '"></rect>');
    if (opts.ground !== false) {
      parts.push('<path d="M' + (vb[0] + 20) + ' ' + GROUND_Y + ' L' + (vb[0] + vb[2] - 20) + ' ' + GROUND_Y + '" stroke="' + palette.ground + '" stroke-width="2"></path>');
    }

    var body = [];
    // props (walls, boxes) sit behind Brasa and mirror with him
    (opts.props || []).forEach(function (pr) {
      body.push(propSvg(pr, vb, palette));
    });
    if (j.frontal) {
      frontBody(j, palette, opts, body);
    } else {
    // far side (behind)
    var farLeg = j.far;
    if (j.farIsCopy) farLeg = offsetLimb(j.far, front(j.torso, true), -8);
    body.push(leg(farLeg, palette.skinFar, palette, true));
    var farArm = j.farArm;
    if (j.farArmIsCopy) farArm = offsetLimb(j.farArm, front(j.torso, true), -6);
    body.push(arm(farArm, palette.skinFar, palette, true));
    // near leg
    body.push(leg(j.near, palette.skin, palette, false));
    // torso, shorts
    body.push('<path d="' + torsoShape(j) + '" fill="' + palette.skin + '"></path>');
    body.push(shorts(j, palette));
    // muscles
    var hl = opts.highlights || {};
    Object.keys(hl).forEach(function (m) {
      var h = hl[m];
      if (!h || !MUSCLES[m]) {
        if (!MUSCLES[m]) warnOnce('muscle' + m, 'Unknown muscle "' + m + '". Known: ' + Object.keys(MUSCLES).join(', '));
        return;
      }
      var level = h.level === undefined ? 1 : h.level;
      if (level <= 0) return;
      var color = h.state === 'stretch' ? palette.stretch : palette.work;
      body.push(MUSCLES[m](j, color, fmt(clamp(0.2 + 0.75 * level, 0, 0.95))));
    });
    // spine cue
    if (opts.spine) {
      var f = front(j.torso, true);
      var u = dir(j.torso);
      var a = add(add(j.pelvis, u, 30), f, -34);
      var b = add(add(j.shoulder, u, -10), f, -30);
      body.push('<path d="' + line(a, b) + '" stroke="' + palette.bone + '" stroke-width="3" stroke-dasharray="8 7" opacity="0.8" fill="none"></path>');
    }
    // head, near arm
    body.push(headGroup(j, palette, clipId));
    body.push(arm(j.nearArm, palette.skin, palette, false));
    }
    // arrows
    (opts.arrows || []).forEach(function (ar) {
      var base = add(jointPoint(j, ar.from), ar.offset || [0, 0]);
      body.push(arrowSvg(base, add(base, ar.vector), ar.color || palette.cue, ar.label));
    });

    var facing = opts.facing === -1 ? -1 : 1;
    var cx = vb[0] + vb[2] / 2;
    var g = facing === -1 ? '<g transform="translate(' + fmt(2 * cx) + ' 0) scale(-1 1)">' + body.join('') + '</g>' : body.join('');

    var size = (opts.width ? ' width="' + opts.width + '"' : '') + (opts.height ? ' height="' + opts.height + '"' : '');
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb.join(' ') + '"' + size + ' role="img" aria-label="' + escapeXml(opts.title || 'Brasa, the Forced to Slow Down masked runner') + '">' +
      '<defs><clipPath id="' + clipId + '"><path d="' + MASK_SIDE.head + '"></path></clipPath></defs>' +
      parts.join('') + g + '</svg>'
    );
  }

  /**
   * Simple scene props.
   *   { type: 'wall', x: 60, side: 'left' | 'right' }  — wall surface at x, solid toward `side`
   *   { type: 'block', x, y, w, h }                     — box / step / bench (top-left corner, size)
   */
  function propSvg(pr, vb, palette) {
    var fill = pr.fill || '#1C1B22';
    var edge = pr.edge || '#4A4950';
    if (pr.type === 'wall') {
      var top = vb[1] - 10;
      var x0 = pr.side === 'right' ? pr.x : vb[0] - 10;
      var w = pr.side === 'right' ? vb[0] + vb[2] + 10 - pr.x : pr.x - x0;
      return (
        '<rect x="' + fmt(x0) + '" y="' + fmt(top) + '" width="' + fmt(w) + '" height="' + fmt(GROUND_Y - top) + '" fill="' + fill + '"></rect>' +
        '<path d="M' + fmt(pr.x) + ' ' + fmt(top) + ' L' + fmt(pr.x) + ' ' + GROUND_Y + '" stroke="' + edge + '" stroke-width="3"></path>'
      );
    }
    if (pr.type === 'block') {
      return '<rect x="' + fmt(pr.x) + '" y="' + fmt(pr.y) + '" width="' + fmt(pr.w) + '" height="' + fmt(pr.h) + '" rx="4" fill="' + fill + '" stroke="' + edge + '" stroke-width="2"></rect>';
    }
    warnOnce('prop' + pr.type, 'Unknown prop type "' + pr.type + '" (use wall or block).');
    return '';
  }

  function offsetLimb(l, n, k) {
    function o(p) {
      return p ? add(p, n, k) : p;
    }
    return Object.assign({}, l, { root: o(l.root), mid: o(l.mid), end: o(l.end), toe: o(l.toe) });
  }

  // ---------------------------------------------------------------- timeline
  /**
   * Turn a drill definition into a function of time.
   * drill = {
   *   id, title, viewBox?, poses: { name: pose },
   *   phases: [{ label, seconds, from, via?: [poseNames], to, ease?, highlights?, arrows?, spine?, cue? }]
   * }
   * Phase highlights: { muscle: { state, level } } where level is a number or
   * [start, end] interpolated across the phase.
   */
  function timeline(drill) {
    var total = drill.phases.reduce(function (s, p) {
      return s + p.seconds;
    }, 0);
    function at(seconds) {
      var t = ((seconds % total) + total) % total;
      var acc = 0;
      for (var i = 0; i < drill.phases.length; i++) {
        var ph = drill.phases[i];
        if (t < acc + ph.seconds || i === drill.phases.length - 1) {
          var raw = clamp((t - acc) / ph.seconds, 0, 1);
          var e = (ease[ph.ease || 'inOut'] || ease.inOut)(raw);
          // from → (via...) → to, piecewise across the eased progress
          var chain = [ph.from].concat(ph.via || []).concat([ph.to || ph.from]);
          var segs = chain.length - 1;
          var seg = Math.min(Math.floor(e * segs), segs - 1);
          var local = e * segs - seg;
          var a = resolvePose(drill, chain[seg]);
          var b = resolvePose(drill, chain[seg + 1]);
          var hl = {};
          Object.keys(ph.highlights || {}).forEach(function (m) {
            var h = ph.highlights[m];
            var lv = Array.isArray(h.level) ? lerp(h.level[0], h.level[1], e) : h.level === undefined ? 1 : h.level;
            hl[m] = { state: h.state, level: lv };
          });
          return {
            pose: lerpPose(a, b, local),
            phase: ph,
            phaseIndex: i,
            progress: raw,
            highlights: hl,
            spine: ph.spine !== undefined ? ph.spine : drill.spine,
            arrows: ph.arrows || [],
            cue: ph.cue || '',
            time: t,
            duration: total,
          };
        }
        acc += ph.seconds;
      }
    }
    return { duration: total, at: at };
  }

  function resolvePose(drill, ref) {
    var p = typeof ref === 'string' ? drill.poses[ref] : ref;
    if (!p) throw new Error('Drill "' + drill.id + '": unknown pose "' + ref + '"');
    return p;
  }

  /** Render one frame of a drill at `seconds`. */
  function renderDrillFrame(drill, seconds, opts) {
    var f = timeline(drill).at(seconds);
    var o = Object.assign({ viewBox: drill.viewBox, title: drill.title, props: drill.props }, opts || {}, {
      highlights: f.highlights,
      spine: f.spine,
      arrows: f.arrows,
    });
    return { svg: renderSVG(f.pose, o), frame: f };
  }

  /**
   * Browser helper: animate a drill inside `el`. Calls onFrame(frame) each tick.
   * Returns { play, pause, seek(seconds), isPlaying, destroy }.
   */
  function mount(el, drill, opts) {
    opts = opts || {};
    var tl = timeline(drill);
    var t = opts.start || 0;
    var playing = opts.autoplay !== false;
    var last = null;
    var raf = null;
    function draw() {
      var r = renderDrillFrame(drill, t, opts);
      el.innerHTML = r.svg;
      if (opts.onFrame) opts.onFrame(r.frame);
    }
    function tick(now) {
      if (last === null) last = now;
      var dt = Math.min(0.064, (now - last) / 1000);
      last = now;
      if (playing) {
        t = (t + dt) % tl.duration;
        draw();
      }
      raf = requestAnimationFrame(tick);
    }
    draw();
    raf = requestAnimationFrame(tick);
    return {
      play: function () {
        playing = true;
      },
      pause: function () {
        playing = false;
      },
      isPlaying: function () {
        return playing;
      },
      seek: function (s) {
        t = s;
        draw();
      },
      duration: tl.duration,
      destroy: function () {
        cancelAnimationFrame(raf);
      },
    };
  }

  return {
    PALETTE: PALETTE,
    BODY: BODY,
    GROUND_Y: GROUND_Y,
    MASK_SIDE: MASK_SIDE,
    SHOE: SHOE,
    MUSCLES: Object.keys(MUSCLES),
    ease: ease,
    dir: dir,
    solve: solve,
    solveTwoBone: solveTwoBone,
    lerpPose: lerpPose,
    renderSVG: renderSVG,
    timeline: timeline,
    renderDrillFrame: renderDrillFrame,
    mount: mount,
  };
});
