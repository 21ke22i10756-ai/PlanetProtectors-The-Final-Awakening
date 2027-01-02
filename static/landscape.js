import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

window.startLandscape = function () {

    const container = document.getElementById("game-container");

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb);
    scene.fog = new THREE.Fog(0x87ceeb, 35, 100);

    const camera = new THREE.PerspectiveCamera(
        70,
        container.clientWidth / container.clientHeight,
        0.1,
        200
    );

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x536b45, 2));

    const sunlight = new THREE.DirectionalLight(0xffffff, 3);
    sunlight.position.set(20, 35, 15);
    sunlight.castShadow = true;
    sunlight.shadow.mapSize.set(2048, 2048);
    scene.add(sunlight);

    const grassMaterial = new THREE.MeshStandardMaterial({ color: 0x399b38 });
    const dirtMaterial = new THREE.MeshStandardMaterial({ color: 0x79502e });
    const stoneMaterial = new THREE.MeshStandardMaterial({ color: 0x777777 });
    const leavesMaterial = new THREE.MeshStandardMaterial({ color: 0x176b29 });

    const blockGeometry = new THREE.BoxGeometry(1, 1, 1);

    const chunkSize = 16;
    const loadedChunks = new Map();
    const chunkRoot = new THREE.Group();
    scene.add(chunkRoot);

    const sandMaterial = new THREE.MeshStandardMaterial({ color: 0xd8c17a });
    const snowMaterial = new THREE.MeshStandardMaterial({ color: 0xf1f5f8 });
    const waterMaterial = new THREE.MeshStandardMaterial({ color: 0x268bd2, transparent: true, opacity: 0.78 });
    const darkStoneMaterial = new THREE.MeshStandardMaterial({ color: 0x555b60 });
    const deadLeavesMaterial = new THREE.MeshStandardMaterial({ color: 0x554832 });
    const brickMaterial = new THREE.MeshStandardMaterial({ color: 0x9b5541 });
    const roofMaterial = new THREE.MeshStandardMaterial({ color: 0x424b54 });
    const glassMaterial = new THREE.MeshStandardMaterial({ color: 0x85c9df });

    function hash(x, z) {
        const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
        return n - Math.floor(n);
    }

    function noise(x, z) {
        const ix = Math.floor(x);
        const iz = Math.floor(z);
        const fx = x - ix;
        const fz = z - iz;
        const sx = fx * fx * (3 - 2 * fx);
        const sz = fz * fz * (3 - 2 * fz);
        const a = hash(ix, iz);
        const b = hash(ix + 1, iz);
        const c = hash(ix, iz + 1);
        const d = hash(ix + 1, iz + 1);
        return THREE.MathUtils.lerp(
            THREE.MathUtils.lerp(a, b, sx),
            THREE.MathUtils.lerp(c, d, sx),
            sz
        );
    }

    function biomeAt(x, z) {
        if (x > 38 && z > 18) return "desert";
        if (x < -34 && z < -22) return "snow";
        if (x < -30 && z > 22) return "polluted";
        if (noise(x * 0.035 + 80, z * 0.035 + 80) > 0.64) return "forest";
        return "plains";
    }

    function terrainHeight(x, z) {
        const rolling = (noise(x * 0.035, z * 0.035) - 0.48) * 7;
        const detail = (noise(x * 0.12 + 20, z * 0.12 + 20) - 0.5) * 2;
        const mountain1 = Math.max(0, 19 - Math.sqrt((x + 48) ** 2 + (z + 48) ** 2)) * 0.95;
        const mountain2 = Math.max(0, 15 - Math.sqrt((x - 52) ** 2 + (z - 35) ** 2)) * 0.85;
        const riverDip = Math.abs(z - Math.sin(x * 0.08) * 8) < 3.2 && Math.abs(x) > 10 ? -2.5 : 0;
        return Math.max(-1, Math.floor(rolling + detail + mountain1 + mountain2 + riverDip));
    }

    function createBlock(parent, x, y, z, material) {
        const block = new THREE.Mesh(blockGeometry, material);
        block.position.set(x, y, z);
        block.castShadow = true;
        block.receiveShadow = true;
        parent.add(block);
    }

    const treeGroups = [];
    let woodCount = 0;

    const woodCounter = document.createElement("div");
    woodCounter.textContent = "WOOD: 0";
    woodCounter.style.cssText = `
        position:absolute;
        top:65px;
        left:15px;
        z-index:20;
        padding:10px 14px;
        background:#5b351c;
        color:#fff3c4;
        border:2px solid #d6a66a;
        border-radius:8px;
        font:bold 16px Arial,sans-serif;
        pointer-events:none;
    `;
    container.appendChild(woodCounter);

    const chopMessage = document.createElement("div");
    chopMessage.style.cssText = `
        position:absolute;
        top:110px;
        left:15px;
        z-index:20;
        color:white;
        font:bold 16px Arial,sans-serif;
        text-shadow:2px 2px 3px #222;
        pointer-events:none;
    `;
    container.appendChild(chopMessage);

    function createTree(parent, x, z, kind = "oak") {
        const treeGroup = new THREE.Group();
        treeGroup.userData.isMineableTree = true;
        treeGroup.userData.treeKind = kind;
        treeGroup.userData.woodValue = kind === "dead" ? 1 : 3;
        treeGroups.push(treeGroup);
        parent.add(treeGroup);

        const h = terrainHeight(x, z);
        const trunkHeight = kind === "pine" ? 5 : 4;
        // Build the trunk from separate 1-block cubes so it can be mined block by block.
        for (let trunkBlock = 0; trunkBlock < trunkHeight; trunkBlock++) {
            const trunkMesh = new THREE.Mesh(
                new THREE.BoxGeometry(0.8, 1, 0.8),
                dirtMaterial
            );
            trunkMesh.position.set(x, h + trunkBlock + 0.5, z);
            trunkMesh.castShadow = true;
            trunkMesh.receiveShadow = true;
            treeGroup.add(trunkMesh);
        }

        if (kind === "dead") {
            for (const side of [-1, 1]) {
                const branch = new THREE.Mesh(
                    new THREE.BoxGeometry(0.35, 2, 0.35),
                    dirtMaterial
                );
                branch.position.set(x + side * 0.8, h + 2.7, z);
                branch.rotation.z = side * -0.6;
                treeGroup.add(branch);
            }
            return;
        }

        if (kind === "pine") {
            for (let layer = 0; layer < 4; layer++) {
                const radius = 2.5 - layer * 0.5;
                for (let a = -Math.floor(radius); a <= Math.floor(radius); a++) {
                    for (let b = -Math.floor(radius); b <= Math.floor(radius); b++) {
                        if (Math.abs(a) + Math.abs(b) <= radius * 1.5) {
                            createBlock(treeGroup, x + a, h + 3 + layer, z + b, leavesMaterial);
                        }
                    }
                }
            }
        } else {
            for (let a = -2; a <= 2; a++) {
                for (let b = -2; b <= 2; b++) {
                    for (let c = -1; c <= 2; c++) {
                        if (Math.abs(a) + Math.abs(b) + Math.abs(c) < 6) {
                            createBlock(treeGroup, x + a, h + 4 + c, z + b, leavesMaterial);
                        }
                    }
                }
            }
        }
    }

    function createHouse(parent, x, z) {
        const y = terrainHeight(x, z);
        const body = new THREE.Mesh(new THREE.BoxGeometry(7, 4, 6), brickMaterial);
        body.position.set(x, y + 2, z);
        body.castShadow = true;
        parent.add(body);

        const roof = new THREE.Mesh(new THREE.BoxGeometry(8, 1, 7), roofMaterial);
        roof.position.set(x, y + 4.5, z);
        parent.add(roof);

        const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, 0.15), dirtMaterial);
        door.position.set(x, y + 1.1, z - 3.08);
        parent.add(door);

        for (const wx of [-2, 2]) {
            const windowMesh = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1, 0.15), glassMaterial);
            windowMesh.position.set(x + wx, y + 2.4, z - 3.08);
            parent.add(windowMesh);
        }
    }

    function createFactory(parent, x, z) {
        const y = terrainHeight(x, z);
        const building = new THREE.Mesh(new THREE.BoxGeometry(13, 7, 10), brickMaterial);
        building.position.set(x, y + 3.5, z);
        building.castShadow = true;
        parent.add(building);

        const roof = new THREE.Mesh(new THREE.BoxGeometry(14, 1, 11), roofMaterial);
        roof.position.set(x, y + 7.5, z);
        parent.add(roof);

        for (let i = 0; i < 2; i++) {
            const chimneyX = x - 4 + i * 8;
            const chimney = new THREE.Mesh(new THREE.BoxGeometry(2, 10, 2), darkStoneMaterial);
            chimney.position.set(chimneyX, y + 8, z + 2);
            parent.add(chimney);

            const smokeMaterial = new THREE.MeshStandardMaterial({
                color: 0x777b80,
                transparent: true,
                opacity: 0.5
            });

            for (let puff = 0; puff < 4; puff++) {
                const smoke = new THREE.Mesh(
                    new THREE.BoxGeometry(2.4 + puff * 0.5, 1.8, 2.4 + puff * 0.5),
                    smokeMaterial
                );
                smoke.position.set(chimneyX + Math.sin(puff) * 1.5, y + 13 + puff * 2.2, z + 2);
                parent.add(smoke);
            }
        }
    }

    function createChunk(cx, cz) {
        const group = new THREE.Group();
        const startX = cx * chunkSize;
        const startZ = cz * chunkSize;

        for (let x = startX; x < startX + chunkSize; x++) {
            for (let z = startZ; z < startZ + chunkSize; z++) {
                const h = terrainHeight(x, z);
                const biome = biomeAt(x, z);
                const topMaterial = biome === "desert"
                    ? sandMaterial
                    : biome === "snow" && h > 5
                        ? snowMaterial
                        : biome === "polluted"
                            ? deadLeavesMaterial
                            : grassMaterial;

                createBlock(group, x, h, z, topMaterial);
                createBlock(group, x, h - 1, z, dirtMaterial);
                createBlock(group, x, h - 2, z, stoneMaterial);

                if (hash(x * 2, z * 2) > 0.99) {
                    if (biome === "forest") {
                        createTree(group, x, z, hash(x, z) > 0.5 ? "pine" : "oak");
                    } else if (biome === "polluted" && hash(x + 3, z) > 0.55) {
                        createTree(group, x, z, "dead");
                    } else if (biome === "plains" && hash(x, z + 8) > 0.992) {
                        const flower = new THREE.Mesh(
                            blockGeometry,
                            hash(x, z) > 0.5 ? leavesMaterial : grassMaterial
                        );
                        flower.scale.set(0.25, 0.45, 0.25);
                        flower.position.set(x, h + 0.25, z);
                        group.add(flower);
                    }
                }
            }
        }

        for (let x = startX; x < startX + chunkSize; x++) {
            const riverZ = Math.round(Math.sin(x * 0.08) * 8);
            for (let z = riverZ - 1; z <= riverZ + 1; z++) {
                if (z >= startZ && z < startZ + chunkSize) {
                    const water = new THREE.Mesh(blockGeometry, waterMaterial);
                    water.position.set(x, terrainHeight(x, z) + 0.15, z);
                    group.add(water);
                }
            }
        }

        if (cx === 1 && cz === -2) {
            for (let x = 19; x <= 29; x++) {
                for (let z = -36; z <= -28; z++) {
                    if (Math.abs(x - 24) + Math.abs(z + 32) < 11) {
                        const water = new THREE.Mesh(blockGeometry, waterMaterial);
                        water.position.set(x, terrainHeight(x, z) + 0.2, z);
                        group.add(water);
                    }
                }
            }
        }

        if (cx === 2 && cz === 1) createHouse(group, startX + 7, startZ + 7);
        if (cx === -3 && cz === 2) createFactory(group, startX + 8, startZ + 8);

        chunkRoot.add(group);
        loadedChunks.set(`${cx},${cz}`, group);
    }

    function updateChunks(px, pz) {
        const centerX = Math.floor(px / chunkSize);
        const centerZ = Math.floor(pz / chunkSize);

        for (let cx = centerX - 2; cx <= centerX + 2; cx++) {
            for (let cz = centerZ - 2; cz <= centerZ + 2; cz++) {
                const key = `${cx},${cz}`;
                if (!loadedChunks.has(key)) createChunk(cx, cz);
            }
        }

        for (const [key, group] of loadedChunks) {
            const [cx, cz] = key.split(",").map(Number);
            if (Math.abs(cx - centerX) > 3 || Math.abs(cz - centerZ) > 3) {
                chunkRoot.remove(group);
                loadedChunks.delete(key);
            }
        }
    }

    updateChunks(0, 0);

    const player = new THREE.Group();
    const head = new THREE.Group();

    const skin = new THREE.MeshStandardMaterial({ color: 0xd9a477 });
    const jacket = new THREE.MeshStandardMaterial({ color: 0x168b55 });
    const trousers = new THREE.MeshStandardMaterial({ color: 0x263b70 });
    const shoes = new THREE.MeshStandardMaterial({ color: 0x292929 });
    const hair = new THREE.MeshStandardMaterial({ color: 0x17120f });
    const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const eyeBlack = new THREE.MeshStandardMaterial({ color: 0x17120f });
    const mouth = new THREE.MeshStandardMaterial({ color: 0x783c32 });

    function addPart(parent, w, h, d, material, x, y, z) {
        const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(w, h, d),
            material
        );

        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        parent.add(mesh);

        return mesh;
    }

    addPart(player, 0.8, 1, 0.4, jacket, 0, 1.5, 0);

    addPart(player, 0.25, 0.9, 0.3, jacket, -0.55, 1.5, 0);
    addPart(player, 0.25, 0.9, 0.3, jacket, 0.55, 1.5, 0);

    addPart(player, 0.3, 0.9, 0.35, trousers, -0.22, 0.55, 0);
    addPart(player, 0.3, 0.9, 0.35, trousers, 0.22, 0.55, 0);

    addPart(player, 0.32, 0.25, 0.4, shoes, -0.22, 0.1, 0.05);
    addPart(player, 0.32, 0.25, 0.4, shoes, 0.22, 0.1, 0.05);

    addPart(head, 0.65, 0.65, 0.65, skin, 0, 0, 0);

    addPart(head, 0.7, 0.18, 0.7, hair, 0, 0.35, 0);

    addPart(head, 0.12, 0.3, 0.68, hair, -0.29, 0.18, 0);
    addPart(head, 0.12, 0.3, 0.68, hair, 0.29, 0.18, 0);

    addPart(head, 0.14, 0.14, 0.045, eyeWhite, -0.16, 0.05, -0.335);
    addPart(head, 0.14, 0.14, 0.045, eyeWhite, 0.16, 0.05, -0.335);

    addPart(head, 0.065, 0.09, 0.025, eyeBlack, -0.16, 0.05, -0.37);
    addPart(head, 0.065, 0.09, 0.025, eyeBlack, 0.16, 0.05, -0.37);

    addPart(head, 0.16, 0.045, 0.04, hair, -0.16, 0.16, -0.35);
    addPart(head, 0.16, 0.045, 0.04, hair, 0.16, 0.16, -0.35);

    addPart(head, 0.13, 0.14, 0.16, skin, 0, -0.12, -0.39);

    addPart(head, 0.2, 0.045, 0.04, mouth, 0, -0.24, -0.35);

    addPart(head, 0.12, 0.2, 0.12, skin, -0.38, 0, 0);
    addPart(head, 0.12, 0.2, 0.12, skin, 0.38, 0, 0);

    head.position.set(0, 2.4, 0);
    player.add(head);

    player.position.set(0, terrainHeight(0, 0) + 0.5, 0);
    scene.add(player);

    const firstPersonHand = new THREE.Group();

    addPart(firstPersonHand, 0.22, 0.5, 0.25, jacket, 0, -0.2, 0);
    addPart(firstPersonHand, 0.2, 0.22, 0.22, skin, 0, -0.52, -0.02);
    addPart(firstPersonHand, 0.08, 0.15, 0.08, skin, -0.06, -0.63, -0.08);
    addPart(firstPersonHand, 0.08, 0.15, 0.08, skin, 0.04, -0.63, -0.08);

    firstPersonHand.position.set(0.65, -0.55, -0.85);
    firstPersonHand.rotation.x = -0.15;
    firstPersonHand.visible = false;

    camera.add(firstPersonHand);
    scene.add(camera);

    let yaw = 0;
    let pitch = 0;
    let verticalVelocity = 0;
    let grounded = true;
    let firstPerson = false;

    const keys = {};

    const cameraButton = document.createElement("button");
    cameraButton.textContent = "FIRST PERSON: OFF (C)";
    cameraButton.style.cssText = `
        position:absolute;
        top:15px;
        left:15px;
        z-index:20;
        padding:12px 16px;
        background:#168b55;
        color:white;
        border:2px solid white;
        border-radius:8px;
        font-size:14px;
        font-weight:bold;
        cursor:pointer;
    `;

    container.appendChild(cameraButton);

    function toggleCamera() {
        firstPerson = !firstPerson;
        player.visible = !firstPerson;
        firstPersonHand.visible = firstPerson;

        cameraButton.textContent = firstPerson
            ? "FIRST PERSON: ON (C)"
            : "FIRST PERSON: OFF (C)";
    }

    cameraButton.addEventListener("click", toggleCamera);

    const quizButton = document.createElement("button");
    quizButton.textContent = "QUICK QUIZ";
    quizButton.style.cssText = `
        position:absolute;
        top:15px;
        right:15px;
        z-index:20;
        padding:12px 18px;
        background:#ffcc00;
        color:black;
        border:2px solid white;
        border-radius:8px;
        font-size:16px;
        font-weight:bold;
        cursor:pointer;
    `;

    container.appendChild(quizButton);

    const quizBox = document.createElement("div");
    quizBox.style.cssText = `
        display:none;
        position:absolute;
        top:50%;
        left:50%;
        transform:translate(-50%,-50%);
        width:min(340px,85%);
        padding:22px;
        background:#173b29;
        color:white;
        border:3px solid #8eea85;
        border-radius:14px;
        text-align:center;
        z-index:30;
        font-family:Arial,sans-serif;
        box-sizing:border-box;
    `;

    container.appendChild(quizBox);

    const questions = [
        {
            q: "Which gas do trees absorb?",
            a: ["Oxygen", "Carbon dioxide", "Nitrogen"],
            correct: 1
        },
        {
            q: "Which energy source is renewable?",
            a: ["Coal", "Petrol", "Solar energy"],
            correct: 2
        },
        {
            q: "What should we do with recyclable waste?",
            a: ["Recycle it", "Burn it", "Throw it anywhere"],
            correct: 0
        }
    ];

    let questionIndex = 0;
    let quizScore = 0;
    let answered = false;

    function showQuestion() {
        const question = questions[questionIndex];
        answered = false;

        quizBox.innerHTML = `
            <h2>PLANET PROTECTORS QUIZ</h2>
            <p>Question ${questionIndex + 1} of ${questions.length}</p>
            <h3>${question.q}</h3>
            <div id="answerOptions"></div>
            <p id="quizFeedback">Choose your answer!</p>
            <button id="nextQuestion" style="padding:10px 16px;margin:5px;cursor:pointer;">
                ${questionIndex === questions.length - 1 ? "FINISH" : "NEXT"}
            </button>
            <button id="closeQuiz" style="padding:10px 16px;margin:5px;cursor:pointer;">
                CLOSE
            </button>
        `;

        const answerOptions = document.getElementById("answerOptions");

        question.a.forEach((answer, index) => {
            const button = document.createElement("button");
            button.textContent = answer;
            button.style.cssText = `
                display:block;
                width:100%;
                padding:11px;
                margin:8px 0;
                border:0;
                border-radius:7px;
                cursor:pointer;
                font-size:15px;
            `;

            button.addEventListener("click", () => {
                if (answered) return;

                answered = true;

                const feedback = document.getElementById("quizFeedback");

                if (index === question.correct) {
                    feedback.textContent = "Correct! Great job!";
                    quizScore++;
                } else {
                    feedback.textContent = "Not quite! The correct answer is " +
                        question.a[question.correct] + ".";
                }

                answerOptions.querySelectorAll("button").forEach((option, i) => {
                    option.disabled = true;

                    if (i === question.correct) {
                        option.style.background = "#8eea85";
                    }
                });
            });

            answerOptions.appendChild(button);
        });

        document.getElementById("nextQuestion").onclick = () => {
            if (!answered) {
                document.getElementById("quizFeedback").textContent =
                    "Choose an answer first!";
                return;
            }

            if (questionIndex < questions.length - 1) {
                questionIndex++;
                showQuestion();
            } else {
                showResults();
            }
        };

        document.getElementById("closeQuiz").onclick = closeQuiz;
    }

    function showResults() {
        quizBox.innerHTML = `
            <h2>QUIZ COMPLETE!</h2>
            <h1>${quizScore} / ${questions.length}</h1>
            <p>${quizScore === 3
                ? "Excellent! You are a Planet Protector!"
                : "Good effort! Keep learning and protecting Earth!"}</p>
            <button id="restartQuiz" style="padding:10px;margin:5px;cursor:pointer;">
                PLAY AGAIN
            </button>
            <button id="closeQuiz" style="padding:10px;margin:5px;cursor:pointer;">
                CLOSE
            </button>
        `;

        document.getElementById("restartQuiz").onclick = startQuiz;
        document.getElementById("closeQuiz").onclick = closeQuiz;
    }

    function startQuiz() {
        questionIndex = 0;
        quizScore = 0;
        quizBox.style.display = "block";
        showQuestion();

        if (document.pointerLockElement) {
            document.exitPointerLock();
        }
    }

    function closeQuiz() {
        quizBox.style.display = "none";
    }

    quizButton.addEventListener("click", startQuiz);
// Mining Target Display
const miningTarget = document.createElement("div");
miningTarget.style.cssText = `
    position:absolute;
    top:50%;
    left:50%;
    transform:translate(-50%,-50%);
    color:white;
    font:bold 18px Arial;
    text-shadow:2px 2px 4px black;
    pointer-events:none;
    z-index:25;
`;
miningTarget.textContent = "+";
container.appendChild(miningTarget);

const miningName = document.createElement("div");
miningName.style.cssText = `
    position:absolute;
    top:55%;
    left:50%;
    transform:translate(-50%,-50%);
    color:white;
    font:bold 14px Arial;
    text-shadow:2px 2px 4px black;
    pointer-events:none;
    z-index:25;
`;
container.appendChild(miningName);
    const treeRaycaster = new THREE.Raycaster();
    const treeMouse = new THREE.Vector2();

    renderer.domElement.addEventListener("click", event => {
        if (quizBox.style.display === "block") return;

        if (document.pointerLockElement === renderer.domElement) {
            treeMouse.set(0, 0);
        } else {
            const rect = renderer.domElement.getBoundingClientRect();
            treeMouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            treeMouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        }

        treeRaycaster.setFromCamera(treeMouse, camera);
        const mineableTrees = treeGroups.filter(tree => tree.parent);
        const hits = treeRaycaster.intersectObjects(mineableTrees, true);
        if (hits.length > 0) {
    const block = hits[0].object;

    if (block.isMesh) {
        miningName.textContent =
            block.material === leavesMaterial ? "LEAVES BLOCK" : "WOOD BLOCK";
    }
} else {
    miningName.textContent = "";
}

        if (hits.length > 0) {
            // The ray hits one cube/mesh. Find its tree group, then remove ONLY that block.
            const blockHit = hits[0].object;
            let treeGroup = blockHit.parent;
            while (treeGroup && !treeGroup.userData.isMineableTree) {
                treeGroup = treeGroup.parent;
            }

            if (treeGroup && treeGroup.userData.isMineableTree && blockHit.parent) {
                blockHit.parent.remove(blockHit);
                woodCount += 1;
                woodCounter.textContent = "WOOD: " + woodCount;
                chopMessage.textContent = "BLOCK MINED! +1 WOOD";

                // Remove the tree group from the tracking list only when every block is gone.
                if (treeGroup.children.length === 0) {
                    if (treeGroup.parent) treeGroup.parent.remove(treeGroup);
                    const treeIndex = treeGroups.indexOf(treeGroup);
                    if (treeIndex !== -1) treeGroups.splice(treeIndex, 1);
                    chopMessage.textContent = "TREE COMPLETELY MINED!";
                }
                setTimeout(() => chopMessage.textContent = "", 1800);
            }
        }

        if (document.pointerLockElement !== renderer.domElement) {
            renderer.domElement.requestPointerLock();
        }
    });

    window.addEventListener("keydown", event => {
        keys[event.code] = true;

        if (event.code === "Space" && grounded && quizBox.style.display !== "block") {
            event.preventDefault();
            verticalVelocity = 7;
            grounded = false;
        }

        if (event.code === "KeyC" && !event.repeat) {
            toggleCamera();
        }
    });

    window.addEventListener("keyup", event => {
        keys[event.code] = false;
    });

    document.addEventListener("mousemove", event => {
        if (document.pointerLockElement === renderer.domElement &&
            quizBox.style.display !== "block") {

            yaw -= event.movementX * 0.002;
            pitch += event.movementY * 0.002;
            pitch = THREE.MathUtils.clamp(pitch, -Math.PI / 2, Math.PI / 2);        }
    });


    // ===== CRISIS ARROW: each campaign mission has its own destination =====
    const crisisTargets = {
        1: new THREE.Vector3(-40, 0, 40),  // Polluted factory
        2: new THREE.Vector3(-20, 0, 0),   // Forest biome
        3: new THREE.Vector3(24, 0, -32),  // Ocean water area
        4: new THREE.Vector3(52, 0, 35)    // Desert / mountain restoration area
    };

    const crisisDescriptions = [
        "Factory smoke and waste are damaging the environment.",
        "The forest ecosystem is under threat. Protect this endangered habitat.",
        "The ocean is suffering from pollution. Help protect this aquatic ecosystem.",
        "The land needs restoration. Complete the final mission to help Earth recover."
    ];

    let crisisTarget = crisisTargets[1];
    let crisisArrowActive = true;
    let crisisReached = false;
    let crisisInspected = false;
    let campaignMissionIndex = 1;
    const campaignMissionNames = [
        "THE AWAKENING",
        "FOREST OF SHADOWS",
        "OCEAN'S LAST CRY",
        "THE FINAL AWAKENING"
    ];
    let campaignFinished = false;

    function showCampaignEnding() {
        campaignFinished = true;
        crisisArrowActive = false;
        crisisArrow3D.visible = false;
        crisisArrowHUD.style.display = "none";
        crisisMessage.style.display = "none";

        const ending = document.createElement("div");
        ending.id = "earthEndingScreen";
        ending.style.cssText = `
            position:absolute; inset:0; display:flex; flex-direction:column;
            align-items:center; justify-content:center; gap:18px;
            z-index:100; text-align:center; color:white;
            font-family:Arial,sans-serif;
            background:radial-gradient(circle at 50% 35%, #1d8fbd 0%, #06456c 35%, #031321 75%);
        `;
        ending.innerHTML = `
            <div style="font-size:clamp(70px,15vw,150px);filter:drop-shadow(0 0 24px #48d7ff);">🌍</div>
            <h1 style="font-size:clamp(28px,6vw,56px);color:#a9ffbd;margin:0;">EARTH RESTORED!</h1>
            <h2 style="font-size:clamp(22px,4vw,38px);margin:0;">MISSION COMPLETED!</h2>
            <p style="max-width:650px;padding:0 20px;font-size:18px;">
                You completed every mission, protected ecosystems, and helped build a sustainable future.
                Earth is healing—and you are a legendary Planet Protector!
            </p>
            <button id="campaignRestartButton" style="padding:14px 24px;font-size:17px;font-weight:bold;border-radius:10px;border:2px solid #a9ffbd;background:#176b39;color:white;cursor:pointer;">
                PLAY CAMPAIGN AGAIN
            </button>
        `;
        container.appendChild(ending);

        // Cinematic spoken finale.
        if ("speechSynthesis" in window) {
            window.speechSynthesis.cancel();
            const announcement = new SpeechSynthesisUtterance(
                "Mission completed! Earth is restored. You are a legendary Planet Protector!"
            );
            announcement.rate = 0.82;
            announcement.pitch = 0.75;
            announcement.volume = 1;
            window.speechSynthesis.speak(announcement);
        }

        document.getElementById("campaignRestartButton").addEventListener("click", () => {
            ending.remove();
            campaignMissionIndex = 1;
            crisisTarget = crisisTargets[1];
            const firstPanelText = document.getElementById("crisisPanelText");
            if (firstPanelText) {
                firstPanelText.textContent = crisisDescriptions[0];
            }
            if (typeof window.resetMissionDisplay === "function") {
                window.resetMissionDisplay();
            }
            if (typeof window.setActiveMission === "function") {
                window.setActiveMission(1);
            }
            crisisReached = false;
            crisisInspected = false;
            campaignFinished = false;
            crisisArrowActive = true;
            crisisArrow3D.visible = true;
            crisisMessage.style.display = "none";
            if (window.showMission) window.showMission(1);
        });
    }

    function completeCampaignMission() {
        if (campaignFinished) return;

        // Keep the mission HUD/display system in sync with the 3D campaign.
        if (typeof window.completeDisplayedMission === "function") {
            window.completeDisplayedMission();
        }

        const completedName = campaignMissionNames[campaignMissionIndex - 1];
        crisisMessage.innerHTML = `
            <h2 style="color:#a9ffbd;">${completedName} COMPLETE!</h2>
            <p>${campaignMissionIndex < campaignMissionNames.length
                ? "Next mission unlocked: " + campaignMissionNames[campaignMissionIndex]
                : "All missions completed. Earth is ready for its final restoration!"}</p>
        `;
        if ("speechSynthesis" in window) {
            const voice = new SpeechSynthesisUtterance(completedName + " mission completed!");
            voice.rate = 0.9;
            voice.pitch = 0.85;
            window.speechSynthesis.speak(voice);
        }

        campaignMissionIndex++;
        if (campaignMissionIndex > campaignMissionNames.length) {
            showCampaignEnding();
            return;
        }

     setTimeout(() => {

    // Hide the previous completion popup
    crisisMessage.style.display = "none";

    // Reset the crisis state
    crisisReached = false;
    crisisInspected = false;

    // Hide the previous mission HUD
    const oldMissionHUD = document.getElementById("missionHUD");

    if (oldMissionHUD) {
        oldMissionHUD.style.display = "none";
    }

    // Point the arrow to this mission's own destination.
    crisisTarget = crisisTargets[campaignMissionIndex];
    crisisArrowActive = true;
    crisisArrow3D.visible = true;
    crisisArrowHUD.style.display = "block";

    const nextPanelText = document.getElementById("crisisPanelText");
    if (nextPanelText) {
        nextPanelText.textContent = crisisDescriptions[campaignMissionIndex - 1];
    }

    // Load the next mission
    if (window.showMission) {
        window.showMission(campaignMissionIndex);
    }

        }, 3500);
    }

    // 3D arrow floats above the player and points toward the active crisis.
    const crisisArrow3D = new THREE.Group();
    const arrowStem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 1.1, 8),
        new THREE.MeshStandardMaterial({ color: 0xff4b35, emissive: 0x661100 })
    );
    arrowStem.position.y = 0.55;
    const arrowHead = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 0.65, 8),
        new THREE.MeshStandardMaterial({ color: 0xffcc33, emissive: 0x553300 })
    );
    arrowHead.position.y = 1.35;
    arrowHead.rotation.x = Math.PI;
    crisisArrow3D.add(arrowStem, arrowHead);
    crisisArrow3D.position.set(0, 4.5, 0);
    player.add(crisisArrow3D);

    const crisisArrowHUD = document.createElement("div");
    crisisArrowHUD.style.cssText = `
        position:absolute; top:72px; left:50%; transform:translateX(-50%);
        z-index:35; text-align:center; color:#fff; font:bold 20px Arial;
        text-shadow:2px 2px 5px #000; pointer-events:none;
    `;
    crisisArrowHUD.innerHTML = `<div id="crisisArrowSymbol" style="font-size:42px;color:#ff4b35;">▲</div>
        <div id="crisisArrowText">CRISIS SITE</div>`;
    container.appendChild(crisisArrowHUD);

    const crisisMessage = document.createElement("div");
    crisisMessage.style.cssText = `
        display:none; position:absolute; top:50%; left:50%; transform:translate(-50%,-50%);
        width:min(440px,85%); padding:24px; z-index:40; box-sizing:border-box;
        background:#321b18; color:white; border:3px solid #ff613d; border-radius:14px;
        text-align:center; font: bold 18px Arial;
    `;
    crisisMessage.innerHTML = `<h2 id="crisisPanelTitle">CRISIS REACHED!</h2>
        <p id="crisisPanelText">Factory smoke and waste are damaging the environment.</p>
        <p>Press <strong>E</strong> to inspect the crisis and complete this mission objective.</p>`;
    container.appendChild(crisisMessage);

    function updateCrisisArrow() {
        if (!crisisArrowActive || crisisReached) {
            crisisArrowHUD.style.display = "none";
            return;
        }
        crisisArrowHUD.style.display = "block";
        crisisArrow3D.visible = true;
        const dx = crisisTarget.x - player.position.x;
        const dz = crisisTarget.z - player.position.z;
        const distance = Math.sqrt(dx * dx + dz * dz);
        // The arrow's cone points along local -Z; rotate it toward the crisis.
        crisisArrow3D.rotation.y = Math.atan2(dx, dz);
        const targetAngle = Math.atan2(-dx, -dz);
        let relativeAngle = targetAngle - yaw;
        relativeAngle = Math.atan2(Math.sin(relativeAngle), Math.cos(relativeAngle));
        document.getElementById("crisisArrowSymbol").style.transform =
            `rotate(${relativeAngle * 180 / Math.PI}deg)`;
        document.getElementById("crisisArrowText").textContent =
            `${campaignMissionNames[campaignMissionIndex - 1]} • ${Math.round(distance)} m`;
        if (distance < 5) {
            crisisReached = true;
            crisisArrowHUD.style.display = "none";
            crisisArrow3D.visible = false;
            crisisMessage.style.display = "block";
            const title = document.getElementById("crisisPanelTitle");
            const panelText = document.getElementById("crisisPanelText");
            if (title) title.textContent = "CRISIS REACHED!";
            if (panelText) {
                panelText.textContent = crisisDescriptions[campaignMissionIndex - 1];
            }
        }
    }

    window.addEventListener("keydown", event => {
        if (event.code === "KeyE" && crisisMessage.style.display === "block" && !campaignFinished) {
            if (!crisisInspected) {
                crisisInspected = true;
                const title = document.getElementById("crisisPanelTitle");
                const text = document.getElementById("crisisPanelText");
                if (title) title.textContent = "CRISIS INSPECTED!";
                if (text) text.textContent = "You identified the environmental crisis. Mission objective complete!";
                setTimeout(completeCampaignMission, 1600);
            }
        }
    });
    // ===== END CRISIS ARROW =====


    const clock = new THREE.Clock();
    let lastChunkX = 9999;
    let lastChunkZ = 9999;

    function animate() {
        requestAnimationFrame(animate);

        const delta = Math.min(clock.getDelta(), 0.05);
        const speed = 7 * delta;

        if (quizBox.style.display !== "block") {
            const forward = new THREE.Vector3(
                -Math.sin(yaw), 0, -Math.cos(yaw)
            );

            const right = new THREE.Vector3(
                Math.cos(yaw), 0, -Math.sin(yaw)
            );

            if (keys["ArrowUp"]) {
                player.position.addScaledVector(forward, speed);
            }

            if (keys["ArrowDown"]) {
                player.position.addScaledVector(forward, -speed);
            }

            if (keys["ArrowLeft"]) {
                player.position.addScaledVector(right, -speed);
            }

            if (keys["ArrowRight"]) {
                player.position.addScaledVector(right, speed);
            }

            player.rotation.y = yaw;

            const chunkX = Math.floor(player.position.x / chunkSize);
            const chunkZ = Math.floor(player.position.z / chunkSize);
            if (chunkX !== lastChunkX || chunkZ !== lastChunkZ) {
                updateChunks(player.position.x, player.position.z);
                lastChunkX = chunkX;
                lastChunkZ = chunkZ;
            }

            const groundHeight = terrainHeight(
                Math.round(player.position.x),
                Math.round(player.position.z)
            ) + 0.5;

            verticalVelocity -= 18 * delta;
            player.position.y += verticalVelocity * delta;

            if (player.position.y <= groundHeight) {
                player.position.y = groundHeight;
                verticalVelocity = 0;
                grounded = true;
            }
        }

       if (firstPerson) {
    camera.position.set(
        player.position.x,
        player.position.y + 2.45,
        player.position.z
    );

camera.rotation.order = "YXZ";
camera.rotation.y = yaw;
camera.rotation.x = -pitch;
camera.rotation.z = 0;

    firstPersonHand.position.y = -0.55 +
        (keys["ArrowUp"] || keys["ArrowDown"]
            ? Math.sin(clock.elapsedTime * 9) * 0.035
            : 0);

} else {
    const cameraTarget = new THREE.Vector3(
        player.position.x - Math.sin(yaw) * 6,
        player.position.y + 3.2,
        player.position.z - Math.cos(yaw) * 6
    );

    camera.position.lerp(cameraTarget, 0.12);

    camera.lookAt(
        player.position.x,
        player.position.y + 2.4,
        player.position.z
    );
}

        if (!campaignFinished) updateCrisisArrow();
        renderer.render(scene, camera);
    }

animate();
    
if (typeof window.loadMission === "function") {
    window.loadMission();
}
};
