// Міні-карта маршруту на Canvas: пункти з'єднані лінією в порядку відвідування
const MAP_COLORS = { bg: '#e4f3f7', line: '#0e6f6b', point: '#b8400e', text: '#1e2a32' };
const MAP_PADDING = 56;
const SEGMENT_MS = 700;

let mapFrameId = null;

// у даних немає координат, тому висоту точки беремо зі стабільного хешу назви міста
function cityHash(name) {
    let hash = 0;
    for (const char of name) {
        hash = (hash * 31 + char.charCodeAt(0)) % 1000;
    }
    return hash / 1000;
}

function getPoints(stops, width, height) {
    const stepX = stops.length > 1 ? (width - 2 * MAP_PADDING) / (stops.length - 1) : 0;
    const freeHeight = height - 2 * MAP_PADDING;

    return stops.map((stop, i) => ({
        x: stops.length > 1 ? MAP_PADDING + i * stepX : width / 2,
        y: MAP_PADDING + cityHash(stop.city) * freeHeight,
        label: stop.city
    }));
}

// малює один кадр; progress — скільки відрізків лінії вже пройдено (дробове число)
function drawRoute(ctx, canvas, stops, progress) {
    const { width, height } = canvas;

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = MAP_COLORS.bg;
    ctx.fillRect(0, 0, width, height);

    if (stops.length === 0) {
        ctx.save();
        ctx.fillStyle = MAP_COLORS.text;
        ctx.font = '16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Додайте пункти маршруту, і тут з’явиться схема', width / 2, height / 2);
        ctx.restore();
        return;
    }

    const points = getPoints(stops, width, height);
    const reached = Math.floor(progress);

    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i <= reached; i++) {
        ctx.lineTo(points[i].x, points[i].y);
    }
    if (reached < points.length - 1) {
        const from = points[reached];
        const to = points[reached + 1];
        const part = progress - reached;
        ctx.lineTo(from.x + (to.x - from.x) * part, from.y + (to.y - from.y) * part);
    }
    ctx.strokeStyle = MAP_COLORS.line;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();

    for (let i = 0; i <= reached; i++) {
        const { x, y, label } = points[i];

        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, 12, 0, Math.PI * 2);
        ctx.fillStyle = MAP_COLORS.point;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(i + 1, x, y);

        // підписи через один вгору/вниз, щоб сусідні міста менше перекривались
        ctx.fillStyle = MAP_COLORS.text;
        ctx.font = '14px sans-serif';
        ctx.fillText(label, x, i % 2 === 0 ? y + 28 : y - 28);
        ctx.restore();
    }
}

function stopRouteAnimation() {
    if (mapFrameId !== null) {
        cancelAnimationFrame(mapFrameId);
        mapFrameId = null;
    }
}

function startRouteAnimation(canvas, stops) {
    stopRouteAnimation();

    const ctx = canvas.getContext('2d');
    const segments = Math.max(stops.length - 1, 0);
    let startTime = null;

    function frame(time) {
        if (startTime === null) {
            startTime = time;
        }

        const progress = Math.min((time - startTime) / SEGMENT_MS, segments);
        drawRoute(ctx, canvas, stops, progress);

        // після останнього відрізка новий кадр не замовляємо — цикл зупиняється сам
        if (progress < segments) {
            mapFrameId = requestAnimationFrame(frame);
        } else {
            mapFrameId = null;
        }
    }

    mapFrameId = requestAnimationFrame(frame);
}

function showFullRoute(canvas, stops) {
    stopRouteAnimation();
    drawRoute(canvas.getContext('2d'), canvas, stops, Math.max(stops.length - 1, 0));
}