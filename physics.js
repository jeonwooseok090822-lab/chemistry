/* ==========================================================================
   StoichioLab Physics Engine: 2D Elastic Particle Collision & Reaction Engine
   ========================================================================== */

class Particle {
    constructor(x, y, vx, vy, type, state = 'reactant') {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.type = type; // 'A', 'B', 'AB', 'A2B', 등 화학종 식별자
        this.state = state; // 'reactant' (반응물) 또는 'product' (생성물)
        this.radius = this.getRadius(type);
        this.color = this.getColor(type);
        this.mass = this.radius * 2; // 물리 충돌용 질량 비례
    }

    getRadius(type) {
        switch (type) {
            case 'H': return 6;
            case 'O': return 10;
            case 'H2O': return 14;
            case 'N': return 10;
            case 'H3': return 8; // 중간 형태 혹은 가공
            case 'NH3': return 15;
            case 'C': return 12;
            case 'CO2': return 16;
            default: return 10;
        }
    }

    getColor(type) {
        switch (type) {
            case 'H': return '#00f2fe';    // Neon Blue
            case 'O': return '#ff007f';    // Neon Pink
            case 'H2O': return '#00ea6f';  // Safe Neon Green
            case 'N': return '#f39c12';    // Cyber Orange
            case 'NH3': return '#9b59b6';  // Amethyst Purple
            case 'C': return '#95a5a6';    // Silver Carbon
            case 'CO2': return '#1abc9c';  // Turquoise CO2
            default: return '#ffffff';
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        
        // 반응물과 생성물 비주얼 글로우 차별화
        if (this.state === 'product') {
            ctx.shadowBlur = 12;
            ctx.shadowColor = this.color;
        } else {
            ctx.shadowBlur = 4;
            ctx.shadowColor = this.color;
        }
        
        ctx.fill();
        ctx.restore();
    }

    update(width, height, speedMultiplier) {
        this.x += this.vx * speedMultiplier;
        this.y += this.vy * speedMultiplier;

        // 벽 충돌 처리 (반발계수 1)
        if (this.x - this.radius < 0) {
            this.x = this.radius;
            this.vx = -this.vx;
        } else if (this.x + this.radius > width) {
            this.x = width - this.radius;
            this.vx = -this.vx;
        }

        if (this.y - this.radius < 0) {
            this.y = this.radius;
            this.vy = -this.vy;
        } else if (this.y + this.radius > height) {
            this.y = height - this.radius;
            this.vy = -this.vy;
        }
    }
}

class ChemistryPhysicsChamber {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.particles = [];
        this.speedMultiplier = 1.0;
        this.active = false;
        
        // 캔버스 사이즈 조정 함수
        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        const rect = this.canvas.parentElement.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height || 400;
    }

    setSpeed(speed) {
        this.speedMultiplier = speed;
    }

    // 초기 기체 분자 무작위 분사
    injectReactants(typeA, countA, typeB, countB) {
        this.particles = [];
        const w = this.canvas.width;
        const h = this.canvas.height;

        const addParticles = (type, count) => {
            for (let i = 0; i < count; i++) {
                const radius = 10; // 임시 반지름 안전 마진
                const x = radius + Math.random() * (w - radius * 2);
                const y = radius + Math.random() * (h - radius * 2);
                const angle = Math.random() * Math.PI * 2;
                const speed = 1.5 + Math.random() * 1.5;
                const vx = Math.cos(angle) * speed;
                const vy = Math.sin(angle) * speed;
                this.particles.push(new Particle(x, y, vx, vy, type, 'reactant'));
            }
        };

        addParticles(typeA, countA);
        addParticles(typeB, countB);
    }

    clear() {
        this.particles = [];
        this.active = false;
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    start() {
        this.active = true;
    }

    stop() {
        this.active = false;
    }

    // 물리 루프 및 화학 반응 분석 로직
    updateAndRender(onReactionOccur) {
        if (!this.active) return;

        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // 1. 모든 입자 위치 업데이트 및 벽 충돌
        this.particles.forEach(p => p.update(this.canvas.width, this.canvas.height, this.speedMultiplier));

        // 2. 입자 간 물리 탄성 충돌
        for (let i = 0; i < this.particles.length; i++) {
            for (let j = i + 1; j < this.particles.length; j++) {
                const p1 = this.particles[i];
                const p2 = this.particles[j];

                const dx = p2.x - p1.x;
                const dy = p2.y - p1.y;
                const dist = Math.hypot(dx, dy);
                const minDist = p1.radius + p2.radius;

                if (dist < minDist) {
                    // 탄성 충돌 물리 처리
                    const angle = Math.atan2(dy, dx);
                    const sin = Math.sin(angle);
                    const cos = Math.cos(angle);

                    // 회전 속도
                    const vx1 = p1.vx * cos + p1.vy * sin;
                    const vy1 = p1.vy * cos - p1.vx * sin;
                    const vx2 = p2.vx * cos + p2.vy * sin;
                    const vy2 = p2.vy * cos - p2.vx * sin;

                    // 충돌 후 속도 계산 (1D 탄성 충돌 공식)
                    const vx1Final = ((p1.mass - p2.mass) * vx1 + 2 * p2.mass * vx2) / (p1.mass + p2.mass);
                    const vx2Final = ((p2.mass - p1.mass) * vx2 + 2 * p1.mass * vx1) / (p1.mass + p2.mass);

                    // 속도 재배치
                    p1.vx = vx1Final * cos - vy1 * sin;
                    p1.vy = vy1 * cos + vx1Final * sin;
                    p2.vx = vx2Final * cos - vy2 * sin;
                    p2.vy = vy2 * cos + vx2Final * sin;

                    // 겹침 현상 극복
                    const overlap = minDist - dist;
                    p1.x -= Math.cos(angle) * (overlap / 2);
                    p1.y -= Math.sin(angle) * (overlap / 2);
                    p2.x += Math.cos(angle) * (overlap / 2);
                    p2.y += Math.sin(angle) * (overlap / 2);

                    // 화학 반응 트리거 조건 검사
                    if (p1.state === 'reactant' && p2.state === 'reactant') {
                        onReactionOccur(p1, p2, this.particles);
                    }
                }
            }
        }

        // 3. 입자 그리기
        this.particles.forEach(p => p.draw(this.ctx));
    }
}

// 글로벌 등록
window.ChemistryPhysicsChamber = ChemistryPhysicsChamber;
window.Particle = Particle;
