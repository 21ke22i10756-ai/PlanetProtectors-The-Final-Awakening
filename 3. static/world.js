import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

function speakNarration(text) {
    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(text);
    speech.rate = 0.78;
    speech.pitch = 0.55;
    speech.volume = 1;

    window.speechSynthesis.speak(speech);
}

window.start3DWorld = function () {

    const container = document.getElementById("game-container");

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020817);

    const camera = new THREE.PerspectiveCamera(
        75,
        container.clientWidth / container.clientHeight,
        0.1,
        1000
    );

    camera.position.z = 5;

    const renderer = new THREE.WebGLRenderer({ antialias: true });

    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    container.appendChild(renderer.domElement);

    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 512;

    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#087fc1";
    ctx.fillRect(0, 0, 1024, 512);

    ctx.fillStyle = "#14532d";

    const continents = [
        [[120,100],[180,65],[250,80],[290,130],[250,190],[220,220],[170,190],[130,150]],
        [[260,235],[310,250],[330,310],[300,390],[270,450],[245,360]],
        [[480,105],[530,90],[570,120],[550,160],[510,155]],
        [[490,170],[560,175],[585,240],[550,340],[510,360],[470,270]],
        [[550,85],[650,55],[780,75],[850,130],[790,190],[700,175],[620,155],[570,135]],
        [[760,290],[820,275],[850,315],[820,350],[770,340]]
    ];

    continents.forEach(points => {
        ctx.beginPath();
        ctx.moveTo(points[0][0], points[0][1]);

        points.forEach(point => {
            ctx.lineTo(point[0], point[1]);
        });

        ctx.closePath();
        ctx.fill();
    });

    const earthTexture = new THREE.CanvasTexture(canvas);

    const geometry = new THREE.SphereGeometry(1.5, 64, 64);

    const material = new THREE.MeshStandardMaterial({
        map: earthTexture,
        roughness: 0.9
    });

    const planet = new THREE.Mesh(geometry, material);
    scene.add(planet);

    const light = new THREE.DirectionalLight(0xffffff, 3);
    light.position.set(3, 3, 5);
    scene.add(light);

    scene.add(new THREE.AmbientLight(0xffffff, 0.5));

    const starGeometry = new THREE.BufferGeometry();
    const starPositions = [];

    for (let i = 0; i < 1500; i++) {
        starPositions.push(
            (Math.random() - 0.5) * 100,
            (Math.random() - 0.5) * 100,
            (Math.random() - 0.5) * 100
        );
    }

    starGeometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(starPositions, 3)
    );

    const starMaterial = new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.12
    });

    const stars = new THREE.Points(starGeometry, starMaterial);
    scene.add(stars);

    let zoomStarted = false;
    let landscapeStarted = false;

    function animate() {

        if (landscapeStarted) return;

        requestAnimationFrame(animate);

        if (!zoomStarted) {
            planet.rotation.y += 0.01;
        }

        if (zoomStarted && camera.position.z > 1.8) {
            camera.position.z -= 0.025;
        }

        if (zoomStarted && camera.position.z <= 1.8) {

            landscapeStarted = true;

            renderer.dispose();
            container.removeChild(renderer.domElement);

            window.startLandscape();

            return;
        }

        renderer.render(scene, camera);
    }

    setTimeout(() => {
        zoomStarted = true;
    }, 3000);

    animate();

    speakNarration("This is Earth... our beautiful home.");
};
