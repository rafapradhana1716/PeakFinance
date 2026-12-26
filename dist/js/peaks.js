// Draw the landscape once per size. Motion is handled by CSS.
for (const canvas of document.querySelectorAll('.peaks')) {
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;
    const observer = new ResizeObserver(() => {
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;
        if (!width || !height) return;
        const scale = Math.min(devicePixelRatio, 2);
        canvas.width = width * scale;
        canvas.height = height * scale;
        ctx.scale(scale, scale);
        let seed = 119;
        function random() {
            seed = (seed * 16807) % 2147483647;
            return seed / 2147483647;
        }
        const x = width * (width < height ? .64 : .76);
        const y = height * .43;
        const radius = Math.min(width * .135, height * .172);
        const sky = ctx.createRadialGradient(x, y, 0, x, y, Math.max(width, height) * .68);
        ['#ffdb9a', '#61cbb8', '#235b69', '#122c41', '#091321'].forEach((color, i) => {
            sky.addColorStop([0, .21, .42, .67, 1][i], color);
        });
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, width, height);
        for (let i = 0; i < width / 4; i++) {
            ctx.fillStyle = 'rgba(235,255,255,' + random() * .62 + ')';
            ctx.fillRect(random() * width, random() * height * .52, 1.3, 1.3);
        }
        ctx.fillStyle = '#fff2c8';
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
        function ridge(left, start, right, end, roughness) {
            if (right - left < 2) {
                ctx.lineTo(right, end);
                return;
            }
            const mid = (left + right) / 2;
            const altitude = (start + end) / 2 + (random() - .5) * roughness;
            ridge(left, start, mid, altitude, roughness * .57);
            ridge(mid, altitude, right, end, roughness * .57);
        }
        const layers = [
            ['#3d8e92', [.45,.54,.49,.33,.52,.4,.55,.47,.36,.52,.38]],
            ['#256574', [.47,.36,.53,.56,.41,.57,.38,.54,.58,.49,.4]],
            ['#164455', [.51,.62,.52,.69,.59,.49,.6,.68,.56,.4,.53]],
            ['#102e41', [.55,.53,.62,.75,.71,.63,.74,.79,.65,.58,.48]],
            ['#091a2a', [.57,.7,.74,.8,.79,.85,.91,.82,.8,.74,.67]]
        ];
        for (const [color, points] of layers) {
            ctx.beginPath();
            ctx.moveTo(0, height);
            ctx.lineTo(0, points[0] * height);
            for (let i = 1; i < points.length; i++) {
                ridge((i - 1) * width / 10, points[i - 1] * height, i * width / 10, points[i] * height, height * .093);
            }
            ctx.lineTo(width, height);
            const haze = ctx.createLinearGradient(0, Math.min(...points) * height, 0, height);
            haze.addColorStop(0, color);
            haze.addColorStop(1, color === '#091a2a' ? '#070f1c' : '#77c3bc');
            ctx.fillStyle = haze;
            ctx.fill();
        }
    });
    observer.observe(canvas);
}
