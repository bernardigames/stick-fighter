(function (root) {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const GROUND_Y = 300;
  const PLAYER_BASE_X = 225;
  const OPPONENT_BASE_X = 575;

  const POSES = {
    idle: {
      offsetX: 0,
      offsetY: 0,
      head: [8, -148],
      shoulder: [5, -122],
      hip: [0, -68],
      lElbow: [-14, -102],
      lHand: [10, -106],
      rElbow: [20, -100],
      rHand: [36, -116],
      lKnee: [-14, -34],
      lFoot: [-26, 0],
      rKnee: [18, -34],
      rFoot: [24, 0],
    },
    windup: {
      offsetX: -18,
      offsetY: 4,
      head: [-4, -144],
      shoulder: [-6, -118],
      hip: [-4, -64],
      lElbow: [-26, -102],
      lHand: [-10, -96],
      rElbow: [-20, -106],
      rHand: [-32, -118],
      lKnee: [-20, -32],
      lFoot: [-34, 0],
      rKnee: [14, -32],
      rFoot: [18, 0],
    },
    punch: {
      offsetX: 138,
      offsetY: 0,
      head: [24, -144],
      shoulder: [18, -118],
      hip: [0, -66],
      lElbow: [-18, -106],
      lHand: [-6, -86],
      rElbow: [44, -118],
      rHand: [74, -118],
      lKnee: [-24, -34],
      lFoot: [-46, 0],
      rKnee: [26, -34],
      rFoot: [36, 0],
    },
    kick: {
      offsetX: 132,
      offsetY: -54,
      head: [-14, -140],
      shoulder: [-12, -114],
      hip: [0, -66],
      lElbow: [-32, -98],
      lHand: [-46, -114],
      rElbow: [14, -98],
      rHand: [30, -108],
      lKnee: [-18, -42],
      lFoot: [-30, -18],
      rKnee: [34, -72],
      rFoot: [72, -80],
    },
    sweep: {
      offsetX: 132,
      offsetY: 0,
      head: [-26, -78],
      shoulder: [-22, -56],
      hip: [-6, -24],
      lElbow: [-34, -32],
      lHand: [-38, -2],
      rElbow: [10, -48],
      rHand: [28, -56],
      lKnee: [-18, -12],
      lFoot: [-4, -2],
      rKnee: [32, -12],
      rFoot: [74, -4],
    },
    hit: {
      offsetX: -52,
      offsetY: -12,
      head: [-34, -138],
      shoulder: [-22, -114],
      hip: [-2, -64],
      lElbow: [-42, -116],
      lHand: [-56, -136],
      rElbow: [4, -122],
      rHand: [18, -142],
      lKnee: [-18, -32],
      lFoot: [-34, -4],
      rKnee: [14, -38],
      rFoot: [24, -12],
    },
    clashRecoil: {
      offsetX: 46,
      offsetY: -4,
      head: [-12, -144],
      shoulder: [-8, -118],
      hip: [0, -66],
      lElbow: [-26, -104],
      lHand: [-10, -116],
      rElbow: [16, -102],
      rHand: [28, -120],
      lKnee: [-20, -34],
      lFoot: [-34, 0],
      rKnee: [18, -34],
      rFoot: [26, 0],
    },
    victory: {
      offsetX: 0,
      offsetY: 0,
      head: [4, -152],
      shoulder: [2, -126],
      hip: [0, -68],
      lElbow: [-22, -106],
      lHand: [-14, -84],
      rElbow: [20, -146],
      rHand: [26, -176],
      lKnee: [-14, -34],
      lFoot: [-26, 0],
      rKnee: [16, -34],
      rFoot: [24, 0],
    },
    ko: {
      offsetX: -62,
      offsetY: 0,
      head: [-96, -16],
      shoulder: [-70, -12],
      hip: [-16, -10],
      lElbow: [-82, -26],
      lHand: [-68, -4],
      rElbow: [-52, -2],
      rHand: [-32, -4],
      lKnee: [12, -22],
      lFoot: [36, -4],
      rKnee: [18, -10],
      rFoot: [48, -4],
    },
  };

  function svgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const [key, val] of Object.entries(attrs)) {
        el.setAttribute(key, String(val));
      }
    }
    return el;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpVec(a, b, t) {
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  }

  function clonePose(pose) {
    return {
      offsetX: pose.offsetX,
      offsetY: pose.offsetY,
      head: [...pose.head],
      shoulder: [...pose.shoulder],
      hip: [...pose.hip],
      lElbow: [...pose.lElbow],
      lHand: [...pose.lHand],
      rElbow: [...pose.rElbow],
      rHand: [...pose.rHand],
      lKnee: [...pose.lKnee],
      lFoot: [...pose.lFoot],
      rKnee: [...pose.rKnee],
      rFoot: [...pose.rFoot],
    };
  }

  function blendPose(from, to, t) {
    return {
      offsetX: lerp(from.offsetX, to.offsetX, t),
      offsetY: lerp(from.offsetY, to.offsetY, t),
      head: lerpVec(from.head, to.head, t),
      shoulder: lerpVec(from.shoulder, to.shoulder, t),
      hip: lerpVec(from.hip, to.hip, t),
      lElbow: lerpVec(from.lElbow, to.lElbow, t),
      lHand: lerpVec(from.lHand, to.lHand, t),
      rElbow: lerpVec(from.rElbow, to.rElbow, t),
      rHand: lerpVec(from.rHand, to.rHand, t),
      lKnee: lerpVec(from.lKnee, to.lKnee, t),
      lFoot: lerpVec(from.lFoot, to.lFoot, t),
      rKnee: lerpVec(from.rKnee, to.rKnee, t),
      rFoot: lerpVec(from.rFoot, to.rFoot, t),
    };
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function easeInOutQuad(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  function makeWhiffPose(attackId) {
    const base = clonePose(POSES[attackId]);
    base.offsetX = Math.round(base.offsetX * 0.52);
    if (attackId === 'kick') {
      base.offsetY = -28;
    }
    return base;
  }

  function makeClashPose(attackId) {
    const base = clonePose(POSES[attackId]);
    base.offsetX = 114;
    return base;
  }

  function createFighterRig(container, config) {
    const { baseX, facing, accentColor, label } = config;
    const group = svgEl('g', { class: `fighter fighter--${label}` });

    const shadow = svgEl('ellipse', {
      cx: baseX,
      cy: GROUND_Y + 4,
      rx: 38,
      ry: 8,
      fill: 'rgba(26, 22, 18, 0.14)',
    });

    const backArm = svgEl('path', {
      fill: 'none',
      stroke: '#35302b',
      'stroke-width': 7.5,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    });

    const backLeg = svgEl('path', {
      fill: 'none',
      stroke: '#35302b',
      'stroke-width': 8,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    });

    const torso = svgEl('line', {
      stroke: '#1b1815',
      'stroke-width': 8.5,
      'stroke-linecap': 'round',
    });

    const frontLeg = svgEl('path', {
      fill: 'none',
      stroke: '#1b1815',
      'stroke-width': 8,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    });

    const frontArm = svgEl('path', {
      fill: 'none',
      stroke: '#1b1815',
      'stroke-width': 7.5,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    });

    const headbandTail1 = svgEl('path', {
      fill: 'none',
      stroke: accentColor,
      'stroke-width': 4.5,
      'stroke-linecap': 'round',
    });

    const headbandTail2 = svgEl('path', {
      fill: 'none',
      stroke: accentColor,
      'stroke-width': 3.2,
      'stroke-linecap': 'round',
      opacity: 0.85,
    });

    const head = svgEl('circle', {
      r: 16.5,
      fill: '#f7f1e3',
      stroke: '#1b1815',
      'stroke-width': 6,
    });

    const headband = svgEl('path', {
      fill: 'none',
      stroke: accentColor,
      'stroke-width': 6.5,
      'stroke-linecap': 'round',
    });

    const eyes = svgEl('g', {
      stroke: '#1b1815',
      fill: '#1b1815',
      'stroke-width': 2.2,
      'stroke-linecap': 'round',
    });

    const eyeAlive1 = svgEl('circle', { r: 2 });
    const eyeAlive2 = svgEl('circle', { r: 2 });
    const eyeKo = svgEl('path', { fill: 'none', opacity: 0 });
    eyes.append(eyeAlive1, eyeAlive2, eyeKo);

    const fistGlow = svgEl('circle', {
      r: 6,
      fill: accentColor,
      opacity: 0,
    });

    group.append(
      shadow,
      headbandTail2,
      headbandTail1,
      backLeg,
      backArm,
      torso,
      frontLeg,
      frontArm,
      head,
      headband,
      eyes,
      fistGlow
    );

    container.appendChild(group);

    let currentPose = clonePose(POSES.idle);
    let isKo = false;

    function toWorld(pt, pose) {
      const ox = baseX + pose.offsetX * facing;
      const oy = GROUND_Y + pose.offsetY;
      return [ox + pt[0] * facing, oy + pt[1]];
    }

    function render(pose, timeSec, options) {
      const opts = options || {};
      currentPose = pose;
      isKo = Boolean(opts.ko);

      const pHead = toWorld(pose.head, pose);
      const pShoulder = toWorld(pose.shoulder, pose);
      const pHip = toWorld(pose.hip, pose);
      const pLElbow = toWorld(pose.lElbow, pose);
      const pLHand = toWorld(pose.lHand, pose);
      const pRElbow = toWorld(pose.rElbow, pose);
      const pRHand = toWorld(pose.rHand, pose);
      const pLKnee = toWorld(pose.lKnee, pose);
      const pLFoot = toWorld(pose.lFoot, pose);
      const pRKnee = toWorld(pose.rKnee, pose);
      const pRFoot = toWorld(pose.rFoot, pose);

      const centerX = (pHip[0] + pShoulder[0]) / 2;
      const liftFactor = Math.max(0.45, 1 + pose.offsetY / 110);
      shadow.setAttribute('cx', centerX.toFixed(1));
      shadow.setAttribute('rx', (isKo ? 64 : 38 * liftFactor).toFixed(1));
      shadow.setAttribute('ry', (isKo ? 7 : 8 * liftFactor).toFixed(1));

      torso.setAttribute('x1', pShoulder[0].toFixed(1));
      torso.setAttribute('y1', pShoulder[1].toFixed(1));
      torso.setAttribute('x2', pHip[0].toFixed(1));
      torso.setAttribute('y2', pHip[1].toFixed(1));

      backArm.setAttribute(
        'd',
        `M ${pShoulder[0].toFixed(1)} ${pShoulder[1].toFixed(1)} L ${pLElbow[0].toFixed(1)} ${pLElbow[1].toFixed(1)} L ${pLHand[0].toFixed(1)} ${pLHand[1].toFixed(1)}`
      );
      frontArm.setAttribute(
        'd',
        `M ${pShoulder[0].toFixed(1)} ${pShoulder[1].toFixed(1)} L ${pRElbow[0].toFixed(1)} ${pRElbow[1].toFixed(1)} L ${pRHand[0].toFixed(1)} ${pRHand[1].toFixed(1)}`
      );
      backLeg.setAttribute(
        'd',
        `M ${pHip[0].toFixed(1)} ${pHip[1].toFixed(1)} L ${pLKnee[0].toFixed(1)} ${pLKnee[1].toFixed(1)} L ${pLFoot[0].toFixed(1)} ${pLFoot[1].toFixed(1)}`
      );
      frontLeg.setAttribute(
        'd',
        `M ${pHip[0].toFixed(1)} ${pHip[1].toFixed(1)} L ${pRKnee[0].toFixed(1)} ${pRKnee[1].toFixed(1)} L ${pRFoot[0].toFixed(1)} ${pRFoot[1].toFixed(1)}`
      );

      head.setAttribute('cx', pHead[0].toFixed(1));
      head.setAttribute('cy', pHead[1].toFixed(1));

      // Headband across forehead + trailing ribbons
      const bandY = pHead[1] - 5;
      const bandLeft = pHead[0] - 15 * facing;
      const bandRight = pHead[0] + 15 * facing;
      headband.setAttribute(
        'd',
        `M ${bandLeft.toFixed(1)} ${bandY.toFixed(1)} Q ${pHead[0].toFixed(1)} ${(bandY - 2).toFixed(1)} ${bandRight.toFixed(1)} ${bandY.toFixed(1)}`
      );

      const flutter = opts.reducedMotion ? 0 : Math.sin(timeSec * 6.5 + (facing > 0 ? 0 : 2.1)) * 5;
      const knotX = pHead[0] - 15 * facing;
      const knotY = bandY;
      headbandTail1.setAttribute(
        'd',
        `M ${knotX.toFixed(1)} ${knotY.toFixed(1)} Q ${(knotX - 16 * facing).toFixed(1)} ${(knotY + 5 + flutter).toFixed(1)} ${(knotX - 30 * facing).toFixed(1)} ${(knotY + 2 - flutter * 0.5).toFixed(1)}`
      );
      headbandTail2.setAttribute(
        'd',
        `M ${knotX.toFixed(1)} ${knotY.toFixed(1)} Q ${(knotX - 12 * facing).toFixed(1)} ${(knotY + 12 - flutter * 0.6).toFixed(1)} ${(knotX - 24 * facing).toFixed(1)} ${(knotY + 16 + flutter * 0.4).toFixed(1)}`
      );

      // Eyes facing opponent
      const eyeBaseX = pHead[0] + 5 * facing;
      const eyeY = pHead[1] + 2;
      if (isKo) {
        eyeAlive1.setAttribute('opacity', '0');
        eyeAlive2.setAttribute('opacity', '0');
        const ex = eyeBaseX;
        const ey = eyeY;
        eyeKo.setAttribute('opacity', '1');
        eyeKo.setAttribute(
          'd',
          `M ${(ex - 3).toFixed(1)} ${(ey - 3).toFixed(1)} L ${(ex + 3).toFixed(1)} ${(ey + 3).toFixed(1)} M ${(ex + 3).toFixed(1)} ${(ey - 3).toFixed(1)} L ${(ex - 3).toFixed(1)} ${(ey + 3).toFixed(1)}`
        );
      } else {
        eyeKo.setAttribute('opacity', '0');
        eyeAlive1.setAttribute('opacity', '1');
        eyeAlive2.setAttribute('opacity', '1');
        eyeAlive1.setAttribute('cx', (eyeBaseX - 3 * facing).toFixed(1));
        eyeAlive1.setAttribute('cy', eyeY.toFixed(1));
        eyeAlive2.setAttribute('cx', (eyeBaseX + 4 * facing).toFixed(1));
        eyeAlive2.setAttribute('cy', eyeY.toFixed(1));
      }

      if (opts.strikePoint) {
        const sp = opts.strikePoint === 'foot' ? pRFoot : pRHand;
        fistGlow.setAttribute('cx', sp[0].toFixed(1));
        fistGlow.setAttribute('cy', sp[1].toFixed(1));
        fistGlow.setAttribute('opacity', '0.9');
      } else {
        fistGlow.setAttribute('opacity', '0');
      }
    }

    function getCurrentPose() {
      return clonePose(currentPose);
    }

    function getStrikeCoords(attackId) {
      const point = attackId === 'punch' ? currentPose.rHand : currentPose.rFoot;
      return toWorld(point, currentPose);
    }

    function getTorsoCoords() {
      return toWorld(currentPose.shoulder, currentPose);
    }

    return {
      render,
      getCurrentPose,
      getStrikeCoords,
      getTorsoCoords,
    };
  }

  function createArena(svgElement) {
    const fighterLayer = svgElement.querySelector('#fighters-layer');
    const vfxLayer = svgElement.querySelector('#vfx-layer');

    const playerRig = createFighterRig(fighterLayer, {
      baseX: PLAYER_BASE_X,
      facing: 1,
      accentColor: '#c9342b',
      label: 'player',
    });

    const opponentRig = createFighterRig(fighterLayer, {
      baseX: OPPONENT_BASE_X,
      facing: -1,
      accentColor: '#2854a8',
      label: 'opponent',
    });

    const reducedMotionQuery =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : { matches: false };

    function isReducedMotion() {
      return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
    }

    let idleRafId = null;
    let isAnimatingRound = false;
    let playerState = 'idle';
    let opponentState = 'idle';

    function idlePoseAt(timeSec, phaseOffset) {
      if (isReducedMotion()) {
        return clonePose(POSES.idle);
      }
      const bob = Math.sin(timeSec * 4.2 + phaseOffset) * 3.5;
      const guard = Math.cos(timeSec * 4.2 + phaseOffset) * 2.2;
      const base = clonePose(POSES.idle);
      base.head[1] += bob;
      base.shoulder[1] += bob;
      base.hip[1] += bob * 0.65;
      base.lElbow[1] += bob + guard;
      base.lHand[1] += bob + guard;
      base.rElbow[1] += bob - guard;
      base.rHand[1] += bob - guard;
      return base;
    }

    function tickIdle(nowMs) {
      if (!isAnimatingRound) {
        const t = nowMs / 1000;
        const pPose =
          playerState === 'ko'
            ? POSES.ko
            : playerState === 'victory'
              ? POSES.victory
              : idlePoseAt(t, 0);
        const oPose =
          opponentState === 'ko'
            ? POSES.ko
            : opponentState === 'victory'
              ? POSES.victory
              : idlePoseAt(t, 1.5);

        playerRig.render(pPose, t, {
          ko: playerState === 'ko',
          reducedMotion: isReducedMotion(),
        });
        opponentRig.render(oPose, t, {
          ko: opponentState === 'ko',
          reducedMotion: isReducedMotion(),
        });
      }
      idleRafId = requestAnimationFrame(tickIdle);
    }

    function start() {
      if (idleRafId === null) {
        idleRafId = requestAnimationFrame(tickIdle);
      }
    }

    function clearVfx() {
      while (vfxLayer.firstChild) {
        vfxLayer.removeChild(vfxLayer.firstChild);
      }
    }

    function spawnImpactBurst(x, y, color, textLabel) {
      clearVfx();
      const burstGroup = svgEl('g', {
        class: 'vfx-burst',
        transform: `translate(${x.toFixed(1)}, ${y.toFixed(1)})`,
      });

      // Spiky manga impact star
      const spikes = 10;
      let pathData = '';
      for (let i = 0; i < spikes * 2; i += 1) {
        const angle = (i * Math.PI) / spikes;
        const radius = i % 2 === 0 ? 36 : 14;
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;
        pathData += `${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)} `;
      }
      pathData += 'Z';

      const star = svgEl('path', {
        d: pathData,
        fill: color,
        stroke: '#1b1815',
        'stroke-width': 2.5,
        'stroke-linejoin': 'round',
      });

      const innerStar = svgEl('circle', {
        r: 9,
        fill: '#fff9eb',
      });

      const ring = svgEl('circle', {
        r: 22,
        fill: 'none',
        stroke: color,
        'stroke-width': 3.5,
        class: 'vfx-ring',
      });

      burstGroup.append(ring, star, innerStar);
      vfxLayer.appendChild(burstGroup);

      if (textLabel) {
        const pop = svgEl('text', {
          x: x.toFixed(1),
          y: (y - 36).toFixed(1),
          'text-anchor': 'middle',
          class: 'vfx-damage-text',
          fill: color,
        });
        pop.textContent = textLabel;
        vfxLayer.appendChild(pop);
      }
    }

    function spawnSpeedLines(fromLeft, y, color) {
      const dir = fromLeft ? 1 : -1;
      const startX = fromLeft ? 210 : 590;
      const g = svgEl('g', { class: 'vfx-speed-lines', opacity: 0.7 });
      for (let i = 0; i < 3; i += 1) {
        const ly = y - 24 + i * 24;
        const len = 72 + (i % 2) * 28;
        const line = svgEl('line', {
          x1: startX,
          y1: ly,
          x2: startX + dir * len,
          y2: ly,
          stroke: color,
          'stroke-width': 3.5 - i * 0.5,
          'stroke-linecap': 'round',
        });
        g.appendChild(line);
      }
      vfxLayer.appendChild(g);
    }

    function animateSegment(durationMs, onFrame) {
      return new Promise((resolve) => {
        if (durationMs <= 0) {
          onFrame(1);
          resolve();
          return;
        }
        const startTime = performance.now();
        function step(now) {
          const raw = Math.min(1, (now - startTime) / durationMs);
          onFrame(raw);
          if (raw < 1) {
            requestAnimationFrame(step);
          } else {
            resolve();
          }
        }
        requestAnimationFrame(step);
      });
    }

    function delay(ms) {
      return new Promise((resolve) => setTimeout(resolve, ms));
    }

    async function playRoundAnimation(roundResult, callbacks) {
      const cb = callbacks || {};
      isAnimatingRound = true;
      clearVfx();

      const reduced = isReducedMotion();
      const pAttack = roundResult.playerAttack;
      const oAttack = roundResult.opponentAttack;
      const outcome = roundResult.outcome;

      const pStart = playerRig.getCurrentPose();
      const oStart = opponentRig.getCurrentPose();

      const pStrikeType = pAttack === 'punch' ? 'hand' : 'foot';
      const oStrikeType = oAttack === 'punch' ? 'hand' : 'foot';

      if (reduced) {
        // Gentle, low-motion pose reveal without shake or rapid lunges
        const pTarget =
          outcome === 'player'
            ? POSES[pAttack]
            : outcome === 'opponent'
              ? roundResult.playerHp === 0
                ? POSES.ko
                : POSES.hit
              : makeClashPose(pAttack);
        const oTarget =
          outcome === 'opponent'
            ? POSES[oAttack]
            : outcome === 'player'
              ? roundResult.opponentHp === 0
                ? POSES.ko
                : POSES.hit
              : makeClashPose(oAttack);

        playerRig.render(pTarget, 0, {
          ko: roundResult.playerHp === 0,
          reducedMotion: true,
        });
        opponentRig.render(oTarget, 0, {
          ko: roundResult.opponentHp === 0,
          reducedMotion: true,
        });

        const impactX = outcome === 'player' ? 480 : outcome === 'opponent' ? 320 : 400;
        const impactY = 190;
        const color = outcome === 'player' ? '#c9342b' : outcome === 'opponent' ? '#2854a8' : '#b47412';
        const label =
          outcome === 'tie'
            ? 'CLASH!'
            : roundResult.matchOver
              ? 'K.O.!'
              : `-${roundResult.damageDealt}`;
        spawnImpactBurst(impactX, impactY, color, label);
        if (cb.onImpact) cb.onImpact();

        await delay(460);

        playerState = roundResult.playerHp === 0 ? 'ko' : roundResult.matchWinner === 'player' ? 'victory' : 'idle';
        opponentState =
          roundResult.opponentHp === 0 ? 'ko' : roundResult.matchWinner === 'opponent' ? 'victory' : 'idle';
        clearVfx();
        isAnimatingRound = false;
        return;
      }

      // 1. Windup anticipation (~190ms)
      await animateSegment(190, (raw) => {
        const t = easeInOutQuad(raw);
        const sec = performance.now() / 1000;
        playerRig.render(blendPose(pStart, POSES.windup, t), sec);
        opponentRig.render(blendPose(oStart, POSES.windup, t), sec);
      });

      // 2. Strike execution (~220ms)
      const pStrikePose =
        outcome === 'player'
          ? POSES[pAttack]
          : outcome === 'tie'
            ? makeClashPose(pAttack)
            : makeWhiffPose(pAttack);
      const oStrikePose =
        outcome === 'opponent'
          ? POSES[oAttack]
          : outcome === 'tie'
            ? makeClashPose(oAttack)
            : makeWhiffPose(oAttack);

      if (outcome === 'player') {
        spawnSpeedLines(true, pAttack === 'sweep' ? 270 : pAttack === 'kick' ? 165 : 195, '#c9342b');
      } else if (outcome === 'opponent') {
        spawnSpeedLines(false, oAttack === 'sweep' ? 270 : oAttack === 'kick' ? 165 : 195, '#2854a8');
      }

      await animateSegment(220, (raw) => {
        const t = easeOutCubic(raw);
        const sec = performance.now() / 1000;
        playerRig.render(blendPose(POSES.windup, pStrikePose, t), sec, {
          strikePoint: outcome !== 'opponent' && raw > 0.45 ? pStrikeType : null,
        });
        opponentRig.render(blendPose(POSES.windup, oStrikePose, t), sec, {
          strikePoint: outcome !== 'player' && raw > 0.45 ? oStrikeType : null,
        });
      });

      // 3. Impact burst + Hit-stop + Knockback
      let impactPoint = [400, 195];
      let impactColor = '#b47412';
      let damageText = 'CLASH!';

      if (outcome === 'player') {
        impactPoint = playerRig.getStrikeCoords(pAttack);
        impactColor = '#c9342b';
        damageText = roundResult.opponentHp === 0 ? 'K.O.!' : `-${roundResult.damageDealt}`;
      } else if (outcome === 'opponent') {
        impactPoint = opponentRig.getStrikeCoords(oAttack);
        impactColor = '#2854a8';
        damageText = roundResult.playerHp === 0 ? 'K.O.!' : `-${roundResult.damageDealt}`;
      }

      spawnImpactBurst(impactPoint[0], impactPoint[1], impactColor, damageText);
      if (cb.onImpact) cb.onImpact();

      // Short arcade hit-stop freeze frame
      await delay(75);

      // 4. Recoil / Hit reaction (~300ms)
      const pAfterImpactStart = playerRig.getCurrentPose();
      const oAfterImpactStart = opponentRig.getCurrentPose();

      const pHitPose =
        outcome === 'opponent'
          ? POSES.hit
          : outcome === 'tie'
            ? POSES.clashRecoil
            : pStrikePose;
      const oHitPose =
        outcome === 'player'
          ? POSES.hit
          : outcome === 'tie'
            ? POSES.clashRecoil
            : oStrikePose;

      await animateSegment(280, (raw) => {
        const t = easeOutBack(raw);
        const clampedT = Math.min(1.06, t);
        const sec = performance.now() / 1000;
        playerRig.render(blendPose(pAfterImpactStart, pHitPose, clampedT), sec);
        opponentRig.render(blendPose(oAfterImpactStart, oHitPose, clampedT), sec);
      });

      // 5. Recovery to stance OR KO + Victory (~320ms)
      const pRecoverStart = playerRig.getCurrentPose();
      const oRecoverStart = opponentRig.getCurrentPose();

      const pFinalPose =
        roundResult.playerHp === 0
          ? POSES.ko
          : roundResult.matchWinner === 'player'
            ? POSES.victory
            : POSES.idle;
      const oFinalPose =
        roundResult.opponentHp === 0
          ? POSES.ko
          : roundResult.matchWinner === 'opponent'
            ? POSES.victory
            : POSES.idle;

      await animateSegment(320, (raw) => {
        const t = easeInOutQuad(raw);
        const sec = performance.now() / 1000;
        playerRig.render(blendPose(pRecoverStart, pFinalPose, t), sec, {
          ko: roundResult.playerHp === 0 && raw > 0.55,
        });
        opponentRig.render(blendPose(oRecoverStart, oFinalPose, t), sec, {
          ko: roundResult.opponentHp === 0 && raw > 0.55,
        });
      });

      playerState = roundResult.playerHp === 0 ? 'ko' : roundResult.matchWinner === 'player' ? 'victory' : 'idle';
      opponentState =
        roundResult.opponentHp === 0 ? 'ko' : roundResult.matchWinner === 'opponent' ? 'victory' : 'idle';

      clearVfx();
      isAnimatingRound = false;
    }

    function resetStance() {
      playerState = 'idle';
      opponentState = 'idle';
      isAnimatingRound = false;
      clearVfx();
      const t = performance.now() / 1000;
      playerRig.render(POSES.idle, t, { ko: false, reducedMotion: isReducedMotion() });
      opponentRig.render(POSES.idle, t, { ko: false, reducedMotion: isReducedMotion() });
    }

    return {
      start,
      playRoundAnimation,
      resetStance,
    };
  }

  root.StickFighterArena = {
    createArena,
    POSES,
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
