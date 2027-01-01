import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

const LX = [-3.2, 0, 3.2];
const COL = ['#2563eb', '#d97706', '#7c3aed'];

const THEMES = {
  morning: {
    sky: 0x7ec8e3,
    fog: 0xdbeafe,
    ground: 0xead6bd,
    hemiSky: 0xfff7ed,
    hemiGnd: 0xa88f74,
    dirColor: 0xffedd5,
    dirInt: 1.0,
    hemiInt: 0.9,
    sunY: 11,
    moonY: -22,
    starOpacity: 0.0,
    cloudOpacity: 0.78,
  },
  day: {
    sky: 0x5da9e9,
    fog: 0xbde0fe,
    ground: 0xe6ccb2,
    hemiSky: 0xffffff,
    hemiGnd: 0x9c8266,
    dirColor: 0xfff7e6,
    dirInt: 1.15,
    hemiInt: 0.95,
    sunY: 22,
    moonY: -22,
    starOpacity: 0.0,
    cloudOpacity: 0.85,
  },
  sunset: {
    sky: 0xc8553d,
    fog: 0xf28f5b,
    ground: 0xb87352,
    hemiSky: 0xffb4a2,
    hemiGnd: 0x5c3d5e,
    dirColor: 0xffb703,
    dirInt: 0.95,
    hemiInt: 0.78,
    sunY: 6.5,
    moonY: -12,
    starOpacity: 0.25,
    cloudOpacity: 0.55,
  },
  night: {
    sky: 0x0a0f24,
    fog: 0x111936,
    ground: 0x161b33,
    hemiSky: 0x8899e8,
    hemiGnd: 0x14182e,
    dirColor: 0xc7d2fe,
    dirInt: 0.62,
    hemiInt: 0.65,
    sunY: -22,
    moonY: 20,
    starOpacity: 0.95,
    cloudOpacity: 0.0,
  },
  dawn: {
    sky: 0x312e81,
    fog: 0x818cf8,
    ground: 0x37306b,
    hemiSky: 0xc4b5fd,
    hemiGnd: 0x312e59,
    dirColor: 0xfde68a,
    dirInt: 0.75,
    hemiInt: 0.72,
    sunY: 1.5,
    moonY: 8,
    starOpacity: 0.45,
    cloudOpacity: 0.3,
  },
};

function makeRoadTexture(isHigh) {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 512;
  const x = cv.getContext('2d');
  if (isHigh) {
    x.fillStyle = '#f8fafc';
    x.fillRect(0, 0, 256, 512);
    x.strokeStyle = 'rgba(15, 23, 42, 0.07)';
    x.lineWidth = 2;
    for (let y = 0; y < 512; y += 64) {
      x.beginPath();
      x.moveTo(0, y);
      x.lineTo(256, y);
      x.stroke();
    }
    x.fillStyle = '#d97706';
    [86, 170].forEach((p) => x.fillRect(p - 3, 0, 6, 512));
    x.fillStyle = '#0f766e';
    x.fillRect(0, 0, 12, 512);
    x.fillRect(244, 0, 12, 512);
  } else {
    x.fillStyle = '#141b3a';
    x.fillRect(0, 0, 256, 512);
    x.fillStyle = '#4b5a99';
    [86, 170].forEach((p) => x.fillRect(p - 2, 0, 4, 256));
    x.fillStyle = '#8aa0ff';
    x.fillRect(0, 0, 8, 512);
    x.fillRect(248, 0, 8, 512);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 16);
  return tex;
}

function makeGateLabelTexture(labelId, labelAr, colorHex) {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 320;
  const x = cv.getContext('2d');
  x.fillStyle = colorHex;
  x.fillRect(0, 0, 512, 320);
  x.strokeStyle = '#ffffff';
  x.lineWidth = 10;
  x.strokeRect(5, 5, 502, 310);
  x.fillStyle = '#ffffff';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.shadowColor = 'rgba(0, 0, 0, 0.55)';
  x.shadowBlur = 8;
  x.shadowOffsetX = 0;
  x.shadowOffsetY = 2;

  const hasLatin = Boolean(labelId && String(labelId).trim());
  if (!hasLatin) {
    let f = 124;
    do {
      x.font = `700 ${f}px "Noto Naskh Arabic", serif`;
      f -= 4;
    } while (x.measureText(labelAr).width > 450 && f > 36);
    x.fillText(labelAr, 256, 162);
    return new THREE.CanvasTexture(cv);
  }

  let f = 78;
  do {
    x.font = `700 ${f}px system-ui, sans-serif`;
    f -= 4;
  } while (x.measureText(labelId).width > 450 && f > 26);
  x.fillText(labelId, 256, 100);

  f = 88;
  do {
    x.font = `700 ${f}px "Noto Naskh Arabic", serif`;
    f -= 4;
  } while (x.measureText(labelAr).width > 450 && f > 26);
  x.fillText(labelAr, 256, 222);

  return new THREE.CanvasTexture(cv);
}

function buildCharacterGroup(type) {
  const root = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf3c6a5, roughness: 0.7 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.8 });
  const bodyMat = new THREE.MeshStandardMaterial({
    color: type === 'putra' ? 0xf8fafc : 0x0f766e,
    roughness: 0.55,
  });
  const bottomMat = new THREE.MeshStandardMaterial({
    color: type === 'putra' ? 0x065f46 : 0x115e59,
    roughness: 0.65,
  });
  const headWrapMat = new THREE.MeshStandardMaterial({
    color: type === 'putra' ? 0x111827 : 0xfde68a,
    roughness: 0.6,
  });

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.52), skinMat);
  head.position.y = 1.78;
  head.castShadow = true;
  root.add(head);

  if (type === 'putra') {
    const peci = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.56), headWrapMat);
    peci.position.y = 2.12;
    root.add(peci);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.78, 0.42), bodyMat);
    torso.position.y = 1.16;
    torso.castShadow = true;
    root.add(torso);
    const sarung = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.48, 0.44), bottomMat);
    sarung.position.y = 0.62;
    root.add(sarung);
  } else {
    const hijabTop = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.58, 0.58), headWrapMat);
    hijabTop.position.set(0, 1.84, 0.04);
    root.add(hijabTop);
    const hijabFront = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.62, 0.5), headWrapMat);
    hijabFront.position.set(0, 1.35, 0.04);
    root.add(hijabFront);
    const gamis = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.98, 0.46), bodyMat);
    gamis.position.y = 0.84;
    gamis.castShadow = true;
    root.add(gamis);
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.42, 0.52), bottomMat);
    skirt.position.y = 0.42;
    root.add(skirt);
  }

  const armGeo = new THREE.BoxGeometry(0.2, 0.58, 0.2);
  const armL = new THREE.Group();
  armL.position.set(-0.48, 1.46, 0);
  const armLM = new THREE.Mesh(armGeo, bodyMat);
  armLM.position.y = -0.24;
  armL.add(armLM);

  const armR = new THREE.Group();
  armR.position.set(0.48, 1.46, 0);
  const armRM = new THREE.Mesh(armGeo, bodyMat);
  armRM.position.y = -0.24;
  armR.add(armRM);
  root.add(armL, armR);

  const legGeo = new THREE.BoxGeometry(0.24, 0.42, 0.28);
  const legL = new THREE.Group();
  legL.position.set(-0.18, 0.38, 0);
  const legLM = new THREE.Mesh(legGeo, shoeMat);
  legLM.position.y = -0.2;
  legL.add(legLM);

  const legR = new THREE.Group();
  legR.position.set(0.18, 0.38, 0);
  const legRM = new THREE.Mesh(legGeo, shoeMat);
  legRM.position.y = -0.2;
  legR.add(legRM);
  root.add(legL, legR);

  return { root, armL, armR, legL, legR };
}

function disposeObject3D(obj) {
  if (!obj) return;
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      if (Array.isArray(o.material)) {
        o.material.forEach((mt) => {
          if (mt.map) mt.map.dispose();
          mt.dispose();
        });
      } else {
        if (o.material.map) o.material.map.dispose();
        o.material.dispose();
      }
    }
  });
}

const GerbangIrabCanvas = ({
  charType = 'putra',
  gfxMode = 'high',
  gameState = 'menu',
  lane = 1,
  question = null,
  chillMode = false,
  themeKey = 'day',
  glowColorHex = 0xfbbf24,
  onGateReach,
  onSwipeLane,
}) => {
  const containerRef = useRef(null);
  const optsCount = Array.isArray(question?.opts) ? question.opts.length : 3;
  const stateRef = useRef({ gameState, lane, chillMode, themeKey, gfxMode, charType, glowColorHex, optsCount });
  const callbacksRef = useRef({ onGateReach, onSwipeLane });
  const threeRef = useRef(null);

  useEffect(() => {
    stateRef.current = { gameState, lane, chillMode, themeKey, gfxMode, charType, glowColorHex, optsCount };
  }, [gameState, lane, chillMode, themeKey, gfxMode, charType, glowColorHex, optsCount]);

  useEffect(() => {
    callbacksRef.current = { onGateReach, onSwipeLane };
  }, [onGateReach, onSwipeLane]);

  // Inisialisasi scene Three.js sekali saat mount + cleanup penuh saat unmount
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = stateRef.current.gfxMode === 'high';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x5da9e9);
    scene.fog = new THREE.Fog(0xbde0fe, 42, 108);

    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 220);
    camera.position.set(0, 5.2, 9.4);
    camera.lookAt(0, 1.3, -12);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x9c8266, 0.95);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfff7e6, 1.15);
    dirLight.position.set(8, 18, 10);
    dirLight.castShadow = stateRef.current.gfxMode === 'high';
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 85;
    dirLight.shadow.camera.left = -16;
    dirLight.shadow.camera.right = 16;
    dirLight.shadow.camera.top = 20;
    dirLight.shadow.camera.bottom = -20;
    scene.add(dirLight);

    const groundMat = new THREE.MeshStandardMaterial({ color: 0xe6ccb2, roughness: 0.92, metalness: 0.04 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 260), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.05, -75);
    ground.receiveShadow = true;
    scene.add(ground);

    const roadTexHigh = makeRoadTexture(true);
    const roadTexLow = makeRoadTexture(false);
    const roadMat = new THREE.MeshStandardMaterial({
      map: stateRef.current.gfxMode === 'high' ? roadTexHigh : roadTexLow,
      roughness: 0.45,
      metalness: 0.08,
    });
    const road = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 210), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.z = -80;
    road.receiveShadow = true;
    scene.add(road);

    // Dekorasi High-Quality
    const highGroup = new THREE.Group();
    scene.add(highGroup);

    const sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(5.5, 24, 24),
      new THREE.MeshBasicMaterial({ color: 0xfde68a, fog: false })
    );
    sunMesh.position.set(12, 22, -98);
    highGroup.add(sunMesh);

    const moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(3.8, 24, 24),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0, fog: false })
    );
    moonMesh.position.set(-14, -22, -96);
    highGroup.add(moonMesh);

    const starGeo = new THREE.BufferGeometry();
    const starCount = 220;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 180;
      starPos[i * 3 + 1] = 10 + Math.random() * 55;
      starPos[i * 3 + 2] = -30 - Math.random() * 110;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.65, transparent: true, opacity: 0.0, fog: false });
    highGroup.add(new THREE.Points(starGeo, starMat));

    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, roughness: 1 });
    const clouds = [];
    for (let i = 0; i < 6; i++) {
      const c = new THREE.Group();
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(6 + (i % 3) * 1.5, 1.4, 2.5), cloudMat);
      const p2 = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.7, 2.2), cloudMat);
      p2.position.y = 0.9;
      c.add(p1, p2);
      c.position.set((i - 2.5) * 18, 18 + (i % 3) * 3, -30 - i * 12);
      highGroup.add(c);
      clouds.push(c);
    }

    const lanternMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const pMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 });
    const gMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3, metalness: 0.7 });
    const tMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 });
    const lMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.7 });
    const decorItems = [];

    for (let i = 0; i < 10; i++) {
      const z = 8 - i * 11;
      [-1, 1].forEach((side) => {
        const g = new THREE.Group();
        if (i % 2 === 0) {
          const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.4, 0.9), gMat);
          base.position.y = 0.2;
          const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 3.2, 8), pMat);
          shaft.position.y = 1.9;
          shaft.castShadow = true;
          const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), lanternMat);
          bulb.position.y = 3.7;
          const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.45, 6), gMat);
          cap.position.y = 4.15;
          g.add(base, shaft, bulb, cap);
        } else {
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 4.4, 6), tMat);
          trunk.position.y = 2.2;
          trunk.castShadow = true;
          g.add(trunk);
          for (let k = 0; k < 5; k++) {
            const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.2, 4), lMat);
            const ang = (k / 5) * Math.PI * 2;
            leaf.position.set(Math.cos(ang) * 0.8, 4.3, Math.sin(ang) * 0.8);
            leaf.rotation.z = Math.PI / 2.2;
            leaf.rotation.y = -ang;
            leaf.castShadow = true;
            g.add(leaf);
          }
        }
        g.position.set(side * (7.2 + (i % 2) * 1.1), 0, z);
        highGroup.add(g);
        decorItems.push(g);
      });
    }

    const player = new THREE.Group();
    const glowMat = new THREE.MeshBasicMaterial({
      color: stateRef.current.glowColorHex,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });
    const glowRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.85, 28), glowMat);
    glowRing.rotation.x = -Math.PI / 2;
    glowRing.position.y = 0.04;
    player.add(glowRing);
    scene.add(player);

    const charParts = buildCharacterGroup(stateRef.current.charType);
    player.add(charParts.root);

    const pillGeo = new THREE.BoxGeometry(0.28, 3.5, 0.28);
    const beamGeo = new THREE.BoxGeometry(2.9, 0.28, 0.28);
    const panGeo = new THREE.PlaneGeometry(2.4, 1.5);

    threeRef.current = {
      renderer,
      scene,
      camera,
      player,
      charParts,
      glowMat,
      highGroup,
      dirLight,
      roadMat,
      roadTexHigh,
      roadTexLow,
      activeGates: null,
      pillGeo,
      beamGeo,
      panGeo,
      gateResolved: false,
    };

    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth || 1;
      const h = container.clientHeight || window.innerHeight || 1;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.fov = w < h ? 72 : 58;
      camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', handleResize);
    handleResize();

    let touchStartX = null;
    const handlePointerDown = (e) => {
      touchStartX = e.clientX;
    };
    const handlePointerUp = (e) => {
      if (touchStartX !== null && Math.abs(e.clientX - touchStartX) > 30) {
        callbacksRef.current.onSwipeLane?.(e.clientX > touchStartX ? 1 : -1);
      }
      touchStartX = null;
    };
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const clock = new THREE.Clock();
    const tmpColor = new THREE.Color();
    let runTime = 0;
    let animId = 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const { gameState: curState, lane: curLane, chillMode: isChill, themeKey: curThemeKey, gfxMode: curGfx } = stateRef.current;
      const speed = isChill ? 3.8 : 6.2;

      const ctx = threeRef.current;
      if (!ctx) return;

      if (curState === 'play' && ctx.activeGates) {
        ctx.activeGates.position.z += speed * dt;
        roadMat.map.offset.y += (speed * dt) / 10;
        runTime += dt * speed * 1.9;
        if (curGfx === 'high') {
          decorItems.forEach((d) => {
            d.position.z += speed * dt;
            if (d.position.z > 14) d.position.z -= 110;
          });
          clouds.forEach((c) => {
            c.position.x += dt * 0.6;
            if (c.position.x > 45) c.position.x = -45;
          });
        }
        if (ctx.activeGates.position.z >= 0.6 && !ctx.gateResolved) {
          ctx.gateResolved = true;
          callbacksRef.current.onGateReach?.();
        }
      } else {
        runTime += dt * 2.2;
      }

      const t = THEMES[curThemeKey] || THEMES.day;
      const lr = Math.min(1, dt * 1.8);
      scene.background.lerp(tmpColor.setHex(t.sky), lr);
      scene.fog.color.lerp(tmpColor.setHex(t.fog), lr);
      groundMat.color.lerp(tmpColor.setHex(t.ground), lr);
      hemiLight.color.lerp(tmpColor.setHex(t.hemiSky), lr);
      hemiLight.groundColor.lerp(tmpColor.setHex(t.hemiGnd), lr);
      dirLight.color.lerp(tmpColor.setHex(t.dirColor), lr);
      dirLight.intensity += (t.dirInt - dirLight.intensity) * lr;
      hemiLight.intensity += (t.hemiInt - hemiLight.intensity) * lr;

      if (curGfx === 'high') {
        sunMesh.position.y += (t.sunY - sunMesh.position.y) * lr;
        moonMesh.position.y += (t.moonY - moonMesh.position.y) * lr;
        starMat.opacity += (t.starOpacity - starMat.opacity) * lr;
        cloudMat.opacity += (t.cloudOpacity - cloudMat.opacity) * lr;
      }

      if (ctx.charParts?.root) {
        const amp = curState === 'play' ? 0.65 : 0.08;
        const bob = curState === 'play' ? Math.abs(Math.sin(runTime)) * 0.12 : Math.sin(runTime) * 0.04;
        ctx.charParts.root.position.y = bob;
        ctx.charParts.legL.rotation.x = Math.sin(runTime) * amp;
        ctx.charParts.legR.rotation.x = -Math.sin(runTime) * amp;
        ctx.charParts.armL.rotation.x = -Math.sin(runTime) * amp * 0.8;
        ctx.charParts.armR.rotation.x = Math.sin(runTime) * amp * 0.8;
      }

      const curOptsCount = stateRef.current.optsCount || 3;
      const targetX = curOptsCount === 2 ? (curLane === 0 ? -1.8 : 1.8) : (LX[curLane] ?? 0);
      player.position.x += (targetX - player.position.x) * Math.min(1, dt * 12);
      player.rotation.z = (player.position.x - targetX) * 0.12;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);

      if (threeRef.current?.activeGates) {
        scene.remove(threeRef.current.activeGates);
        disposeObject3D(threeRef.current.activeGates);
      }
      disposeObject3D(scene);
      pillGeo.dispose();
      beamGeo.dispose();
      panGeo.dispose();
      roadTexHigh.dispose();
      roadTexLow.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      threeRef.current = null;
    };
  }, []);

  // Update karakter saat charType berubah
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;
    if (ctx.charParts?.root) {
      ctx.player.remove(ctx.charParts.root);
      disposeObject3D(ctx.charParts.root);
    }
    const nextParts = buildCharacterGroup(charType);
    ctx.player.add(nextParts.root);
    ctx.charParts = nextParts;
  }, [charType]);

  // Update kualitas grafis
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;
    const isHigh = gfxMode === 'high';
    ctx.highGroup.visible = isHigh;
    ctx.renderer.shadowMap.enabled = isHigh;
    ctx.dirLight.castShadow = isHigh;
    ctx.roadMat.map = isHigh ? ctx.roadTexHigh : ctx.roadTexLow;
    ctx.roadMat.needsUpdate = true;
  }, [gfxMode]);

  // Update warna ring cahaya
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;
    ctx.glowMat.color.setHex(glowColorHex);
  }, [glowColorHex]);

  // Spawn / dispose gerbang saat question berubah
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;

    if (ctx.activeGates) {
      ctx.scene.remove(ctx.activeGates);
      disposeObject3D(ctx.activeGates);
      ctx.activeGates = null;
    }
    ctx.gateResolved = false;

    if (!question || !Array.isArray(question.opts)) return;

    const lanePositions = question.opts.length === 2 ? [-1.8, 1.8] : LX;
    const g = new THREE.Group();
    question.opts.forEach((o, i) => {
      const m = new THREE.MeshStandardMaterial({
        color: COL[i],
        emissive: COL[i],
        emissiveIntensity: 0.35,
      });
      const gp = new THREE.Group();
      [-1.45, 1.45].forEach((dx) => {
        const p = new THREE.Mesh(ctx.pillGeo, m);
        p.position.set(dx, 1.75, 0);
        gp.add(p);
      });
      const b = new THREE.Mesh(ctx.beamGeo, m);
      b.position.set(0, 3.5, 0);
      gp.add(b);
      const pn = new THREE.Mesh(
        ctx.panGeo,
        new THREE.MeshBasicMaterial({ map: makeGateLabelTexture(o.l, o.a, COL[i]) })
      );
      pn.position.set(0, 2.5, 0);
      gp.add(pn);
      gp.position.x = lanePositions[i] ?? LX[i];
      g.add(gp);
    });
    g.position.z = -38;
    ctx.scene.add(g);
    ctx.activeGates = g;
  }, [question]);

  return <div ref={containerRef} className="fixed inset-0 z-0 w-full h-full touch-none select-none" />;
};

export default GerbangIrabCanvas;
