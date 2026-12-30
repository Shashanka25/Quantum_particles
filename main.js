/**
 * V2.0 ENGINE CONFIGURATION & STATE
 */
const CONFIG = {
    PARTICLE_COUNT: 15000,
    TRAIL_COUNT: 2000,
    SHAPES: ['heart', 'flower', 'saturn', 'firework', 'dna', 'torus']
};

const STATE = {
    theme: 'cyberpunk',   // cyberpunk, bio, matrix, solar
    mode: 'morph',        // morph, repel, vortex, flock
    shapeMode: 'auto',    // auto or specific shape
    currentShapeIndex: 0,
    
    // Interaction Data
    hands: [], // array of { pos: Vector3, pinchScale: Number, isFist: Boolean }
    mouseFallback: false,
    fistExplosionTriggered: false
};

/**
 * COLOR THEMES DEFINITION
 * Returns a base color and a variance value based on the theme
 */
const THEMES = {
    cyberpunk: { hueBase: 0.5, hueRange: 0.15, sat: 0.9, light: 0.6, bloom: 1.5 }, // Cyans and Pinks
    bio:       { hueBase: 0.35, hueRange: 0.2, sat: 0.8, light: 0.5, bloom: 1.2 }, // Greens and Blues
    matrix:    { hueBase: 0.33, hueRange: 0.0, sat: 1.0, light: 0.4, bloom: 2.0 }, // Pure Green
    solar:     { hueBase: 0.05, hueRange: 0.08, sat: 1.0, light: 0.6, bloom: 1.8 } // Oranges and Yellows
};

// UI Elements mapping
const ui = {
    themeBtns: document.querySelectorAll('.theme-btn[data-theme]'),
    modeSelect: document.getElementById('mode-selector'),
    shapeSelect: document.getElementById('shape-selector'),
    shapeOptionsDiv: document.getElementById('shape-options'),
    stateText: document.getElementById('state-text'),
    loader: document.getElementById('loader'),
    trackingDot: document.getElementById('tracking-dot'),
    trackingText: document.getElementById('tracking-text'),
    btnSnapshot: document.getElementById('btn-snapshot'),
    btnCinematic: document.getElementById('btn-cinematic'),
    uiOverlay: document.getElementById('ui-overlay')
};

/**
 * THREE.JS SCENE SETUP
 */
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.z = 70;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.getElementById('container').appendChild(renderer.domElement);

/**
 * POST-PROCESSING (BLOOM)
 */
const renderScene = new THREE.RenderPass(scene, camera);
const bloomPass = new THREE.UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    THEMES[STATE.theme].bloom, // strength based on theme
    0.4,  // radius
    0.85  // threshold
);
const composer = new THREE.EffectComposer(renderer);
composer.addPass(renderScene);
composer.addPass(bloomPass);

/**
 * PRIMARY PARTICLE SYSTEM
 */
const geometry = new THREE.BufferGeometry();
const positions = new Float32Array(CONFIG.PARTICLE_COUNT * 3);
const colors = new Float32Array(CONFIG.PARTICLE_COUNT * 3);
const velocities = new Float32Array(CONFIG.PARTICLE_COUNT * 3); // For physics modes
const targetPositions = new Float32Array(CONFIG.PARTICLE_COUNT * 3); // For morph mode

for (let i = 0; i < CONFIG.PARTICLE_COUNT; i++) {
    const i3 = i * 3;
    positions[i3] = (Math.random() - 0.5) * 200;
    positions[i3+1] = (Math.random() - 0.5) * 200;
    positions[i3+2] = (Math.random() - 0.5) * 200;
    
    // Assign random initial velocities to prevent clumping in physics modes
    velocities[i3] = (Math.random() - 0.5) * 2;
    velocities[i3+1] = (Math.random() - 0.5) * 2;
    velocities[i3+2] = (Math.random() - 0.5) * 2;
}

geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

const material = new THREE.PointsMaterial({
    size: 0.6,
    vertexColors: true,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true
});

const particleSystem = new THREE.Points(geometry, material);
scene.add(particleSystem);

/**
 * TRAIL PARTICLE SYSTEM (Follows hand)
 */
const trailGeo = new THREE.BufferGeometry();
const trailPos = new Float32Array(CONFIG.TRAIL_COUNT * 3);
trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
const trailMat = new THREE.PointsMaterial({
    color: 0xffffff, size: 0.4, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending
});
const trailSystem = new THREE.Points(trailGeo, trailMat);
scene.add(trailSystem);
let trailIndex = 0; // Ring buffer index

/**
 * SHAPE GENERATORS
 */
function updateTargetShape(type) {
    const pos = targetPositions;
    for (let i = 0; i < CONFIG.PARTICLE_COUNT; i++) {
        const i3 = i * 3;
        let x, y, z;

        switch(type) {
            case 'heart':
                const tH = Math.random() * Math.PI * 2;
                x = 16 * Math.pow(Math.sin(tH), 3);
                y = 13 * Math.cos(tH) - 5 * Math.cos(2 * tH) - 2 * Math.cos(3 * tH) - Math.cos(4 * tH);
                z = (Math.random() - 0.5) * 5;
                const heartScale = 2.0;
                pos[i3] = x * heartScale; pos[i3+1] = y * heartScale; pos[i3+2] = z * heartScale;
                break;
            case 'flower':
                const angF = Math.random() * Math.PI * 2;
                const rF = 30 * Math.cos(5 * angF);
                x = rF * Math.cos(angF);
                y = rF * Math.sin(angF);
                z = (Math.random() - 0.5) * 8;
                pos[i3] = x; pos[i3+1] = y; pos[i3+2] = z;
                break;
            case 'saturn':
                if (i < CONFIG.PARTICLE_COUNT * 0.4) {
                    const u = Math.random(); const v = Math.random();
                    const theta = 2 * Math.PI * u; const phi = Math.acos(2 * v - 1);
                    const planetR = 18;
                    pos[i3] = planetR * Math.sin(phi) * Math.cos(theta);
                    pos[i3+1] = planetR * Math.sin(phi) * Math.sin(theta);
                    pos[i3+2] = planetR * Math.cos(phi);
                } else {
                    const ringR = 25 + Math.random() * 15;
                    const ringTheta = Math.random() * Math.PI * 2;
                    pos[i3] = ringR * Math.cos(ringTheta);
                    pos[i3+1] = (Math.random() - 0.5) * 2; // thin
                    pos[i3+2] = ringR * Math.sin(ringTheta);
                }
                break;
            case 'firework':
                const fwR = Math.pow(Math.random(), 0.5) * 55;
                const fwTheta = Math.random() * Math.PI * 2;
                const fwPhi = Math.random() * Math.PI;
                pos[i3] = fwR * Math.sin(fwPhi) * Math.cos(fwTheta);
                pos[i3+1] = fwR * Math.sin(fwPhi) * Math.sin(fwTheta);
                pos[i3+2] = fwR * Math.cos(fwPhi);
                break;
            case 'dna':
                const h = (Math.random() - 0.5) * 80;
                const angD = h * 0.15;
                const strand = Math.random() > 0.5 ? 1 : -1;
                x = Math.cos(angD) * 15 * strand;
                z = Math.sin(angD) * 15 * strand;
                // Add connections between strands randomly
                if(Math.random() > 0.8) {
                    const lerp = Math.random();
                    x = (Math.cos(angD) * 15) * lerp + (Math.cos(angD) * -15) * (1 - lerp);
                    z = (Math.sin(angD) * 15) * lerp + (Math.sin(angD) * -15) * (1 - lerp);
                }
                pos[i3] = x; pos[i3+1] = h; pos[i3+2] = z;
                break;
            case 'torus':
                const uT = Math.random() * Math.PI * 2;
                const vT = Math.random() * Math.PI * 2;
                const R = 25; const r_t = 10;
                x = (R + r_t * Math.cos(vT)) * Math.cos(uT);
                z = (R + r_t * Math.cos(vT)) * Math.sin(uT);
                y = r_t * Math.sin(vT);
                pos[i3] = x; pos[i3+1] = y; pos[i3+2] = z;
                break;
        }
    }
}

// Set initial shape
updateTargetShape('heart');

/**
 * MEDIAPIPE HAND TRACKING & LOGIC
 */
const videoElement = document.getElementById('video-input');

function hideLoader() {
    if (ui.loader.style.opacity === '0') return;
    ui.loader.style.opacity = '0';
    setTimeout(() => ui.loader.style.display = 'none', 800);
}

function setTracking(active, text) {
    ui.trackingDot.classList.toggle('status-dot--off', !active);
    ui.trackingText.textContent = text;
}

/**
 * Helper to calculate distance between two landmarks
 */
function getDistance(lm1, lm2) {
    return Math.sqrt(Math.pow(lm1.x - lm2.x, 2) + Math.pow(lm1.y - lm2.y, 2) + Math.pow(lm1.z - lm2.z, 2));
}

function onHandResults(results) {
    hideLoader();
    setTracking(true, 'Tracking Active');

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        STATE.mouseFallback = false;

        while(STATE.hands.length < results.multiHandLandmarks.length) {
            STATE.hands.push({ pos: new THREE.Vector3(0,0,0), pinchScale: 1.0, isFist: false });
        }
        while(STATE.hands.length > results.multiHandLandmarks.length) {
            STATE.hands.pop();
        }

        results.multiHandLandmarks.forEach((landmarks, index) => {
            const h = STATE.hands[index];
            const targetX = (0.5 - landmarks[9].x) * 150;
            const targetY = (0.5 - landmarks[9].y) * 100;
            
            h.pos.x = THREE.MathUtils.lerp(h.pos.x, targetX, 0.15);
            h.pos.y = THREE.MathUtils.lerp(h.pos.y, targetY, 0.15);

            const pinchDist = getDistance(landmarks[4], landmarks[8]);
            const isPinching = pinchDist < 0.05;
            h.pinchScale = THREE.MathUtils.lerp(h.pinchScale, isPinching ? 3.0 : 1.0, 0.1);

            let fingersClosed = 0;
            [8, 12, 16, 20].forEach(tip => {
                if (getDistance(landmarks[tip], landmarks[0]) < 0.25) fingersClosed++;
            });
            
            const wasFist = h.isFist;
            h.isFist = (fingersClosed >= 3);

            if (h.isFist && !wasFist) {
                STATE.fistExplosionTriggered = true;
            }
        });
    } else {
        if (!STATE.mouseFallback) {
            STATE.hands = [];
        }
    }
}

/**
 * Start the webcam and the hand model. Both are optional: with no camera,
 * no permission or no network, the mouse or a finger drives the particles.
 */
async function startHandTracking() {
    const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' }
    });
    videoElement.srcObject = stream;

    try {
        await videoElement.play();

        const hands = new Hands({
            locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
        });
        hands.setOptions({
            maxNumHands: 2,
            modelComplexity: 1,
            minDetectionConfidence: 0.6,
            minTrackingConfidence: 0.6
        });
        hands.onResults(onHandResults);

        // The first frame also downloads the model, so a failure shows up here.
        await hands.send({ image: videoElement });

        const nextFrame = async () => {
            try {
                if (videoElement.readyState >= 2) await hands.send({ image: videoElement });
                requestAnimationFrame(nextFrame);
            } catch (err) {
                useMouseOnly(err);
            }
        };
        requestAnimationFrame(nextFrame);
    } catch (err) {
        stream.getTracks().forEach(track => track.stop());
        throw err;
    }
}

function useMouseOnly(err) {
    console.warn('Hand tracking is off:', err?.message || err);
    hideLoader();
    setTracking(false, 'Mouse Control');
    STATE.hands = [];
    STATE.mouseFallback = false;
}

startHandTracking().catch(useMouseOnly);

/**
 * MOUSE FALLBACK LOGIC
 */
// Pointer events cover the mouse, a pen and a finger.
window.addEventListener('pointermove', (e) => {
    if (STATE.hands.length === 0 || STATE.mouseFallback) {
        STATE.mouseFallback = true;
        if (STATE.hands.length === 0) {
            STATE.hands.push({ pos: new THREE.Vector3(0,0,0), pinchScale: 1.0, isFist: false });
        }
        const targetX = (e.clientX / window.innerWidth - 0.5) * 150;
        const targetY = -(e.clientY / window.innerHeight - 0.5) * 100;
        
        STATE.hands[0].pos.x = targetX;
        STATE.hands[0].pos.y = targetY;
        STATE.hands[0].pos.z = 0;
    }
});

window.addEventListener('pointerdown', () => {
    if (STATE.mouseFallback && STATE.hands.length > 0) {
        STATE.hands[0].isFist = true;
        STATE.fistExplosionTriggered = true;
    }
});

['pointerup', 'pointercancel'].forEach(type => window.addEventListener(type, () => {
    if (STATE.mouseFallback && STATE.hands.length > 0) {
        STATE.hands[0].isFist = false;
    }
}));

/**
 * UTILITY BUTTONS LOGIC
 */
ui.btnSnapshot.addEventListener('click', () => {
    const link = document.createElement('a');
    link.download = 'quantum-particles-snapshot.png';
    link.href = renderer.domElement.toDataURL('image/png');
    link.click();
});

ui.btnCinematic.addEventListener('click', () => {
    ui.uiOverlay.classList.add('cinematic-hidden');
});

const showUI = () => ui.uiOverlay.classList.remove('cinematic-hidden');

window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || e.key.toLowerCase() === 'h') showUI();
});

// Phones have no Escape key, so a double tap brings the panel back too.
window.addEventListener('dblclick', showUI);

/**
 * UI EVENT LISTENERS
 */
ui.themeBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
        ui.themeBtns.forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        STATE.theme = e.target.dataset.theme;
        
        // Update document style vars and bloom
        const t = THEMES[STATE.theme];
        bloomPass.strength = t.bloom;
        const accentCol = new THREE.Color().setHSL(t.hueBase, t.sat, t.light).getStyle();
        document.documentElement.style.setProperty('--accent-color', accentCol);
    });
});

ui.modeSelect.addEventListener('change', (e) => {
    STATE.mode = e.target.value;
    ui.shapeOptionsDiv.style.opacity = STATE.mode === 'morph' ? '1' : '0.3';
    ui.shapeSelect.disabled = STATE.mode !== 'morph';
    updateStateText();
});

ui.shapeSelect.addEventListener('change', (e) => {
    STATE.shapeMode = e.target.value;
    if(STATE.shapeMode !== 'auto') {
        updateTargetShape(STATE.shapeMode);
        clearInterval(window.shapeInterval);
    } else {
        startAutoCycle();
    }
    updateStateText();
});

function updateStateText() {
    let modeText = STATE.mode.toUpperCase();
    if (STATE.mode === 'morph') {
        const shape = STATE.shapeMode === 'auto' ? CONFIG.SHAPES[STATE.currentShapeIndex] : STATE.shapeMode;
        modeText += ` : ${shape.toUpperCase()}`;
    }
    ui.stateText.innerText = modeText;
}

function startAutoCycle() {
    window.shapeInterval = setInterval(() => {
        if(STATE.mode === 'morph' && STATE.shapeMode === 'auto') {
            STATE.currentShapeIndex = (STATE.currentShapeIndex + 1) % CONFIG.SHAPES.length;
            updateTargetShape(CONFIG.SHAPES[STATE.currentShapeIndex]);
            updateStateText();
        }
    }, 6000);
}
startAutoCycle();
updateStateText(); // init

/**
 * ANIMATION LOOP & PHYSICS
 */
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    const dt = clock.getDelta();
    const time = clock.getElapsedTime();

    const pArr = geometry.attributes.position.array;
    const cArr = geometry.attributes.color.array;
    const tTheme = THEMES[STATE.theme];

    // --- Trail Logic ---
    STATE.hands.forEach(h => {
        // Add new points to ring buffer
        for(let j=0; j<5; j++) {
            const idx = (trailIndex * 3);
            // Random scatter around hand
            trailPos[idx] = h.pos.x + (Math.random()-0.5)*5;
            trailPos[idx+1] = h.pos.y + (Math.random()-0.5)*5;
            trailPos[idx+2] = h.pos.z + (Math.random()-0.5)*5;
            trailIndex = (trailIndex + 1) % CONFIG.TRAIL_COUNT;
        }
    });

    // Fade out trails by moving them away/shrinking (simulated)
    for(let i=0; i<CONFIG.TRAIL_COUNT; i++) {
        // Simple gravity on trails
        trailPos[i*3 + 1] -= 0.2; 
    }
    trailGeo.attributes.position.needsUpdate = true;


    // --- Primary Particle Logic ---
    for (let i = 0; i < CONFIG.PARTICLE_COUNT; i++) {
        const i3 = i * 3;
        const px = pArr[i3], py = pArr[i3+1], pz = pArr[i3+2];
        
        let vx = velocities[i3], vy = velocities[i3+1], vz = velocities[i3+2];

        // FIST EXPLOSION FORCE
        if (STATE.fistExplosionTriggered) {
            STATE.hands.forEach(h => {
                if (h.isFist) {
                    const dx = px - h.pos.x;
                    const dy = py - h.pos.y;
                    const dz = pz - h.pos.z;
                    const dist = Math.sqrt(dx*dx + dy*dy + dz*dz) || 1;
                    if (dist > 0.1 && dist < 100) {
                        const force = 1000 / dist;
                        vx += (dx / dist) * force;
                        vy += (dy / dist) * force;
                        vz += (dz / dist) * force;
                    }
                }
            });
        }

        // Apply Mode Logic
        if (STATE.mode === 'morph') {
            // Morph to Target Shape + Apply Hand Pos/Scale
            let centerX = 0, centerY = 0, centerZ = 0, avgPinch = 1.0;
            if (STATE.hands.length > 0) {
                STATE.hands.forEach(h => {
                    centerX += h.pos.x; centerY += h.pos.y; centerZ += h.pos.z;
                    avgPinch += h.pinchScale - 1.0; 
                });
                centerX /= STATE.hands.length; centerY /= STATE.hands.length; centerZ /= STATE.hands.length;
                avgPinch = 1.0 + (avgPinch / STATE.hands.length);
            }

            const tx = (targetPositions[i3] * avgPinch) + centerX;
            const ty = (targetPositions[i3+1] * avgPinch) + centerY;
            const tz = (targetPositions[i3+2] * avgPinch) + centerZ;

            // Calculate spring force towards target
            vx += (tx - px) * 0.05;
            vy += (ty - py) * 0.05;
            vz += (tz - pz) * 0.05;
            
            // Damping (friction)
            vx *= 0.85; vy *= 0.85; vz *= 0.85;

        } else if (STATE.mode === 'repel') {
            // Particles try to return to a giant grid holding pattern, but hand repels them.
            // Simplified return to a sphere
            const R = 80;
            const len = Math.sqrt(px*px + py*py + pz*pz) || 1;
            const tx = (px / len) * R;
            const ty = (py / len) * R;
            const tz = (pz / len) * R;
            
            vx += (tx - px) * 0.02;
            vy += (ty - py) * 0.02;
            vz += (tz - pz) * 0.02;

            if (STATE.hands.length > 0) {
                STATE.hands.forEach(h => {
                    const dx = px - h.pos.x;
                    const dy = py - h.pos.y;
                    const dz = pz - h.pos.z;
                    const distSq = dx*dx + dy*dy + dz*dz;
                    
                    // Repulsion force
                    if (distSq < 4000) {
                        const force = 500 / (distSq + 1);
                        vx += dx * force;
                        vy += dy * force;
                        vz += dz * force;
                    }
                });
            }
            vx *= 0.90; vy *= 0.90; vz *= 0.90;

        } else if (STATE.mode === 'vortex') {
            // Particles swirl around the Y axis, centered on the nearest hand
            if (STATE.hands.length > 0) {
                let nearestH = STATE.hands[0];
                let minDist = Infinity;
                STATE.hands.forEach(h => {
                    const dSq = Math.pow(px - h.pos.x, 2) + Math.pow(pz - h.pos.z, 2);
                    if (dSq < minDist) { minDist = dSq; nearestH = h; }
                });

                const cx = nearestH.pos.x;
                const cz = nearestH.pos.z;
                const cy = nearestH.pos.y;
                
                const dx = px - cx;
                const dz = pz - cz;
                const dist = Math.sqrt(dx*dx + dz*dz) || 1;
                
                // Tangent tangential force (cross product with Y axis)
                const tangX = -dz / dist;
                const tangZ = dx / dist;

                const speed = 2.0 * (1/(dist*0.01 + 1));
                vx += tangX * speed;
                vz += tangZ * speed;
                
                // Gravity towards hand Y
                vy += (cy - py) * 0.01;

                // Inward/Outward pull to keep them in bounds
                if(dist > 100) {
                    vx -= (dx) * 0.01;
                    vz -= (dz) * 0.01;
                }
            } else {
                vy -= py * 0.01;
            }

            vx *= 0.96; vy *= 0.96; vz *= 0.96; // Less damping for smoother swirl
        } else if (STATE.mode === 'flock') {
            if (STATE.hands.length > 0) {
                let nearestH = STATE.hands[0];
                let minDist = Infinity;
                STATE.hands.forEach(h => {
                    const dSq = Math.pow(px - h.pos.x, 2) + Math.pow(py - h.pos.y, 2) + Math.pow(pz - h.pos.z, 2);
                    if (dSq < minDist) { minDist = dSq; nearestH = h; }
                });

                const dx = nearestH.pos.x - px;
                const dy = nearestH.pos.y - py;
                const dz = nearestH.pos.z - pz;
                const dist = Math.sqrt(dx*dx + dy*dy + dz*dz) || 1;

                // Move toward hand but add some noise (boid wander)
                vx += (dx / dist) * 0.05;
                vy += (dy / dist) * 0.05;
                vz += (dz / dist) * 0.05;

                // Tangential component so they don't just collapse into a dot
                vx += (dy / dist) * 0.03;
                vy += (-dx / dist) * 0.03;
                
                if (dist < 10) {
                    vx *= 0.9; vy *= 0.9; vz *= 0.9;
                }
            } else {
                // drift to center
                vx -= px * 0.001;
                vy -= py * 0.001;
                vz -= pz * 0.001;
            }
            vx *= 0.95; vy *= 0.95; vz *= 0.95;
        }

        // Apply velocity
        pArr[i3] = px + vx;
        pArr[i3+1] = py + vy;
        pArr[i3+2] = pz + vz;

        // Store velocity back
        velocities[i3] = vx;
        velocities[i3+1] = vy;
        velocities[i3+2] = vz;

        // --- Color Logic based on Theme ---
        // Dynamically compute variation
        const varRaw = STATE.mode==='morph' ? targetPositions[i3] : px;
        const variation = Math.sin(time * 0.3 + varRaw * 0.02) * tTheme.hueRange;
        const hue = (tTheme.hueBase + variation) % 1.0;
        
        const color = new THREE.Color().setHSL(hue, tTheme.sat, tTheme.light);
        
        // Add a "flash" if fist trigger just happened
        if(STATE.fistExplosionTriggered) {
            cArr[i3]=1; cArr[i3+1]=1; cArr[i3+2]=1;
        } else {
            // Smoothly approach target color
            cArr[i3] += (color.r - cArr[i3]) * 0.1;
            cArr[i3+1] += (color.g - cArr[i3+1]) * 0.1;
            cArr[i3+2] += (color.b - cArr[i3+2]) * 0.1;
        }
    }

    STATE.fistExplosionTriggered = false; // Reset trigger

    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.color.needsUpdate = true;

    // Camera follow subtly (follow first hand or center)
    let camTargetX = 0, camTargetY = 0;
    if (STATE.hands.length > 0) {
        camTargetX = STATE.hands[0].pos.x * 0.1;
        camTargetY = STATE.hands[0].pos.y * 0.1;
    }
    camera.position.x += (camTargetX - camera.position.x) * 0.05;
    camera.position.y += (camTargetY - camera.position.y) * 0.05;
    camera.lookAt(scene.position);

    particleSystem.rotation.y += 0.001;

    composer.render();
}

/**
 * RESIZE HANDLER
 */
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
});

// Start loop
animate();
