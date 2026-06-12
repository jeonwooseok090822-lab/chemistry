/* ==========================================================================
   StoichioLab App Logic: Level Database, UI Bindings, Real-Time Charting
   ========================================================================== */

// 1. 스테이지 레벨 정의 데이터베이스
const STAGES = [
    {
        id: 'water',
        badge: 'Stage 1',
        title: '물의 합성 반응',
        formula: '2H₂ + O₂ → 2H₂O',
        objective: '남는 반응물 없이 완벽한 비율로 물 분자(H₂O) 6개를 합성하세요!',
        reactantA: { type: 'H', name: '수소 원자 (H)', coef: 2, default: 0 },
        reactantB: { type: 'O', name: '산소 원자 (O)', coef: 1, default: 0 },
        productType: 'H2O',
        targetProductCount: 6,
        // 물은 수소2, 산소1이 반응하여 물1을 형성함
        checkReaction: (p1, p2, particles) => {
            if ((p1.type === 'H' && p2.type === 'O') || (p1.type === 'O' && p2.type === 'H')) {
                const hParticle = p1.type === 'H' ? p1 : p2;
                const oParticle = p1.type === 'O' ? p1 : p2;

                // 근처에 다른 H 원자가 있는지 탐색
                const secondHIndex = particles.findIndex(p => p !== hParticle && p !== oParticle && p.type === 'H' && p.state === 'reactant');
                if (secondHIndex !== -1) {
                    const secondH = particles[secondHIndex];
                    
                    // 반응 처리: 합체
                    oParticle.type = 'H2O';
                    oParticle.state = 'product';
                    oParticle.radius = oParticle.getRadius('H2O');
                    oParticle.color = oParticle.getColor('H2O');
                    oParticle.mass = oParticle.radius * 2;

                    // 참여한 H 입자 소멸 처리
                    particles.splice(particles.indexOf(hParticle), 1);
                    particles.splice(particles.indexOf(secondH), 1);
                    return true;
                }
            }
            return false;
        }
    },
    {
        id: 'ammonia',
        badge: 'Stage 2',
        title: '암모니아 합성 반응',
        formula: 'N₂ + 3H₂ → 2NH₃',
        objective: '남는 반응물 없이 질소 원자(N)와 수소 원자(H)를 배합하여 암모니아(NH₃) 4개를 합성하세요!',
        reactantA: { type: 'N', name: '질소 원자 (N)', coef: 1, default: 0 },
        reactantB: { type: 'H', name: '수소 원자 (H)', coef: 3, default: 0 },
        productType: 'NH3',
        targetProductCount: 4,
        checkReaction: (p1, p2, particles) => {
            if ((p1.type === 'N' && p2.type === 'H') || (p1.type === 'H' && p2.type === 'N')) {
                const nParticle = p1.type === 'N' ? p1 : p2;
                const hParticle1 = p1.type === 'H' ? p1 : p2;

                // N 1개당 H 3개가 결합하므로 2개의 H 원자를 추가 검색
                const hReactants = particles.filter(p => p !== nParticle && p !== hParticle1 && p.type === 'H' && p.state === 'reactant');
                if (hReactants.length >= 2) {
                    const hParticle2 = hReactants[0];
                    const hParticle3 = hReactants[1];

                    // 반응 처리
                    nParticle.type = 'NH3';
                    nParticle.state = 'product';
                    nParticle.radius = nParticle.getRadius('NH3');
                    nParticle.color = nParticle.getColor('NH3');
                    nParticle.mass = nParticle.radius * 2;

                    // H 입자 삭제
                    particles.splice(particles.indexOf(hParticle1), 1);
                    particles.splice(particles.indexOf(hParticle2), 1);
                    particles.splice(particles.indexOf(hParticle3), 1);
                    return true;
                }
            }
            return false;
        }
    },
    {
        id: 'co2',
        badge: 'Stage 3',
        title: '이산화탄소 생성 반응',
        formula: 'C + O₂ → CO₂',
        objective: '남는 원소 없이 탄소 원자(C)와 산소 원자(O)를 완벽히 반응시켜 이산화탄소(CO₂) 6개를 만드세요!',
        reactantA: { type: 'C', name: '탄소 원자 (C)', coef: 1, default: 0 },
        reactantB: { type: 'O', name: '산소 원자 (O)', coef: 2, default: 0 },
        productType: 'CO2',
        targetProductCount: 6,
        checkReaction: (p1, p2, particles) => {
            if ((p1.type === 'C' && p2.type === 'O') || (p1.type === 'O' && p2.type === 'C')) {
                const cParticle = p1.type === 'C' ? p1 : p2;
                const oParticle1 = p1.type === 'O' ? p1 : p2;

                // C 1개당 O 2개가 결합
                const oReactants = particles.filter(p => p !== cParticle && p !== oParticle1 && p.type === 'O' && p.state === 'reactant');
                if (oReactants.length >= 1) {
                    const oParticle2 = oReactants[0];

                    // 반응 처리
                    cParticle.type = 'CO2';
                    cParticle.state = 'product';
                    cParticle.radius = cParticle.getRadius('CO2');
                    cParticle.color = cParticle.getColor('CO2');
                    cParticle.mass = cParticle.radius * 2;

                    // O 입자 소멸
                    particles.splice(particles.indexOf(oParticle1), 1);
                    particles.splice(particles.indexOf(oParticle2), 1);
                    return true;
                }
            }
            return false;
        }
    }
];

class StoichioLabApp {
    constructor() {
        this.currentStageIndex = 0;
        this.chamber = new ChemistryPhysicsChamber('physicsCanvas');
        
        // 차트 그리기용 설정
        this.chartCanvas = document.getElementById('chartCanvas');
        this.chartCtx = this.chartCanvas.getContext('2d');
        this.historyData = []; // [{time, countA, countB, countProd}]
        this.timeStep = 0;

        // UI 요소 캐싱
        this.stageSelect = document.getElementById('stageSelect');
        this.stageBadge = document.getElementById('stageBadge');
        this.stageTitle = document.getElementById('stageTitle');
        this.reactionFormula = document.getElementById('reactionFormula');
        this.stageObjective = document.getElementById('stageObjective');
        
        this.reactantAName = document.getElementById('reactantAName');
        this.reactantBName = document.getElementById('reactantBName');
        this.reactantASlider = document.getElementById('reactantASlider');
        this.reactantBSlider = document.getElementById('reactantBSlider');
        this.reactantAVal = document.getElementById('reactantAVal');
        this.reactantBVal = document.getElementById('reactantBVal');
        this.coefA = document.getElementById('coefA');
        this.coefB = document.getElementById('coefB');
        
        this.tempSlider = document.getElementById('tempSlider');
        this.tempVal = document.getElementById('tempVal');
        
        this.btnStart = document.getElementById('btnStart');
        this.btnReset = document.getElementById('btnReset');
        this.canvasOverlay = document.getElementById('canvasOverlay');
        this.chamberStatus = document.getElementById('chamberStatus');
        
        this.reactionProgress = document.getElementById('reactionProgress');
        this.progressText = document.getElementById('progressText');
        this.limitingReactantTxt = document.getElementById('limitingReactantTxt');
        this.productMoleTxt = document.getElementById('productMoleTxt');
        
        this.clearModal = document.getElementById('clearModal');
        this.btnNextStage = document.getElementById('btnNextStage');

        // 초기화 실행
        this.initEventListeners();
        this.populateStageSelector();
        this.loadStage(0);
        this.resizeChartCanvas();

        // 윈도우 크기 변화 시 그래프 크기도 리사이즈
        window.addEventListener('resize', () => this.resizeChartCanvas());

        // 게임 루프 실행
        this.tick();
    }

    // 2. 이벤트 바인딩
    initEventListeners() {
        this.stageSelect.addEventListener('change', (e) => {
            this.loadStage(parseInt(e.target.value));
        });

        const updateValDisplays = () => {
            this.reactantAVal.textContent = this.reactantASlider.value;
            this.reactantBVal.textContent = this.reactantBSlider.value;
            this.updateLimitingReactantPredict();
        };

        this.reactantASlider.addEventListener('input', updateValDisplays);
        this.reactantBSlider.addEventListener('input', updateValDisplays);

        this.tempSlider.addEventListener('input', (e) => {
            const speed = parseFloat(e.target.value);
            this.tempVal.textContent = speed.toFixed(1) + 'x';
            this.chamber.setSpeed(speed);
        });

        this.btnStart.addEventListener('click', () => this.startExperiment());
        this.btnReset.addEventListener('click', () => this.resetExperiment());
        this.btnNextStage.addEventListener('click', () => this.nextStage());
    }

    // 3. 셀렉트 박스 세팅
    populateStageSelector() {
        this.stageSelect.innerHTML = '';
        STAGES.forEach((stage, idx) => {
            const opt = document.createElement('option');
            opt.value = idx;
            opt.textContent = `${stage.badge}: ${stage.title}`;
            this.stageSelect.appendChild(opt);
        });
    }

    // 4. 특정 스테이지 로드
    loadStage(index) {
        this.currentStageIndex = index;
        const stage = STAGES[index];

        this.resetExperiment();

        // UI 텍스트 업데이트
        this.stageBadge.textContent = stage.badge;
        this.stageTitle.textContent = stage.title;
        this.reactionFormula.textContent = stage.formula;
        this.stageObjective.textContent = stage.objective;
        
        this.reactantAName.textContent = stage.reactantA.name;
        this.reactantBName.textContent = stage.reactantB.name;
        
        this.coefA.textContent = stage.reactantA.coef;
        this.coefB.textContent = stage.reactantB.coef;

        // 슬라이더 한도 및 기본 계수 설정
        this.reactantASlider.value = 0;
        this.reactantBSlider.value = 0;
        this.reactantAVal.textContent = '0';
        this.reactantBVal.textContent = '0';

        this.productMoleTxt.textContent = `0 / ${stage.targetProductCount}`;
        this.updateLimitingReactantPredict();
    }

    // 5. 한계 반응물 계산 및 텍스트 갱신
    updateLimitingReactantPredict() {
        const stage = STAGES[this.currentStageIndex];
        const valA = parseInt(this.reactantASlider.value);
        const valB = parseInt(this.reactantBSlider.value);

        if (valA === 0 && valB === 0) {
            this.limitingReactantTxt.textContent = '-';
            this.limitingReactantTxt.className = 'stat-value text-warning';
            return;
        }

        // 반응 비율 계산
        const ratioA = valA / stage.reactantA.coef;
        const ratioB = valB / stage.reactantB.coef;

        if (ratioA < ratioB) {
            this.limitingReactantTxt.textContent = stage.reactantA.name.split(' ')[0];
            this.limitingReactantTxt.className = 'stat-value text-warning';
        } else if (ratioB < ratioA) {
            this.limitingReactantTxt.textContent = stage.reactantB.name.split(' ')[0];
            this.limitingReactantTxt.className = 'stat-value text-warning';
        } else {
            this.limitingReactantTxt.textContent = '없음 (이상적 배합 비율)';
            this.limitingReactantTxt.className = 'stat-value text-success';
        }
    }

    // 6. 실험 시작
    startExperiment() {
        const stage = STAGES[this.currentStageIndex];
        const countA = parseInt(this.reactantASlider.value);
        const countB = parseInt(this.reactantBSlider.value);

        if (countA === 0 && countB === 0) {
            alert('화학 원소를 최소 1개 이상 주입해주세요!');
            return;
        }

        this.canvasOverlay.style.opacity = '0';
        setTimeout(() => {
            this.canvasOverlay.style.display = 'none';
        }, 500);

        // 물리 챔버에 입자 스폰 및 속도 활성화
        this.chamber.injectReactants(stage.reactantA.type, countA, stage.reactantB.type, countB);
        this.chamber.start();
        
        this.chamberStatus.textContent = 'REACTION ACTIVE';
        this.btnStart.disabled = true;
        this.reactantASlider.disabled = true;
        this.reactantBSlider.disabled = true;

        // 차트용 초기 통계 수집
        this.historyData = [];
        this.timeStep = 0;
        this.recordStats();
    }

    // 7. 실험 초기화
    resetExperiment() {
        this.chamber.clear();
        this.canvasOverlay.style.display = 'flex';
        this.canvasOverlay.style.opacity = '1';
        this.chamberStatus.textContent = 'STANDBY';
        
        this.btnStart.disabled = false;
        this.reactantASlider.disabled = false;
        this.reactantBSlider.disabled = false;

        this.reactionProgress.style.width = '0%';
        this.progressText.textContent = '0%';
        
        const stage = STAGES[this.currentStageIndex];
        this.productMoleTxt.textContent = `0 / ${stage.targetProductCount}`;
        
        this.historyData = [];
        this.drawChart();
        this.updateLimitingReactantPredict();
    }

    // 8. 통계 수집
    recordStats() {
        const stage = STAGES[this.currentStageIndex];
        const countA = this.chamber.particles.filter(p => p.type === stage.reactantA.type && p.state === 'reactant').length;
        const countB = this.chamber.particles.filter(p => p.type === stage.reactantB.type && p.state === 'reactant').length;
        const countProd = this.chamber.particles.filter(p => p.type === stage.productType && p.state === 'product').length;

        this.historyData.push({
            time: this.timeStep++,
            countA: countA,
            countB: countB,
            countProd: countProd
        });

        // 그래프 갱신
        this.drawChart();

        // 진행률 업데이트
        const progress = Math.min(100, (countProd / stage.targetProductCount) * 100);
        this.reactionProgress.style.width = `${progress}%`;
        this.progressText.textContent = `${Math.round(progress)}%`;
        this.productMoleTxt.textContent = `${countProd} / ${stage.targetProductCount}`;

        // 성공 여부 판정 로직 (생성물이 목표치에 도달하고 남은 기체 원자가 전혀 없을 때)
        if (countProd === stage.targetProductCount && countA === 0 && countB === 0) {
            this.handleStageClear();
        }
    }

    // 9. 미션 클리어 성공 제어
    handleStageClear() {
        this.chamber.stop();
        this.chamberStatus.textContent = 'SUCCESS';
        
        setTimeout(() => {
            this.clearModal.classList.add('active');
        }, 1000);
    }

    // 10. 다음 스테이지 전환
    nextStage() {
        this.clearModal.classList.remove('active');
        const nextIdx = (this.currentStageIndex + 1) % STAGES.length;
        this.stageSelect.value = nextIdx;
        this.loadStage(nextIdx);
    }

    // 11. 차트 캔버스 사이즈 조정
    resizeChartCanvas() {
        const rect = this.chartCanvas.parentElement.getBoundingClientRect();
        this.chartCanvas.width = rect.width;
        this.chartCanvas.height = rect.height || 200;
        this.drawChart();
    }

    // 12. 실시간 차트 수동 드로잉 (하이테크 네온 라인 스타일)
    drawChart() {
        const w = this.chartCanvas.width;
        const h = this.chartCanvas.height;
        const ctx = this.chartCtx;

        ctx.clearRect(0, 0, w, h);

        // 가이드선 (격자)
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.lineWidth = 1;
        for (let i = 1; i < 5; i++) {
            const y = h * (i / 5);
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
        }

        if (this.historyData.length === 0) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
            ctx.font = '12px var(--font-primary)';
            ctx.textAlign = 'center';
            ctx.fillText('실험을 시작하면 분석 데이터가 이곳에 표시됩니다.', w / 2, h / 2);
            return;
        }

        // 최대 몰(Mole) 수 찾기 (스케일 조정용)
        const maxVal = Math.max(
            ...this.historyData.map(d => Math.max(d.countA, d.countB, d.countProd)),
            10
        );

        const getX = (index) => (index / (this.historyData.length - 1 || 1)) * (w - 40) + 20;
        const getY = (value) => h - (value / maxVal) * (h - 40) - 20;

        const drawLine = (dataKey, color, label) => {
            ctx.beginPath();
            ctx.strokeStyle = color;
            ctx.lineWidth = 3;
            ctx.shadowBlur = 8;
            ctx.shadowColor = color;

            this.historyData.forEach((d, idx) => {
                const x = getX(idx);
                const y = getY(d[dataKey]);
                if (idx === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            });
            ctx.stroke();
            ctx.shadowBlur = 0; // 리셋

            // 범례 표시 (오른쪽 상단)
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(w - 180 + (label === 'H2O' || label === 'NH3' || label === 'CO2' ? 120 : label === 'O' || label === 'H' ? 60 : 0), 15, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
            ctx.font = '11px var(--font-primary)';
            ctx.fillText(label, w - 170 + (label === 'H2O' || label === 'NH3' || label === 'CO2' ? 120 : label === 'O' || label === 'H' ? 60 : 0), 18);
        };

        const stage = STAGES[this.currentStageIndex];
        drawLine('countA', '#00f2fe', stage.reactantA.type);
        drawLine('countB', '#ff007f', stage.reactantB.type);
        drawLine('countProd', '#00ea6f', stage.productType);
    }

    // 13. 게임 메인 루프 업데이트 프레임
    tick() {
        // 물리 챔버 루프 업데이트
        this.chamber.updateAndRender((p1, p2, particles) => {
            const stage = STAGES[this.currentStageIndex];
            const reacted = stage.checkReaction(p1, p2, particles);
            if (reacted) {
                // 실시간 통계 업데이트 기록
                this.recordStats();
            }
        });

        // 1초(약 60프레임) 간격으로 자연 분석 갱신 보조 (만약 변동이 없더라도 실시간 가독성을 위해)
        if (this.chamber.active && Math.random() < 0.02) {
            this.recordStats();
        }

        requestAnimationFrame(() => this.tick());
    }
}

// 앱 실행
document.addEventListener('DOMContentLoaded', () => {
    window.app = new StoichioLabApp();
});
