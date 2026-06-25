import {
  Group,
  Mesh,
  MeshLambertMaterial,
  MeshPhongMaterial,
  LineSegments,
  LineBasicMaterial,
  SphereGeometry,
  BufferGeometry,
  Float32BufferAttribute,
  TextureLoader,
  DoubleSide,
  Color,
  Vector3
} from "https://cdn.jsdelivr.net/npm/three@0.160/build/three.module.js";

function latLngToXYZ(lat, lng, radius = 1) {
  const phi = (90 - lat) * Math.PI / 180;
  const theta = (lng + 180) * Math.PI / 180;

  return new Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

function getGeojsonPolygons(geom) {
  if (!geom) return [];
  if (geom.type === "Polygon") return [geom.coordinates];
  if (geom.type === "MultiPolygon") return geom.coordinates;
  return [];
}

export default function ThreeGlobe() {
  const globe = new Group();

  // Base globe
  let globeMaterial = new MeshPhongMaterial({ color: 0xffffff });
  let globeMesh = new Mesh(new SphereGeometry(100, 75, 75), globeMaterial);
  globe.add(globeMesh);

  // Atmosphere
  let atmosphereMesh = null;

  // Polygon data
  let polygonsData = [];
  let capColor = () => "rgba(0,0,0,0.6)";
  let strokeColor = () => "#111";
  let onClick = () => {};

  function rebuildPolygons() {
    globe.children = globe.children.filter(o => o === globeMesh || o === atmosphereMesh);

    const radius = globeMesh.geometry.parameters.radius;

    polygonsData.forEach(feat => {
      const polys = getGeojsonPolygons(feat.geometry);

      polys.forEach(poly => {
        const group = new Group();

        const verts = [];
        poly[0].forEach(([lng, lat]) => {
          const v = latLngToXYZ(lat, lng, radius);
          verts.push(v.x, v.y, v.z);
        });

        // Cap
        const capGeom = new BufferGeometry();
        capGeom.setAttribute("position", new Float32BufferAttribute(verts, 3));
        capGeom.computeVertexNormals();

        const capMat = new MeshLambertMaterial({
          color: new Color(capColor(feat)),
          transparent: true,
          side: DoubleSide
        });

        const capMesh = new Mesh(capGeom, capMat);
        group.add(capMesh);

        // Stroke
        const lineGeom = new BufferGeometry();
        lineGeom.setAttribute("position", new Float32BufferAttribute(verts, 3));

        const lineMat = new LineBasicMaterial({
          color: new Color(strokeColor(feat)),
          transparent: true
        });

        const line = new LineSegments(lineGeom, lineMat);
        group.add(line);

        // Click
        group.userData.feature = feat;
        group.cursor = "pointer";
        group.onClick = () => onClick(feat);

        globe.add(group);
      });
    });
  }

  // API
  globe.globeImageUrl = function (url) {
    new TextureLoader().load(url, tex => {
      globeMaterial.map = tex;
      globeMaterial.needsUpdate = true;
    });
    return globe;
  };

  globe.polygonsData = function (data) {
    polygonsData = data || [];
    rebuildPolygons();
    return globe;
  };

  globe.polygonCapColor = function (fn) {
    capColor = fn;
    rebuildPolygons();
    return globe;
  };

  globe.polygonStrokeColor = function (fn) {
    strokeColor = fn;
    rebuildPolygons();
    return globe;
  };

  globe.onPolygonClick = function (fn) {
    onClick = fn;
    return globe;
  };

  globe.showAtmosphere = function (show) {
    if (show && !atmosphereMesh) {
      const r = globeMesh.geometry.parameters.radius * 1.02;
      const atmGeom = new SphereGeometry(r, 75, 75);

      const atmMat = new MeshPhongMaterial({
        color: 0x3a82ff,
        transparent: true,
        opacity: 0.15,
        side: DoubleSide
      });

      atmosphereMesh = new Mesh(atmGeom, atmMat);
      globe.add(atmosphereMesh);
    }

    if (!show && atmosphereMesh) {
      globe.remove(atmosphereMesh);
      atmosphereMesh = null;
    }

    return globe;
  };

  globe.globeRadius = function (radius) {
    const newGeom = new SphereGeometry(radius, 75, 75);
    globeMesh.geometry.dispose();
    globeMesh.geometry = newGeom;
    rebuildPolygons();
    return globe;
  };

  return globe;
}
