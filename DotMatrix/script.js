const canvas = document.getElementById("dotCanvas");
const ctx = canvas.getContext("2d");

let width;
let height;
let dots = [];

const spacing = 10;

const maxDotRadius = 1.5;

const cursorEllipses = [
  {
    offsetAngle: 180,
    offsetDistance: 20,
    rotation: 0,
    spinSpeed: 0.005,
    orbitSpeed: 0.018,
    radiusX: 130,
    radiusY: 85,
    x: -9999,
    y: -9999,
    vx: 0,
    vy: 0,
    spring: 0.012,
    damping: 0.94
  },
  {
    offsetAngle: Math.PI,
    offsetDistance: 20,
    rotation: 1.3,
    spinSpeed: -0.021,
    orbitSpeed: -0.012,
    radiusX: 95,
    radiusY: 62,
    x: -9999,
    y: -9999,
    vx: 0,
    vy: 0,
    spring: 0.009,
    damping: 0.95
  }
];

let mouse = {
  x: -9999,
  y: -9999,
  active: false
};

let floatingShapes = [
  {
    x: 200,
    y: 200,
    radius: 90,
    angle: 0,
    speed: 0.006,
    xAmount: 0.22,
    yAmount: 0.18
  },
  {
    x: 500,
    y: 300,
    radius: 145,
    angle: 2,
    speed: 0.0035,
    xAmount: 0.32,
    yAmount: 0.24
  },
  {
    x: 800,
    y: 500,
    radius: 200,
    angle: 5,
    speed: 0.0025,
    xAmount: 0.18,
    yAmount: 0.32
  }
];

function resize() {
  width = window.visualViewport ? window.visualViewport.width : window.innerWidth;
  height = window.visualViewport ? window.visualViewport.height : window.innerHeight;

  const dpr = window.devicePixelRatio || 1;

  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);

  ctx.setTransform(
    dpr,
    0,
    0,
    dpr,
    0,
    0
  );

  createDots();
}

function createDots() {
  dots = [];

  for (let y = spacing / 2; y < height; y += spacing) {
    for (let x = spacing / 2; x < width; x += spacing) {
      dots.push({
        x,
        y,
        radius: 0
      });
    }
  }
}

function distance(x1, y1, x2, y2) {
  const dx = x1 - x2;
  const dy = y1 - y2;
  return Math.sqrt(dx * dx + dy * dy);
}

function getInfluence(dot, sourceX, sourceY, sourceRadius) {
  const d = distance(dot.x, dot.y, sourceX, sourceY);

  if (d > sourceRadius) return 0;

  // 1 at center, 0 at edge
  return 1 - d / sourceRadius;
}

function getEllipseInfluence(dot, centerX, centerY, radiusX, radiusY, rotation) {
  const dx = dot.x - centerX;
  const dy = dot.y - centerY;

  const cos = Math.cos(-rotation);
  const sin = Math.sin(-rotation);

  const rotatedX = dx * cos - dy * sin;
  const rotatedY = dx * sin + dy * cos;

  const normalizedDistance = Math.sqrt(
    (rotatedX * rotatedX) / (radiusX * radiusX) +
    (rotatedY * rotatedY) / (radiusY * radiusY)
  );

  if (normalizedDistance > 1) return 0;

  return 1 - normalizedDistance;
}

function updateFloatingShapes() {
  for (const shape of floatingShapes) {
    shape.angle += shape.speed;

    shape.x =
      width / 2 +
      Math.cos(shape.angle * 0.8) * width * shape.xAmount;

    shape.y =
      height / 2 +
      Math.sin(shape.angle * 1.2) * height * shape.yAmount;
  }
}

function updateCursorEllipses() {
  if (!mouse.active) return;

  for (const ellipse of cursorEllipses) {
    ellipse.offsetAngle += ellipse.orbitSpeed;
    ellipse.rotation += ellipse.spinSpeed;

    const targetX = mouse.x + Math.cos(ellipse.offsetAngle) * ellipse.offsetDistance;
    const targetY = mouse.y + Math.sin(ellipse.offsetAngle) * ellipse.offsetDistance;

    if (ellipse.x < -9000 || ellipse.y < -9000) {
      ellipse.x = targetX;
      ellipse.y = targetY;
    }

    ellipse.vx += (targetX - ellipse.x) * ellipse.spring;
    ellipse.vy += (targetY - ellipse.y) * ellipse.spring;

    ellipse.vx *= ellipse.damping;
    ellipse.vy *= ellipse.damping;

    ellipse.x += ellipse.vx;
    ellipse.y += ellipse.vy;
  }
}

function animate() {
  ctx.clearRect(0, 0, width, height);

  updateFloatingShapes();
  updateCursorEllipses();

  for (const dot of dots) {
    let influence = 0;

    if (mouse.active) {
      for (const ellipse of cursorEllipses) {
        influence = Math.max(
          influence,
          getEllipseInfluence(
            dot,
            ellipse.x,
            ellipse.y,
            ellipse.radiusX,
            ellipse.radiusY,
            ellipse.rotation
          )
        );
      }
    }

    for (const shape of floatingShapes) {
      influence = Math.max(
        influence,
        getInfluence(
          dot,
          shape.x,
          shape.y,
          shape.radius
        )
      );
    }

    const targetRadius = influence * maxDotRadius;

    // Smooth easing toward target size
    dot.radius += (targetRadius - dot.radius) * 0.08;

    if (dot.radius > 0.02) {
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0, 0, 0, ${dot.radius / maxDotRadius})`;
      ctx.fill();
    }
  }

  requestAnimationFrame(animate);
}

function setPointerPosition(e) {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
  mouse.active = true;
}

function resetCursorEllipses() {
  for (const ellipse of cursorEllipses) {
    ellipse.x = -9999;
    ellipse.y = -9999;
    ellipse.vx = 0;
    ellipse.vy = 0;
  }
}

function endPointer() {
  mouse.active = false;
  resetCursorEllipses();
}

window.addEventListener("resize", resize);
window.addEventListener("orientationchange", resize);

if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", resize);
}

canvas.addEventListener("pointerdown", (e) => {
  canvas.setPointerCapture(e.pointerId);
  setPointerPosition(e);
});

canvas.addEventListener("pointermove", (e) => {
  setPointerPosition(e);
});

canvas.addEventListener("pointerup", endPointer);
canvas.addEventListener("pointercancel", endPointer);
canvas.addEventListener("pointerleave", endPointer);

resize();
animate();