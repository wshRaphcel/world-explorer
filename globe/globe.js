import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160/build/three.module.js";
import ThreeGlobe from "../libs/three-globe.module.js";

const container = document.getElementById("globe-container");

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio || 1);
renderer.setSize(container.clientWidth, container.clientHeight);
container.appendChild(renderer.domElement);

// Scene & camera
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050816);

const camera = new THREE.PerspectiveCamera(
  45,
  container.clientWidth / container.clientHeight,
  0.1,
  2000
);
camera.position.set(0, 0, 380);

// Lights
scene.add(new THREE.AmbientLight(0xffffff, 0.6));

const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
dirLight.position.set(200, 200, 200);
scene.add(dirLight);

// Globe
const GLOBE_RADIUS = 180;

const globe = new ThreeGlobe()
  .globeImageUrl("//unpkg.com/three-globe/example/img/earth-blue-marble.jpg")
  .polygonCapColor(() => "rgba(0, 150, 255, 0.45)")
  .polygonStrokeColor(() => "#ffffff");

globe.scale.set(GLOBE_RADIUS / 100, GLOBE_RADIUS / 100, GLOBE_RADIUS / 100);
scene.add(globe);

// Atmosphere
const atmosphereGeometry = new THREE.SphereGeometry(GLOBE_RADIUS * 1.03, 64, 64);
const atmosphereMaterial = new THREE.MeshPhongMaterial({
  color: 0x3a82ff,
  transparent: true,
  opacity: 0.18,
  side: THREE.BackSide
});
const atmosphere = new THREE.Mesh(atmosphereGeometry, atmosphereMaterial);
scene.add(atmosphere);

// Load GeoJSON
fetch("globe/world.geojson")
  .then(res => res.json())
  .then(data => {
    globe
      .polygonsData(data.features)
      .onPolygonClick(handleCountryClick);
  })
  .catch(err => console.error("Erreur chargement world.geojson:", err));

// Zoom + select
function handleCountryClick(feature) {
  const centroid = feature.geometry.coordinates[0][0];
  const lng = centroid[0];
  const lat = centroid[1];

  const target = new THREE.Vector3(
    -Math.sin((90 - lat) * Math.PI / 180) * Math.cos((lng + 180) * Math.PI / 180),
    Math.cos((90 - lat) * Math.PI / 180),
    Math.sin((90 - lat) * Math.PI / 180) * Math.sin((lng + 180) * Math.PI / 180)
  ).multiplyScalar(320);

  const start = camera.position.clone();
  const duration = 800;
  const startTime = performance.now();

  function animateCamera(now) {
    const t = Math.min(1, (now - startTime) / duration);
    camera.position.lerpVectors(start, target, t);
    camera.lookAt(0, 0, 0);
    if (t < 1) requestAnimationFrame(animateCamera);
  }
  requestAnimationFrame(animateCamera);

  const code = feature.properties.ISO_A2 || feature.properties.iso_a2;
  if (code && typeof window.selectCountry === "function") {
    window.selectCountry(code.toUpperCase());
  }
}

// Raycaster
// Raycaster
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

renderer.domElement.addEventListener("click", (event) => {
  const rect = renderer.domElement.getBoundingClientRect();

  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);

  const intersects = raycaster.intersectObjects(globe.children, true);

  if (intersects.length > 0) {
    const obj = intersects[0].object;

    // Le groupe du pays
    const parent = obj.parent;

    // Si ThreeGlobe a mis un onClick dessus, on l'appelle
    if (parent && typeof parent.onClick === "function") {
      parent.onClick();
    }
  }
});


// Animation loop
function animate() {
  globe.rotation.y += 0.0002; // rotation lente
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();

// Resize
window.addEventListener("resize", () => {
  const { clientWidth, clientHeight } = container;
  camera.aspect = clientWidth / clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(clientWidth, clientHeight);
});
