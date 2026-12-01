// 최적화 실행 (데모): 분야 선택 → 입력지 형식 입력 → 실험 결과 기반 추천 솔버 → 실행 확인
// 실제 계산 엔진은 아직 연결하지 않음. "네"를 누르면 준비 중 페이지로 이동함.
(function () {
  "use strict";

  // ---------------- 입력지 항목 (입력지/예시/*.xlsx 의 Input 시트와 같은 key) ----------------
  var FORMS = {
    cnc: {
      sizeKey: "generator.count",
      sections: [
        ["1. 문제 생성", [
          { key: "generator.count", label: "가공점(홀) 수", unit: "ea", type: "number", value: 50, min: 1, max: 200, step: 1, req: true },
          { key: "generator.layout", label: "홀 배치 형태", type: "select", value: "uniform", options: ["uniform", "clustered", "pattern"] },
          { key: "generator.min_spacing_mm", label: "최소 홀 간격", unit: "mm", type: "number", value: 4, min: 0.1, step: 0.1 },
          { key: "generator.seed", label: "생성 seed", type: "number", value: 0, min: 0, step: 1 }
        ]],
        ["2. 가공 조건", [
          { key: "params.plate_w_mm", label: "판재 폭 (X)", unit: "mm", type: "number", value: 120, min: 1, req: true },
          { key: "params.plate_h_mm", label: "판재 높이 (Y)", unit: "mm", type: "number", value: 80, min: 1, req: true },
          { key: "params.home_x_mm", label: "HOME 위치 X", unit: "mm", type: "number", value: 0 },
          { key: "params.home_y_mm", label: "HOME 위치 Y", unit: "mm", type: "number", value: 0 },
          { key: "params.tool_diameter_mm", label: "공구 직경", unit: "mm", type: "number", value: 4, min: 0.1, step: 0.1, req: true, note: "금지 영역 = 클램프 + 공구 반경" },
          { key: "params.clearance_mm", label: "여유 간격", unit: "mm", type: "number", value: 2, min: 0, step: 0.1 }
        ]],
        ["3. 경로 · 목적", [
          { key: "route.end", label: "종료 위치", type: "select", value: "home", options: ["home", "free"] },
          { key: "objective.metric", label: "목적함수", type: "select", value: "distance", options: ["distance", "time"] },
          { key: "solve.time_limit_s", label: "제한 시간", unit: "s", type: "number", value: 30, min: 1, req: true }
        ]]
      ]
    },
    container: {
      sizeKey: "generator.n_containers",
      sections: [
        ["1. 문제 생성", [
          { key: "generator.n_containers", label: "신규 컨테이너 수", unit: "ea", type: "number", value: 30, min: 1, max: 60, step: 1, req: true },
          { key: "generator.n_rows", label: "열 수 (Rows)", unit: "ea", type: "number", value: 6, min: 1, max: 10, step: 1 },
          { key: "generator.max_tier", label: "최대 적재 단수", unit: "tier", type: "number", value: 5, min: 1, max: 7, step: 1 },
          { key: "generator.ratio_40ft", label: "40ft 비율", type: "number", value: 0.4, min: 0, max: 1, step: 0.05 },
          { key: "generator.reefer_ratio", label: "냉동(reefer) 비율", type: "number", value: 0.05, min: 0, max: 1, step: 0.01 },
          { key: "generator.dg_ratio", label: "위험물(DG) 비율", type: "number", value: 0.1, min: 0, max: 1, step: 0.01 },
          { key: "generator.seed", label: "생성 seed", type: "number", value: 0, min: 0, step: 1 }
        ]],
        ["2. 크레인 · 무게", [
          { key: "params.crane.gantry_loaded_m_s", label: "갠트리 속도 (적재)", unit: "m/s", type: "number", value: 1.5, min: 0.1, step: 0.01, note: "RTG spec" },
          { key: "params.crane.hoist_loaded_m_s", label: "호이스트 속도 (적재)", unit: "m/s", type: "number", value: 0.47, min: 0.01, step: 0.01, note: "RTG spec" },
          { key: "params.weight_rule", label: "무게 규칙", type: "select", value: "heavy_bottom", options: ["heavy_bottom", "heavy_top"] },
          { key: "params.weight_penalty_s", label: "무게 역전 벌점", unit: "s", type: "number", value: 60, min: 0 }
        ]],
        ["3. 제약 조건", [
          { key: "rules.size_match", label: "20ft / 40ft 베이 분리", type: "toggle", value: true, note: "ISO 668" },
          { key: "rules.reefer_rack", label: "냉동은 플러그 스택만", type: "toggle", value: true },
          { key: "rules.dg_segregation", label: "위험물 격리", type: "toggle", value: true, note: "IMDG" },
          { key: "rules.dg_tier_limit", label: "위험물 단수 제한", type: "toggle", value: true },
          { key: "rules.no_floating", label: "부유 적재 금지", type: "toggle", value: true }
        ]],
        ["4. 풀이", [
          { key: "solve.time_limit_s", label: "제한 시간", unit: "s", type: "number", value: 20, min: 1, req: true }
        ]]
      ]
    },
    wafer: {
      sizeKey: "generator.sampling_sites",
      sections: [
        ["1. 웨이퍼", [
          { key: "params.wafer_diameter_mm", label: "웨이퍼 직경", unit: "mm", type: "select", value: "300", options: ["200", "300"], note: "SEMI M1" },
          { key: "params.edge_exclusion_mm", label: "가장자리 제외", unit: "mm", type: "number", value: 3, min: 0, max: 10, step: 0.5 },
          { key: "params.die_w_mm", label: "다이 폭", unit: "mm", type: "number", value: 10, min: 0.1, step: 0.1, req: true },
          { key: "params.die_h_mm", label: "다이 높이", unit: "mm", type: "number", value: 12, min: 0.1, step: 0.1, req: true }
        ]],
        ["2. 측정 지점", [
          { key: "generator.sampling_pattern", label: "샘플링 패턴", type: "select", value: "random", options: ["polar", "grid", "random", "all_good"] },
          { key: "generator.sampling_sites", label: "측정 지점 수", unit: "ea", type: "number", value: 100, min: 1, max: 600, step: 1, req: true },
          { key: "generator.defect_ratio", label: "불량(ink) 다이 비율", type: "number", value: 0.05, min: 0, max: 1, step: 0.01 },
          { key: "generator.seed", label: "생성 seed", type: "number", value: 0, min: 0, step: 1 }
        ]],
        ["3. 스테이지 · 목적", [
          { key: "params.stage_vmax_x_mm_s", label: "최대 속도 X", unit: "mm/s", type: "number", value: 300, min: 1, req: true },
          { key: "params.stage_accel_x_mm_s2", label: "가속도 X", unit: "mm/s²", type: "number", value: 3000, min: 1, req: true },
          { key: "params.settle_s", label: "안정화 시간", unit: "s", type: "number", value: 0.05, min: 0, step: 0.01 },
          { key: "route.end", label: "종료 위치", type: "select", value: "free", options: ["free", "load"] },
          { key: "objective.metric", label: "목적함수", type: "select", value: "stage_time", options: ["stage_time", "distance"] },
          { key: "solve.time_limit_s", label: "제한 시간", unit: "s", type: "number", value: 30, min: 1, req: true }
        ]]
      ]
    }
  };

  // ---------------- 추천 규칙 (워크스테이션 규모 실험: 30 s 제한, CPU 3회 · D-Wave 1회) ----------------
  var DOMAIN_NAME = { cnc: "CNC 드릴링", container: "컨테이너 적재", wafer: "웨이퍼 검사" };
  function recommend(domain, n) {
    if (domain === "container") {
      if (n <= 24) return {
        solver: "CP-SAT", device: "CPU",
        why: ["N ≤ 24에서 CP-SAT이 제한 시간 안에 최적해를 증명함 (실험 3/3회)",
              "작은 규모에서는 정확해법이 가장 확실하고 추가 비용이 없음"],
        alt: "대안: D-Wave Hybrid CQM (N ≥ 30에서 최선)"
      };
      return {
        solver: "D-Wave Hybrid CQM", device: "양자-고전 하이브리드",
        why: ["N = 30 · 40에서 최선값 달성 (격차 0%) — CP-SAT은 30 s 동안 격차 0.16 ~ 0.40%",
              "CPU의 1/3 계산 시간 (10 s vs 30 s)으로 동등 이상의 품질",
              "N ≥ 30부터 CP-SAT이 최적을 증명하지 못함"],
        alt: "대안: CP-SAT (클라우드 사용이 어려울 때, 근소한 격차)"
      };
    }
    if (domain === "cnc") {
      if (n < 200) return {
        solver: "CP-SAT", device: "CPU",
        why: ["N ≤ 150에서 최적해 증명 (실험 3/3회), 경로형 문제에서 가장 우수",
              "D-Wave는 N = 50에서 격차 13%, N = 100에서 74%로 경로형 문제에 불리"],
        alt: "대안: OR-Tools Routing (빠른 근사, 격차 1% 이내)"
      };
      return {
        solver: "OR-Tools Routing", device: "CPU",
        why: ["N ≥ 200에서 CP-SAT의 최적 증명률이 떨어짐 (1/3회)",
              "격차 약 1%의 안정적인 근사해를 제한 시간 안에 제공"],
        alt: "대안: CP-SAT (고성능 PC에서는 N = 200도 격차 0%)"
      };
    }
    if (n < 300) return {
      solver: "CP-SAT", device: "CPU",
      why: ["N ≤ 200에서 최적해 증명 (실험 3/3회)", "N = 300까지 최선값 유지"],
      alt: "대안: OR-Tools Routing (격차 1% 이내)"
    };
    return {
      solver: "OR-Tools Routing", device: "CPU",
      why: ["N = 450에서 최선값 (격차 0%) — CP-SAT은 격차 1.80%",
            "규모가 커져도 제한 시간 안에 안정적으로 근사해 제공"],
      alt: "대안: D-Wave Nonlinear (N = 450 격차 0.38%, 약 16 s)"
    };
  }

  // ---------------- 화면 제어 ----------------
  var state = { domain: null };
  var $ = function (id) { return document.getElementById(id); };
  var steps = ["step-1", "step-2", "step-3"];

  function show(stepIdx) {
    steps.forEach(function (id, i) { $(id).hidden = i !== stepIdx; });
    document.querySelectorAll(".stepper li").forEach(function (li, i) {
      li.classList.toggle("is-done", i < stepIdx);
      li.classList.toggle("is-current", i === stepIdx);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // 1. 분야 선택
  document.querySelectorAll(".domain:not([disabled])").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.querySelectorAll(".domain").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
      btn.setAttribute("aria-pressed", "true");
      state.domain = btn.dataset.domain;
      $("to-step-2").disabled = false;
    });
  });
  $("to-step-2").addEventListener("click", function () {
    if (!state.domain) return;
    buildForm(state.domain);
    show(1);
  });

  // 2. 입력지 형식 폼
  function fieldInput(f) {
    var id = "f-" + f.key.replace(/\./g, "-");
    if (f.type === "select") {
      return '<select id="' + id + '" name="' + f.key + '">' + f.options.map(function (o) {
        return '<option' + (String(o) === String(f.value) ? " selected" : "") + ">" + o + "</option>";
      }).join("") + "</select>";
    }
    if (f.type === "toggle") {
      return '<label class="toggle"><input type="checkbox" id="' + id + '" name="' + f.key + '"' +
        (f.value ? " checked" : "") + '><span>on</span></label>';
    }
    return '<input id="' + id + '" name="' + f.key + '" type="number" value="' + f.value + '"' +
      (f.min !== undefined ? ' min="' + f.min + '"' : "") + (f.max !== undefined ? ' max="' + f.max + '"' : "") +
      ' step="' + (f.step || "any") + '"' + (f.req ? " required" : "") + ">";
  }
  function buildForm(domain) {
    var spec = FORMS[domain];
    $("form-title").textContent = DOMAIN_NAME[domain] + " 입력";
    $("sheet").innerHTML = spec.sections.map(function (sec) {
      return '<section class="sheet__sec"><h3>' + sec[0] + '</h3>' +
        '<div class="sheet__head"><span>Key</span><span>항목</span><span>값</span><span>단위</span><span>비고</span></div>' +
        sec[1].map(function (f) {
          return '<div class="sheet__row' + (f.key === spec.sizeKey ? " is-size" : "") + '">' +
            '<code>' + f.key + '</code>' +
            '<label for="f-' + f.key.replace(/\./g, "-") + '">' + f.label + (f.req ? ' <em>*</em>' : "") + '</label>' +
            '<div class="sheet__val">' + fieldInput(f) + '</div>' +
            '<span class="sheet__unit">' + (f.unit || "-") + '</span>' +
            '<span class="sheet__note">' + (f.note || "") + '</span></div>';
        }).join("") + "</section>";
    }).join("");
  }
  $("back-1").addEventListener("click", function () { show(0); });
  $("sheet-form").addEventListener("submit", function (e) {
    e.preventDefault();
    if (!e.target.reportValidity()) return;
    var spec = FORMS[state.domain];
    var n = Number(e.target.elements[spec.sizeKey].value);
    renderRec(state.domain, n);
    show(2);
  });

  // 3. 추천 + 실행 확인
  function renderRec(domain, n) {
    var r = recommend(domain, n);
    state.rec = r;
    $("rec-domain").textContent = DOMAIN_NAME[domain] + " · N = " + n;
    $("rec-solver").textContent = r.solver;
    $("rec-device").textContent = r.device;
    $("rec-why").innerHTML = r.why.map(function (w) { return "<li>" + w + "</li>"; }).join("");
    $("rec-alt").textContent = r.alt;
    $("confirm-solver").textContent = r.solver;
  }
  $("back-2").addEventListener("click", function () { show(1); });

  var modal = $("confirm");
  $("run").addEventListener("click", function () { modal.hidden = false; $("confirm-yes").focus(); });
  $("confirm-no").addEventListener("click", function () {
    modal.hidden = true;
    var t = $("toast");
    t.hidden = false;
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.hidden = true; }, 2200);
  });
  $("confirm-yes").addEventListener("click", function () {
    location.href = "construction.html?p=run";
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !modal.hidden) $("confirm-no").click();
  });
})();
