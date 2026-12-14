const STORAGE_KEY = "masstrack_v1_data";

const DAYS_FR = [
  { id: 1, name: "Lundi" },
  { id: 2, name: "Mardi" },
  { id: 3, name: "Mercredi" },
  { id: 4, name: "Jeudi" },
  { id: 5, name: "Vendredi" },
  { id: 6, name: "Samedi" },
  { id: 0, name: "Dimanche" }
];

const DEFAULT_DATA = {
  startWeight: 69.0,
  goalWeight: 72.0,
  weights: [
    { date: "2026-11-30", kg: 69.0 },
    { date: "2026-12-05", kg: 70.1 }
  ],
  dailyLogs: {},
  drafts: {},
  schedule: {
    1: "PUSH",
    2: "REPOS",
    3: "PULL",
    4: "REPOS",
    5: "LEGS",
    6: "REPOS",
    0: "REPOS"
  },
  templates: {
    "PUSH": [
      { id: "dev_assis", name: "Développé assis", minReps: 8, maxReps: 12, stepKg: 2.5, dropSet: false },
      { id: "elev_lat", name: "Élévations latérales", minReps: 12, maxReps: 18, stepKg: 2.5, dropSet: false },
      { id: "dev_incline", name: "Développé incliné", minReps: 8, maxReps: 12, stepKg: 2.5, dropSet: false },
      { id: "ext_triceps", name: "Extension triceps poulie", minReps: 8, maxReps: 12, stepKg: 2.5, dropSet: false }
    ],
    "PULL": [
      { id: "tirage_vert", name: "Tirage vertical", minReps: 8, maxReps: 12, stepKg: 4, dropSet: false },
      { id: "tirage_horiz", name: "Tirage horizontal", minReps: 8, maxReps: 12, stepKg: 4, dropSet: false },
      { id: "curl_biceps", name: "Curl biceps", minReps: 10, maxReps: 16, stepKg: 2.5, dropSet: false },
      { id: "curl_avant_bras", name: "Curl avant-bras poulie", minReps: 8, maxReps: 15, stepKg: 2.5, dropSet: false }
    ],
    "LEGS": [
      { id: "presse_inc", name: "Presse inclinée", minReps: 8, maxReps: 12, stepKg: 10, dropSet: false },
      { id: "leg_ext", name: "Extension de jambe", minReps: 8, maxReps: 12, stepKg: 4, dropSet: false },
      { id: "adducteurs", name: "Adducteurs", minReps: 8, maxReps: 12, stepKg: 5, dropSet: false },
      { id: "mollets", name: "Mollets", minReps: 10, maxReps: 15, stepKg: 5, dropSet: false }
    ],
    "FULL BODY": [
      { id: "presse_inc", name: "Presse inclinée", minReps: 8, maxReps: 12, stepKg: 10, dropSet: false },
      { id: "dev_assis", name: "Développé assis", minReps: 8, maxReps: 12, stepKg: 2.5, dropSet: false },
      { id: "tirage_vert", name: "Tirage vertical", minReps: 8, maxReps: 12, stepKg: 4, dropSet: false }
    ],
    "UPPER": [
      { id: "dev_assis", name: "Développé assis", minReps: 8, maxReps: 12, stepKg: 2.5, dropSet: false },
      { id: "tirage_horiz", name: "Tirage horizontal", minReps: 8, maxReps: 12, stepKg: 4, dropSet: false },
      { id: "elev_lat", name: "Élévations latérales", minReps: 12, maxReps: 18, stepKg: 2.5, dropSet: false }
    ],
    "LOWER": [
      { id: "presse_inc", name: "Presse inclinée", minReps: 8, maxReps: 12, stepKg: 10, dropSet: false },
      { id: "leg_ext", name: "Extension de jambe", minReps: 8, maxReps: 12, stepKg: 4, dropSet: false },
      { id: "mollets", name: "Mollets", minReps: 10, maxReps: 15, stepKg: 5, dropSet: false }
    ]
  },
  templateOrder: ["PUSH", "PULL", "LEGS", "FULL BODY", "UPPER", "LOWER"],
  exerciseHistory: {
    "tirage_vert": [{ date: "2026-12-03", sets: 3, reps: 8, weight: 67, note: "" }],
    "tirage_horiz": [{ date: "2026-12-03", sets: 3, reps: 9, weight: 77, note: "" }],
    "curl_biceps": [{ date: "2026-12-03", sets: 3, reps: 16, weight: 15, note: "" }],
    "curl_avant_bras": [{ date: "2026-12-03", sets: 3, reps: 8, weight: 28, note: "" }],
    "presse_inc": [{ date: "2026-12-04", sets: 3, reps: 12, weight: 150, note: "+2 reps dernière série" }],
    "leg_ext": [{ date: "2026-12-04", sets: 3, reps: 12, weight: 91, note: "" }],
    "adducteurs": [{ date: "2026-12-04", sets: 3, reps: 12, weight: 72.5, note: "" }],
    "mollets": [{ date: "2026-12-04", sets: 3, reps: 12, weight: 70, note: "" }]
  }
};

let state = loadState();
let editingTemplateName = null;
let editingTemplateExos = [];
let forceShowWeightInput = false;
let pendingConfirmAction = null;
let selectedDayOffset = 0; // 0 = Aujourd'hui, -1 = Hier, -2 = Avant-hier (fenêtre 48h)

// ==================== HELPERS & DOUBLE PROGRESSION ====================
function getTargetDateObj(offset = selectedDayOffset) {
  const safeOffset = Math.max(-2, Math.min(0, offset));
  const d = new Date();
  d.setDate(d.getDate() + safeOffset);
  return d;
}

function getAllowedEditableDates() {
  return [0, -1, -2].map(off => getLocalDateStr(getTargetDateObj(off)));
}

function isDateWithin48h(isoDate) {
  return getAllowedEditableDates().includes(isoDate);
}

function normalizeExoConfig(exo) {
  const isHighRep = /elev|lateral|curl|mollet|abdo/i.test(exo.name || exo.id);
  return {
    id: exo.id,
    name: exo.name,
    enabled: exo.enabled !== false,
    dropSet: Boolean(exo.dropSet),
    minReps: Number.isFinite(Number(exo.minReps)) && Number(exo.minReps) > 0 ? Number(exo.minReps) : (isHighRep ? 12 : 8),
    maxReps: Number.isFinite(Number(exo.maxReps)) && Number(exo.maxReps) > 0 ? Number(exo.maxReps) : (isHighRep ? 18 : 12),
    stepKg: Number.isFinite(Number(exo.stepKg)) && Number(exo.stepKg) > 0 ? Number(exo.stepKg) : 2.5
  };
}

function formatPerfLine(entry) {
  if (!entry) return "";
  const base = `${entry.sets}×${entry.reps}@${entry.weight}kg`;
  if (entry.dropSet && entry.dropWeight !== undefined && entry.dropWeight !== null) {
    const dSets = entry.dropSets || 1;
    const dReps = entry.dropReps || entry.reps;
    return `${base} ↘ ${dSets}×${dReps}@${entry.dropWeight}kg`;
  }
  return base;
}

function computeNextTarget(exo, lastEntry) {
  const cfg = normalizeExoConfig(exo);
  const defaultSets = cfg.dropSet ? 1 : 3;

  if (!lastEntry) {
    const defaultWeight = 20;
    const defaultDropWeight = Math.max(0, Math.round((defaultWeight - cfg.stepKg) * 10) / 10);
    return {
      sets: defaultSets,
      reps: cfg.minReps,
      weight: defaultWeight,
      dropSet: cfg.dropSet,
      dropSets: 1,
      dropReps: cfg.minReps,
      dropWeight: defaultDropWeight
    };
  }

  const sets = lastEntry.sets || defaultSets;
  const lastReps = Number(lastEntry.reps) || cfg.minReps;
  const lastWeight = Number(lastEntry.weight) || 0;
  const useDrop = cfg.dropSet || Boolean(lastEntry.dropSet);
  const lastDropSets = Number(lastEntry.dropSets) || 1;
  const lastDropReps = Number(lastEntry.dropReps) || lastReps;
  const lastDropWeight = Number.isFinite(Number(lastEntry.dropWeight))
    ? Number(lastEntry.dropWeight)
    : Math.max(0, Math.round((lastWeight - cfg.stepKg) * 10) / 10);

  if (lastReps >= cfg.maxReps) {
    const nextWeight = Math.round((lastWeight + cfg.stepKg) * 10) / 10;
    const nextDropWeight = Math.round((lastDropWeight + cfg.stepKg) * 10) / 10;
    return {
      sets,
      reps: cfg.minReps,
      weight: nextWeight,
      dropSet: useDrop,
      dropSets: lastDropSets,
      dropReps: cfg.minReps,
      dropWeight: nextDropWeight
    };
  }

  return {
    sets,
    reps: lastReps + 1,
    weight: lastWeight,
    dropSet: useDrop,
    dropSets: lastDropSets,
    dropReps: lastDropReps,
    dropWeight: lastDropWeight
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_DATA);
    const parsed = { ...structuredClone(DEFAULT_DATA), ...JSON.parse(raw) };
    if (!parsed.drafts) parsed.drafts = {};

    Object.keys(parsed.templates || {}).forEach(tName => {
      parsed.templates[tName] = (parsed.templates[tName] || []).map(normalizeExoConfig);
    });

    const keys = Object.keys(parsed.templates);
    const ordered = (parsed.templateOrder || []).filter(k => keys.includes(k));
    keys.forEach(k => {
      if (!ordered.includes(k)) ordered.push(k);
    });
    parsed.templateOrder = ordered;
    return parsed;
  } catch {
    return structuredClone(DEFAULT_DATA);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getDraftsForDate(dateStr) {
  const allowed = getAllowedEditableDates();
  Object.keys(state.drafts || {}).forEach(k => {
    if (!allowed.includes(k)) delete state.drafts[k];
  });

  if (!state.drafts[dateStr]) {
    state.drafts[dateStr] = {};
  }
  return state.drafts[dateStr];
}

function getOrderedTemplateNames() {
  const keys = Object.keys(state.templates);
  const ordered = state.templateOrder.filter(k => keys.includes(k));
  keys.forEach(k => {
    if (!ordered.includes(k)) ordered.push(k);
  });
  return ordered;
}

function getLocalDateStr(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDateFR(isoDate) {
  const [y, m, d] = isoDate.split("-");
  return `${d}/${m}/${y}`;
}

function parseDecimal(val) {
  if (typeof val === "number") return val;
  const cleaned = String(val).replace(",", ".").trim();
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : Math.round(num * 10) / 10;
}

function getMondayOfWeek(dateObj = new Date()) {
  const d = new Date(dateObj);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return getLocalDateStr(d);
}

// ==================== MODALE CONFIRMATION ====================
function showConfirmModal(title, message, onConfirm) {
  document.getElementById("confirmModalTitle").textContent = title;
  document.getElementById("confirmModalMessage").textContent = message;
  pendingConfirmAction = onConfirm;
  document.getElementById("confirmModal").classList.remove("hidden");
}

document.getElementById("confirmCancelBtn").addEventListener("click", () => {
  pendingConfirmAction = null;
  document.getElementById("confirmModal").classList.add("hidden");
});

document.getElementById("confirmAcceptBtn").addEventListener("click", () => {
  document.getElementById("confirmModal").classList.add("hidden");
  if (typeof pendingConfirmAction === "function") {
    pendingConfirmAction();
    pendingConfirmAction = null;
  }
});

// ==================== SÉLECTEUR DE JOUR (48H) ====================
const daySwitcherEl = document.getElementById("daySwitcher");
if (daySwitcherEl) {
  daySwitcherEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-offset]");
    if (!btn) return;
    selectedDayOffset = parseInt(btn.dataset.offset, 10);
    renderAll();
  });
}

// ==================== RENDER ALL ====================
function renderAll() {
  const todayStr = getLocalDateStr();
  const targetDateObj = getTargetDateObj(selectedDayOffset);
  const targetDateStr = getLocalDateStr(targetDateObj);

  document.querySelectorAll("#daySwitcher .day-pill").forEach(btn => {
    btn.classList.toggle("active", parseInt(btn.dataset.offset, 10) === selectedDayOffset);
  });

  const activeView = document.querySelector(".view.active")?.id || "view-today";
  if (activeView === "view-today") {
    const dayLabels = { 0: "Aujourd'hui", "-1": "Hier", "-2": "Avant-hier" };
    document.getElementById("pageTitle").textContent = dayLabels[selectedDayOffset] || "Aujourd'hui";
  }

  document.getElementById("todayDateLabel").textContent = targetDateObj.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long"
  });

  if (!state.dailyLogs[todayStr]) {
    state.dailyLogs[todayStr] = { nutrition: false, workout: false };
    saveState();
  }
  if (!state.dailyLogs[targetDateStr]) {
    state.dailyLogs[targetDateStr] = { nutrition: false, workout: false };
    saveState();
  }

  renderWeightCard();
  renderDailyChecklist(targetDateStr, targetDateObj);
  renderTodayWorkout(targetDateStr, targetDateObj);
  renderSchedule();
  renderTemplatesList();
  renderHistoryView(todayStr);
}

// ==================== 1. POIDS HEBDOMADAIRE ====================
function renderWeightCard() {
  const weightCard = document.getElementById("weightCard");
  weightCard.classList.toggle("hidden", selectedDayOffset !== 0);

  const latest = state.weights[state.weights.length - 1];
  const currentKg = latest ? latest.kg : state.startWeight;

  document.getElementById("currentWeightValue").textContent = currentKg.toFixed(1);
  document.getElementById("startWeightLabel").textContent = state.startWeight.toFixed(1);
  document.getElementById("goalWeightLabel").textContent = state.goalWeight.toFixed(1);

  const range = state.goalWeight - state.startWeight;
  const pct = range > 0 ? Math.min(100, Math.max(0, ((currentKg - state.startWeight) / range) * 100)) : 0;
  document.getElementById("weightProgressBar").style.width = `${pct}%`;

  const mondayStr = getMondayOfWeek();
  const hasEntryThisWeek = state.weights.some(w => w.date >= mondayStr);
  const inputBox = document.getElementById("weeklyWeightInputBox");

  if (!hasEntryThisWeek || forceShowWeightInput) {
    inputBox.classList.remove("hidden");
    document.getElementById("weightInputHint").textContent = forceShowWeightInput
      ? "Corriger le dernier poids (kg) :"
      : "Nouvelle semaine — Entre ton poids du lundi (kg) :";
  } else {
    inputBox.classList.add("hidden");
  }
}

document.getElementById("saveWeightBtn").addEventListener("click", () => {
  const input = document.getElementById("weeklyWeightInput");
  const val = parseDecimal(input.value);
  if (!val || val < 30 || val > 250) {
    alert("Entre un poids valide (ex: 70.6)");
    return;
  }
  const todayStr = getLocalDateStr();
  if (forceShowWeightInput && state.weights.length > 0) {
    state.weights[state.weights.length - 1].kg = val;
    forceShowWeightInput = false;
  } else {
    const existingIdx = state.weights.findIndex(w => w.date === todayStr);
    if (existingIdx >= 0) state.weights[existingIdx].kg = val;
    else state.weights.push({ date: todayStr, kg: val });
  }
  input.value = "";
  saveState();
  renderAll();
});

document.getElementById("editLastWeightBtn").addEventListener("click", () => {
  forceShowWeightInput = !forceShowWeightInput;
  renderWeightCard();
  if (forceShowWeightInput) {
    const latest = state.weights[state.weights.length - 1];
    const inp = document.getElementById("weeklyWeightInput");
    inp.value = latest ? latest.kg : "";
    inp.focus();
  }
});

document.getElementById("editGoalsBtn").addEventListener("click", () => {
  document.getElementById("modalStartWeight").value = state.startWeight;
  document.getElementById("modalGoalWeight").value = state.goalWeight;
  document.getElementById("goalsModal").classList.remove("hidden");
});

document.getElementById("closeGoalsModal").addEventListener("click", () => {
  document.getElementById("goalsModal").classList.add("hidden");
});

document.getElementById("saveGoalsBtn").addEventListener("click", () => {
  const s = parseDecimal(document.getElementById("modalStartWeight").value);
  const g = parseDecimal(document.getElementById("modalGoalWeight").value);
  if (s && g && g > s) {
    state.startWeight = s;
    state.goalWeight = g;
    saveState();
    document.getElementById("goalsModal").classList.add("hidden");
    renderAll();
  } else {
    alert("Vérifie les valeurs (l'objectif doit être supérieur au départ).");
  }
});

// ==================== 2. CHECK-LIST QUOTIDIENNE (48H) ====================
function renderDailyChecklist(targetDateStr, targetDateObj) {
  const log = state.dailyLogs[targetDateStr] || { nutrition: false, workout: false };
  const nutCard = document.getElementById("nutritionCheckCard");
  const nutPill = document.getElementById("nutritionPill");
  const nutSub = document.getElementById("nutritionStatusText");

  if (log.nutrition) {
    nutCard.classList.add("status-done");
    nutPill.textContent = "Validé";
    nutSub.textContent = "Surplus calorique validé";
  } else {
    nutCard.classList.remove("status-done");
    nutPill.textContent = "À faire";
    nutSub.textContent = selectedDayOffset === 0
      ? "Appuie pour valider tes calories du jour"
      : `Appuie pour valider les calories du ${formatDateFR(targetDateStr)}`;
  }

  const dayIndex = targetDateObj.getDay();
  const plannedType = state.schedule[dayIndex];
  const workoutStatusCard = document.getElementById("workoutStatusCard");

  if (plannedType && plannedType !== "REPOS") {
    workoutStatusCard.classList.remove("hidden");
    document.getElementById("todayWorkoutTitle").textContent = `Séance ${plannedType}`;
    const wPill = document.getElementById("workoutPill");
    const wSub = document.getElementById("workoutStatusText");

    if (log.workout) {
      workoutStatusCard.classList.add("status-done");
      wPill.textContent = "Validée";
      wSub.textContent = "Séance enregistrée dans l'historique";
    } else {
      workoutStatusCard.classList.remove("status-done");
      wPill.textContent = selectedDayOffset === 0 ? "Prévue" : "Manquée";
      wSub.textContent = "Se valide via le bouton en bas";
    }
  } else {
    workoutStatusCard.classList.add("hidden");
  }
}

document.getElementById("nutritionCheckCard").addEventListener("click", () => {
  const targetDateStr = getLocalDateStr(getTargetDateObj(selectedDayOffset));
  if (!isDateWithin48h(targetDateStr)) return;

  if (!state.dailyLogs[targetDateStr]) {
    state.dailyLogs[targetDateStr] = { nutrition: false, workout: false };
  }
  state.dailyLogs[targetDateStr].nutrition = !state.dailyLogs[targetDateStr].nutrition;
  saveState();
  renderAll();
});

// ==================== 3. SÉANCE & PROGRESSIVE OVERLOAD (48H) ====================
function renderTodayWorkout(targetDateStr, targetDateObj) {
  const dayIndex = targetDateObj.getDay();
  const plannedType = state.schedule[dayIndex];
  const section = document.getElementById("todayWorkoutSection");

  if (!plannedType || plannedType === "REPOS") {
    section.classList.add("hidden");
    return;
  }

  section.classList.remove("hidden");
  document.getElementById("workoutSectionHeading").textContent = `Séance ${plannedType}`;

  const isWorkoutValidated = Boolean(state.dailyLogs[targetDateStr]?.workout);
  const validateBtn = document.getElementById("completeWorkoutBtn");
  const cancelBtn = document.getElementById("cancelWorkoutBtn");

  if (isWorkoutValidated) {
    validateBtn.classList.add("hidden");
    cancelBtn.classList.remove("hidden");
  } else {
    validateBtn.classList.remove("hidden");
    validateBtn.textContent = selectedDayOffset === 0
      ? "Valider la séance"
      : `Valider la séance (${formatDateFR(targetDateStr)})`;
    cancelBtn.classList.add("hidden");
  }

  const dayDrafts = getDraftsForDate(targetDateStr);
  const exos = (state.templates[plannedType] || []).filter(exo => exo.enabled !== false);
  const listEl = document.getElementById("exerciseList");
  listEl.innerHTML = "";
  let createdNewDraft = false;

  exos.forEach(rawExo => {
    const exo = normalizeExoConfig(rawExo);
    const hist = state.exerciseHistory[exo.id] || [];
    const existingEntryForDate = hist.find(h => h.date === targetDateStr);
    const previousEntry = hist.find(h => h.date < targetDateStr) || null;
    const target = computeNextTarget(exo, previousEntry);

    if (!dayDrafts[exo.id]) {
      dayDrafts[exo.id] = existingEntryForDate
        ? {
            sets: existingEntryForDate.sets,
            reps: existingEntryForDate.reps,
            weight: existingEntryForDate.weight,
            dropSet: Boolean(existingEntryForDate.dropSet),
            dropSets: existingEntryForDate.dropSets || 1,
            dropReps: existingEntryForDate.dropReps || existingEntryForDate.reps,
            dropWeight: existingEntryForDate.dropWeight ?? Math.max(0, Math.round((existingEntryForDate.weight - exo.stepKg) * 10) / 10),
            note: existingEntryForDate.note || "",
            done: true,
            editing: false
          }
        : {
            sets: target.sets,
            reps: target.reps,
            weight: target.weight,
            dropSet: target.dropSet,
            dropSets: target.dropSets,
            dropReps: target.dropReps,
            dropWeight: target.dropWeight,
            note: "",
            done: isWorkoutValidated,
            editing: false
          };
      createdNewDraft = true;
    }

    const draft = dayDrafts[exo.id];
    if (draft.dropSets === undefined) draft.dropSets = 1;
    if (draft.dropReps === undefined) draft.dropReps = draft.reps;
    if (draft.dropWeight === undefined) draft.dropWeight = Math.max(0, Math.round((draft.weight - exo.stepKg) * 10) / 10);

    const card = document.createElement("div");
    card.className = `exo-card ${draft.done ? "exo-done" : ""}`;

    const lastPerfStr = previousEntry
      ? `Dernière : ${formatPerfLine(previousEntry)} • Cible [${exo.minReps}-${exo.maxReps}, +${exo.stepKg}kg]`
      : `Nouvel exo • Cible [${exo.minReps}-${exo.maxReps} reps, +${exo.stepKg}kg]`;

    const summaryText = draft.dropSet
      ? `${draft.sets} × ${draft.reps} @ ${draft.weight} kg  ↘  ${draft.dropSets} × ${draft.dropReps} @ ${draft.dropWeight} kg`
      : `${draft.sets} × ${draft.reps} @ ${draft.weight} kg`;

    card.innerHTML = `
      <div class="exo-top-row">
        <div class="exo-left-group">
          <button type="button" class="exo-check-btn" data-action="toggle-done" data-id="${exo.id}">
            ${draft.done ? "✓" : ""}
          </button>
          <button type="button" class="exo-title-btn" data-action="open-history" data-id="${exo.id}" data-name="${exo.name}">
            <span class="exo-name">${exo.name}</span>
            <span class="exo-last-hint">${lastPerfStr}</span>
          </button>
        </div>
        <button type="button" class="icon-btn" data-action="toggle-edit" data-id="${exo.id}" aria-label="Modifier">
          ${draft.editing ? "✓" : "✏️"}
        </button>
      </div>

      ${!draft.editing ? `
        <div class="exo-locked-summary">
          <span>${summaryText}</span>
          ${draft.note ? `<span class="exo-note-badge">${draft.note}</span>` : ""}
        </div>
      ` : `
        <div style="margin-top:12px; padding-top:10px; border-top:1px solid var(--border); display:flex; justify-content:space-between; align-items:center;">
          <label style="display:flex; align-items:center; gap:8px; font-size:13px; font-weight:700; color:var(--blue); cursor:pointer;">
            <input type="checkbox" data-action="toggle-dropset" data-id="${exo.id}" ${draft.dropSet ? "checked" : ""} style="width:18px; height:18px; accent-color:var(--blue);" />
            Mode dégressif (drop-set)
          </label>
          ${draft.dropSet ? `<span style="font-size:11px; color:var(--muted);">Série 1 + Dégressif</span>` : ""}
        </div>

        ${draft.dropSet ? `<div style="font-size:12px; font-weight:700; color:var(--muted); margin-top:10px;">Série 1 (charge lourde)</div>` : ""}
        <div class="exo-edit-grid" style="${draft.dropSet ? "margin-top:6px; padding-top:0; border-top:none;" : ""}">
          <div class="stepper-box">
            <span class="stepper-label">Séries</span>
            <button type="button" class="stepper-btn" data-action="step" data-field="sets" data-delta="1" data-id="${exo.id}">+</button>
            <span class="stepper-val">${draft.sets}</span>
            <button type="button" class="stepper-btn" data-action="step" data-field="sets" data-delta="-1" data-id="${exo.id}">−</button>
          </div>
          <div class="stepper-box">
            <span class="stepper-label">Reps</span>
            <button type="button" class="stepper-btn" data-action="step" data-field="reps" data-delta="1" data-id="${exo.id}">+</button>
            <span class="stepper-val">${draft.reps}</span>
            <button type="button" class="stepper-btn" data-action="step" data-field="reps" data-delta="-1" data-id="${exo.id}">−</button>
          </div>
          <div class="charge-box">
            <span class="stepper-label">Charge (kg)</span>
            <input type="text" inputmode="decimal" value="${draft.weight}" data-action="change-weight" data-id="${exo.id}" />
          </div>
        </div>

        ${draft.dropSet ? `
          <div style="font-size:12px; font-weight:700; color:var(--blue); margin-top:12px;">↘ Dégressif (charge allégée)</div>
          <div class="exo-edit-grid" style="margin-top:6px; padding-top:0; border-top:none;">
            <div class="stepper-box">
              <span class="stepper-label">Séries</span>
              <button type="button" class="stepper-btn" data-action="step" data-field="dropSets" data-delta="1" data-id="${exo.id}">+</button>
              <span class="stepper-val">${draft.dropSets}</span>
              <button type="button" class="stepper-btn" data-action="step" data-field="dropSets" data-delta="-1" data-id="${exo.id}">−</button>
            </div>
            <div class="stepper-box">
              <span class="stepper-label">Reps</span>
              <button type="button" class="stepper-btn" data-action="step" data-field="dropReps" data-delta="1" data-id="${exo.id}">+</button>
              <span class="stepper-val">${draft.dropReps}</span>
              <button type="button" class="stepper-btn" data-action="step" data-field="dropReps" data-delta="-1" data-id="${exo.id}">−</button>
            </div>
            <div class="charge-box">
              <span class="stepper-label">Charge (kg)</span>
              <input type="text" inputmode="decimal" value="${draft.dropWeight}" data-action="change-drop-weight" data-id="${exo.id}" />
            </div>
          </div>
        ` : ""}

        <div class="exo-note-input-wrap" style="margin-top:10px;">
          <input type="text" placeholder="Note optionnelle (ex: +2 reps dernière série)" value="${draft.note}" data-action="change-note" data-id="${exo.id}" />
        </div>
      `}
    `;
    listEl.appendChild(card);
  });

  if (createdNewDraft) saveState();
}

document.getElementById("exerciseList").addEventListener("click", (e) => {
  const target = e.target.closest("[data-action]");
  if (!target) return;
  const { action, id, field, delta, name } = target.dataset;
  const targetDateObj = getTargetDateObj(selectedDayOffset);
  const targetDateStr = getLocalDateStr(targetDateObj);
  const dayDrafts = getDraftsForDate(targetDateStr);

  if (action === "toggle-done") {
    dayDrafts[id].done = !dayDrafts[id].done;
    saveState();
    renderTodayWorkout(targetDateStr, targetDateObj);
  } else if (action === "toggle-edit") {
    dayDrafts[id].editing = !dayDrafts[id].editing;
    saveState();
    renderTodayWorkout(targetDateStr, targetDateObj);
  } else if (action === "step") {
    const next = (dayDrafts[id][field] || 1) + parseInt(delta, 10);
    if (next >= 1 && next <= 100) {
      dayDrafts[id][field] = next;
      saveState();
      renderTodayWorkout(targetDateStr, targetDateObj);
    }
  } else if (action === "open-history") {
    openExerciseHistory(id, name);
  }
});

document.getElementById("exerciseList").addEventListener("change", (e) => {
  const { action, id } = e.target.dataset;
  if (action !== "toggle-dropset") return;
  const targetDateObj = getTargetDateObj(selectedDayOffset);
  const targetDateStr = getLocalDateStr(targetDateObj);
  const dayDrafts = getDraftsForDate(targetDateStr);

  dayDrafts[id].dropSet = e.target.checked;
  if (e.target.checked && dayDrafts[id].sets === 3) {
    dayDrafts[id].sets = 1;
    dayDrafts[id].dropSets = 1;
  }
  saveState();
  renderTodayWorkout(targetDateStr, targetDateObj);
});

document.getElementById("exerciseList").addEventListener("input", (e) => {
  const { action, id } = e.target.dataset;
  const targetDateStr = getLocalDateStr(getTargetDateObj(selectedDayOffset));
  const dayDrafts = getDraftsForDate(targetDateStr);

  if (action === "change-weight") {
    const parsed = parseDecimal(e.target.value);
    if (parsed !== null && parsed >= 0) {
      dayDrafts[id].weight = parsed;
      saveState();
    }
  } else if (action === "change-drop-weight") {
    const parsed = parseDecimal(e.target.value);
    if (parsed !== null && parsed >= 0) {
      dayDrafts[id].dropWeight = parsed;
      saveState();
    }
  } else if (action === "change-note") {
    dayDrafts[id].note = e.target.value;
    saveState();
  }
});

// Valider la séance (J, J-1 ou J-2)
document.getElementById("completeWorkoutBtn").addEventListener("click", () => {
  const targetDateObj = getTargetDateObj(selectedDayOffset);
  const targetDateStr = getLocalDateStr(targetDateObj);
  if (!isDateWithin48h(targetDateStr)) return;

  const dayIndex = targetDateObj.getDay();
  const plannedType = state.schedule[dayIndex];
  if (!plannedType || plannedType === "REPOS") return;

  const dayDrafts = getDraftsForDate(targetDateStr);
  const exos = (state.templates[plannedType] || []).filter(exo => exo.enabled !== false);
  exos.forEach(exo => {
    const d = dayDrafts[exo.id];
    if (!d) return;
    if (!state.exerciseHistory[exo.id]) state.exerciseHistory[exo.id] = [];

    state.exerciseHistory[exo.id] = state.exerciseHistory[exo.id].filter(h => h.date !== targetDateStr);
    const entry = {
      date: targetDateStr,
      sets: d.sets,
      reps: d.reps,
      weight: d.weight,
      note: d.note.trim()
    };
    if (d.dropSet) {
      entry.dropSet = true;
      entry.dropSets = d.dropSets || 1;
      entry.dropReps = d.dropReps || d.reps;
      entry.dropWeight = d.dropWeight ?? 0;
    }

    state.exerciseHistory[exo.id].push(entry);
    state.exerciseHistory[exo.id].sort((a, b) => b.date.localeCompare(a.date));

    d.done = true;
    d.editing = false;
  });

  if (!state.dailyLogs[targetDateStr]) {
    state.dailyLogs[targetDateStr] = { nutrition: false, workout: false };
  }
  state.dailyLogs[targetDateStr].workout = true;
  saveState();
  renderAll();
});

// Annuler / dévalider la séance (J, J-1 ou J-2)
document.getElementById("cancelWorkoutBtn").addEventListener("click", () => {
  const targetDateObj = getTargetDateObj(selectedDayOffset);
  const targetDateStr = getLocalDateStr(targetDateObj);
  if (!isDateWithin48h(targetDateStr)) return;

  showConfirmModal(
    "Annuler la validation ?",
    `La séance du ${formatDateFR(targetDateStr)} sera repassée en « À faire » et les entrées enregistrées à cette date seront retirées de l'historique afin que tu puisses corriger tes chiffres.`,
    () => {
      const plannedType = state.schedule[targetDateObj.getDay()];
      const dayDrafts = getDraftsForDate(targetDateStr);
      const exos = (state.templates[plannedType] || []).filter(exo => exo.enabled !== false);

      exos.forEach(exo => {
        if (state.exerciseHistory[exo.id]) {
          state.exerciseHistory[exo.id] = state.exerciseHistory[exo.id].filter(h => h.date !== targetDateStr);
        }
        if (dayDrafts[exo.id]) {
          dayDrafts[exo.id].done = false;
        }
      });

      if (!state.dailyLogs[targetDateStr]) {
        state.dailyLogs[targetDateStr] = { nutrition: false, workout: false };
      }
      state.dailyLogs[targetDateStr].workout = false;
      saveState();
      renderAll();
    }
  );
});

function openExerciseHistory(exoId, exoName) {
  document.getElementById("exoHistoryTitle").textContent = exoName;
  const list = document.getElementById("exoHistoryList");
  const hist = state.exerciseHistory[exoId] || [];
  list.innerHTML = hist.length
    ? hist.map(h => `
        <li>
          <span><strong>${formatDateFR(h.date)}</strong> — ${formatPerfLine(h)}</span>
          ${h.note ? `<span class="exo-note-badge">${h.note}</span>` : ""}
        </li>
      `).join("")
    : `<li>Aucune performance enregistrée pour le moment.</li>`;
  document.getElementById("exoHistoryModal").classList.remove("hidden");
}

document.getElementById("closeExoHistoryModal").addEventListener("click", () => {
  document.getElementById("exoHistoryModal").classList.add("hidden");
});

document.getElementById("customizeSessionBtn").addEventListener("click", () => {
  const plannedType = state.schedule[getTargetDateObj(selectedDayOffset).getDay()];
  if (plannedType && plannedType !== "REPOS") {
    openTemplateEditor(plannedType);
  }
});

// ==================== 4. PLANNING & MODÈLES ====================
function renderSchedule() {
  const container = document.getElementById("weekScheduleList");
  const options = ["REPOS", ...getOrderedTemplateNames()];
  container.innerHTML = "";

  DAYS_FR.forEach(day => {
    const row = document.createElement("div");
    row.className = "schedule-row";
    const currentVal = state.schedule[day.id] || "REPOS";

    row.innerHTML = `
      <span class="day-name">${day.name}</span>
      <select data-day="${day.id}">
        ${options.map(opt => `<option value="${opt}" ${opt === currentVal ? "selected" : ""}>${opt}</option>`).join("")}
      </select>
    `;
    container.appendChild(row);
  });
}

document.getElementById("weekScheduleList").addEventListener("change", (e) => {
  if (e.target.tagName === "SELECT") {
    const dayId = e.target.dataset.day;
    state.schedule[dayId] = e.target.value;
    saveState();
    renderAll();
  }
});

function renderTemplatesList() {
  const container = document.getElementById("templatesList");
  const orderedNames = getOrderedTemplateNames();
  container.innerHTML = "";

  orderedNames.forEach((name, idx) => {
    const exos = state.templates[name] || [];
    const activeCount = exos.filter(e => e.enabled !== false).length;
    const item = document.createElement("div");
    item.className = "template-item";
    item.innerHTML = `
      <div>
        <strong>${name}</strong>
        <p class="subtitle">${activeCount}/${exos.length} exercice(s) actif(s)</p>
      </div>
      <div class="template-actions-group">
        <button type="button" class="sort-btn" data-move-template="-1" data-idx="${idx}" ${idx === 0 ? "disabled" : ""} aria-label="Monter">↑</button>
        <button type="button" class="sort-btn" data-move-template="1" data-idx="${idx}" ${idx === orderedNames.length - 1 ? "disabled" : ""} aria-label="Descendre">↓</button>
        <button type="button" class="btn-ghost-sm" data-edit-template="${name}">Modifier</button>
      </div>
    `;
    container.appendChild(item);
  });
}

document.getElementById("templatesList").addEventListener("click", (e) => {
  const moveBtn = e.target.closest("[data-move-template]");
  if (moveBtn) {
    const idx = parseInt(moveBtn.dataset.idx, 10);
    const dir = parseInt(moveBtn.dataset.moveTemplate, 10);
    const ordered = getOrderedTemplateNames();
    const targetIdx = idx + dir;
    if (targetIdx >= 0 && targetIdx < ordered.length) {
      [ordered[idx], ordered[targetIdx]] = [ordered[targetIdx], ordered[idx]];
      state.templateOrder = ordered;
      saveState();
      renderAll();
    }
    return;
  }

  const editBtn = e.target.closest("[data-edit-template]");
  if (editBtn) openTemplateEditor(editBtn.dataset.editTemplate);
});

document.getElementById("newTemplateBtn").addEventListener("click", () => {
  openTemplateEditor(null);
});

function openTemplateEditor(templateName) {
  editingTemplateName = templateName;
  const nameInput = document.getElementById("templateNameInput");
  const delBtn = document.getElementById("deleteTemplateBtn");

  if (templateName) {
    document.getElementById("templateModalTitle").textContent = `Modifier ${templateName}`;
    nameInput.value = templateName;
    editingTemplateExos = structuredClone(state.templates[templateName] || []).map(normalizeExoConfig);
    delBtn.classList.remove("hidden");
  } else {
    document.getElementById("templateModalTitle").textContent = "Nouveau modèle";
    nameInput.value = "";
    editingTemplateExos = [];
    delBtn.classList.add("hidden");
  }

  renderTemplateExosEditor();
  document.getElementById("templateEditorModal").classList.remove("hidden");
}

function renderTemplateExosEditor() {
  const list = document.getElementById("templateExosEditorList");
  list.innerHTML = editingTemplateExos.map((exo, idx) => {
    const isEnabled = exo.enabled !== false;
    return `
      <div class="template-exo-row" style="flex-direction:column; align-items:stretch; gap:8px; opacity:${isEnabled ? "1" : "0.55"};">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <label style="display:flex; align-items:center; gap:10px; cursor:pointer; flex:1;">
            <input type="checkbox" data-toggle-enabled="${idx}" ${isEnabled ? "checked" : ""} style="width:20px; height:20px; accent-color:var(--green); cursor:pointer;" />
            <strong>${exo.name}</strong>
          </label>
          <div class="reorder-btns">
            <button type="button" data-move="-1" data-idx="${idx}">↑</button>
            <button type="button" data-move="1" data-idx="${idx}">↓</button>
            <button type="button" data-remove="${idx}" style="color:var(--red)">✕</button>
          </div>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:6px; font-size:0.75rem; color:var(--muted);">
          <label style="display:flex; flex-direction:column; gap:3px;">
            Reps min
            <input type="number" min="1" max="50" value="${exo.minReps}" data-exo-cfg="minReps" data-idx="${idx}" style="padding:5px 6px; font-size:0.85rem; background:var(--card); border:1px solid var(--border); border-radius:8px; color:var(--text);" />
          </label>
          <label style="display:flex; flex-direction:column; gap:3px;">
            Reps max
            <input type="number" min="1" max="100" value="${exo.maxReps}" data-exo-cfg="maxReps" data-idx="${idx}" style="padding:5px 6px; font-size:0.85rem; background:var(--card); border:1px solid var(--border); border-radius:8px; color:var(--text);" />
          </label>
          <label style="display:flex; flex-direction:column; gap:3px;">
            Palier (+kg)
            <input type="text" inputmode="decimal" value="${exo.stepKg}" data-exo-cfg="stepKg" data-idx="${idx}" style="padding:5px 6px; font-size:0.85rem; min-height:32px;" />
          </label>
        </div>
        <label style="display:flex; align-items:center; gap:8px; font-size:0.8rem; color:var(--blue); cursor:pointer; padding-top:2px;">
          <input type="checkbox" data-toggle-dropset-tpl="${idx}" ${exo.dropSet ? "checked" : ""} style="width:16px; height:16px; accent-color:var(--blue); cursor:pointer;" />
          Activer le mode dégressif (2 charges enchaînées)
        </label>
      </div>
    `;
  }).join("");
}

document.getElementById("templateExosEditorList").addEventListener("change", (e) => {
  const toggleIdx = e.target.dataset.toggleEnabled;
  if (toggleIdx !== undefined) {
    const idx = parseInt(toggleIdx, 10);
    if (!editingTemplateExos[idx]) return;
    editingTemplateExos[idx].enabled = e.target.checked;
    renderTemplateExosEditor();
    return;
  }

  const dropIdx = e.target.dataset.toggleDropsetTpl;
  if (dropIdx !== undefined) {
    const idx = parseInt(dropIdx, 10);
    if (!editingTemplateExos[idx]) return;
    editingTemplateExos[idx].dropSet = e.target.checked;
    renderTemplateExosEditor();
  }
});

document.getElementById("templateExosEditorList").addEventListener("input", (e) => {
  const field = e.target.dataset.exoCfg;
  if (!field) return;
  const idx = parseInt(e.target.dataset.idx, 10);
  if (!editingTemplateExos[idx]) return;

  if (field === "stepKg") {
    const val = parseDecimal(e.target.value);
    if (val && val > 0) editingTemplateExos[idx].stepKg = val;
  } else {
    const val = parseInt(e.target.value, 10);
    if (val && val > 0) editingTemplateExos[idx][field] = val;
  }
});

document.getElementById("templateExosEditorList").addEventListener("click", (e) => {
  const moveBtn = e.target.closest("[data-move]");
  const remBtn = e.target.closest("[data-remove]");
  if (moveBtn) {
    const idx = parseInt(moveBtn.dataset.idx, 10);
    const dir = parseInt(moveBtn.dataset.move, 10);
    const targetIdx = idx + dir;
    if (targetIdx >= 0 && targetIdx < editingTemplateExos.length) {
      [editingTemplateExos[idx], editingTemplateExos[targetIdx]] = [editingTemplateExos[targetIdx], editingTemplateExos[idx]];
      renderTemplateExosEditor();
    }
  } else if (remBtn) {
    editingTemplateExos.splice(parseInt(remBtn.dataset.remove, 10), 1);
    renderTemplateExosEditor();
  }
});

document.getElementById("addExoToTemplateBtn").addEventListener("click", () => {
  const input = document.getElementById("newExoNameInput");
  const name = input.value.trim();
  if (!name) return;
  const id = name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "_") + "_" + Date.now().toString().slice(-4);
  editingTemplateExos.push(normalizeExoConfig({ id, name, enabled: true, dropSet: false }));
  input.value = "";
  renderTemplateExosEditor();
});

document.getElementById("saveTemplateBtn").addEventListener("click", () => {
  const newName = document.getElementById("templateNameInput").value.trim().toUpperCase();
  if (!newName) {
    alert("Donne un nom au modèle de séance.");
    return;
  }
  const normalizedExos = editingTemplateExos.map(exo => {
    const cfg = normalizeExoConfig(exo);
    if (cfg.maxReps < cfg.minReps) cfg.maxReps = cfg.minReps;
    return cfg;
  });

  if (editingTemplateName && editingTemplateName !== newName) {
    delete state.templates[editingTemplateName];
    const orderIdx = state.templateOrder.indexOf(editingTemplateName);
    if (orderIdx >= 0) state.templateOrder[orderIdx] = newName;
    Object.keys(state.schedule).forEach(d => {
      if (state.schedule[d] === editingTemplateName) state.schedule[d] = newName;
    });
  } else if (!editingTemplateName && !state.templateOrder.includes(newName)) {
    state.templateOrder.unshift(newName);
  }
  state.templates[newName] = normalizedExos;

  [0, -1, -2].forEach(off => {
    const dObj = getTargetDateObj(off);
    const dStr = getLocalDateStr(dObj);
    const dType = state.schedule[dObj.getDay()];
    if (dType === newName && !state.dailyLogs[dStr]?.workout) {
      state.drafts[dStr] = {};
    }
  });

  saveState();
  document.getElementById("templateEditorModal").classList.add("hidden");
  renderAll();
});

document.getElementById("deleteTemplateBtn").addEventListener("click", () => {
  if (!editingTemplateName) return;
  const targetName = editingTemplateName;
  showConfirmModal(
    `Supprimer le modèle ${targetName} ?`,
    `Cette action supprimera définitivement le modèle « ${targetName} » et repassera les jours associés en REPOS. L'historique de tes performances sur chaque exercice sera conservé.`,
    () => {
      delete state.templates[targetName];
      state.templateOrder = state.templateOrder.filter(n => n !== targetName);
      Object.keys(state.schedule).forEach(d => {
        if (state.schedule[d] === targetName) state.schedule[d] = "REPOS";
      });
      saveState();
      document.getElementById("templateEditorModal").classList.add("hidden");
      renderAll();
    }
  );
});

document.getElementById("closeTemplateModal").addEventListener("click", () => {
  document.getElementById("templateEditorModal").classList.add("hidden");
});

// ==================== 5. HISTORIQUE, PERFS EXOS, HEATMAPS & BACKUP ====================
function renderHistoryView(todayStr) {
  renderExercisesPerfOverview();

  const nutGrid = document.getElementById("nutritionHeatmap");
  const workGrid = document.getElementById("workoutHeatmap");
  nutGrid.innerHTML = "";
  workGrid.innerHTML = "";

  for (let i = 27; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = getLocalDateStr(d);
    const dayNum = d.getDate();
    const log = state.dailyLogs[iso];
    const isPast = iso < todayStr;
    const canEdit48h = i <= 2;

    const nCell = document.createElement("div");
    nCell.className = "heat-cell";
    nCell.textContent = dayNum;
    if (log && log.nutrition) nCell.classList.add("valid");
    else if (isPast && log) nCell.classList.add("missed");
    if (canEdit48h) {
      nCell.classList.add("editable-48h");
      nCell.dataset.jumpOffset = String(-i);
      nCell.title = "Appuie pour modifier ce jour (< 48h)";
    }
    nutGrid.appendChild(nCell);

    const wCell = document.createElement("div");
    wCell.className = "heat-cell";
    wCell.textContent = dayNum;
    const scheduled = state.schedule[d.getDay()];
    if (log && log.workout) wCell.classList.add("valid");
    else if (isPast && scheduled && scheduled !== "REPOS" && log) wCell.classList.add("missed");
    if (canEdit48h) {
      wCell.classList.add("editable-48h");
      wCell.dataset.jumpOffset = String(-i);
      wCell.title = "Appuie pour modifier ce jour (< 48h)";
    }
    workGrid.appendChild(wCell);
  }

  const wList = document.getElementById("weightHistoryList");
  wList.innerHTML = [...state.weights].reverse().map(w => `
    <li>
      <span>${formatDateFR(w.date)}</span>
      <strong>${w.kg.toFixed(1)} kg</strong>
    </li>
  `).join("");
}

["nutritionHeatmap", "workoutHeatmap"].forEach(gridId => {
  document.getElementById(gridId).addEventListener("click", (e) => {
    const cell = e.target.closest("[data-jump-offset]");
    if (!cell) return;
    selectedDayOffset = parseInt(cell.dataset.jumpOffset, 10);
    switchTab("view-today");
    renderAll();
  });
});

function renderExercisesPerfOverview() {
  const filterSelect = document.getElementById("exoCategoryFilter");
  const currentFilter = filterSelect.value || "ALL";
  const orderedTemplates = getOrderedTemplateNames();

  filterSelect.innerHTML = `<option value="ALL">Tous les exercices</option>` +
    orderedTemplates.map(t => `<option value="${t}" ${t === currentFilter ? "selected" : ""}>Séance ${t}</option>`).join("");

  const exoMap = new Map();
  orderedTemplates.forEach(tName => {
    (state.templates[tName] || []).forEach(exo => {
      if (!exoMap.has(exo.id)) {
        exoMap.set(exo.id, { id: exo.id, name: exo.name, templates: [tName] });
      } else {
        exoMap.get(exo.id).templates.push(tName);
      }
    });
  });

  const listEl = document.getElementById("allExercisesPerfList");
  const filteredExos = Array.from(exoMap.values()).filter(item =>
    currentFilter === "ALL" || item.templates.includes(currentFilter)
  );

  if (!filteredExos.length) {
    listEl.innerHTML = `<p class="subtitle">Aucun exercice dans cette catégorie.</p>`;
    return;
  }

  listEl.innerHTML = filteredExos.map(item => {
    const hist = state.exerciseHistory[item.id] || [];
    const latest = hist[0];
    return `
      <button type="button" class="perf-overview-btn" data-open-exo-id="${item.id}" data-open-exo-name="${item.name}">
        <div>
          <span class="perf-exo-title">${item.name}</span>
          <span class="perf-exo-tag">${item.templates.join(" • ")}</span>
        </div>
        <div class="perf-exo-latest">
          ${latest ? `${formatPerfLine(latest)}<span class="perf-exo-date">${formatDateFR(latest.date)}</span>` : `<span class="subtitle">Aucune perf</span>`}
        </div>
      </button>
    `;
  }).join("");
}

document.getElementById("exoCategoryFilter").addEventListener("change", () => {
  renderExercisesPerfOverview();
});

document.getElementById("allExercisesPerfList").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-open-exo-id]");
  if (btn) {
    openExerciseHistory(btn.dataset.openExoId, btn.dataset.openExoName);
  }
});

// Export / Import JSON
document.getElementById("exportJsonBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `delta-backup-${getLocalDateStr()}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

document.getElementById("importJsonInput").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const imported = JSON.parse(ev.target.result);
      if (imported.weights && imported.templates) {
        state = imported;
        saveState();
        renderAll();
        alert("Sauvegarde restaurée avec succès !");
      }
    } catch {
      alert("Fichier JSON invalide.");
    }
  };
  reader.readAsText(file);
});

// ==================== 6. NAVIGATION, URL PARAMS & NOTIFS ====================
function switchTab(targetId) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.querySelectorAll(".nav-item").forEach(b => b.classList.remove("active"));
  document.getElementById(targetId).classList.add("active");
  document.querySelector(`.nav-item[data-target="${targetId}"]`).classList.add("active");

  if (targetId === "view-today") {
    const dayLabels = { 0: "Aujourd'hui", "-1": "Hier", "-2": "Avant-hier" };
    document.getElementById("pageTitle").textContent = dayLabels[selectedDayOffset] || "Aujourd'hui";
    document.getElementById("todayDateLabel").textContent = getTargetDateObj(selectedDayOffset).toLocaleDateString("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long"
    });
  } else {
    const titles = {
      "view-planning": "Planning",
      "view-history": "Historique"
    };
    document.getElementById("pageTitle").textContent = titles[targetId];
    document.getElementById("todayDateLabel").textContent = new Date().toLocaleDateString("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long"
    });
  }
}

document.querySelectorAll(".nav-item").forEach(btn => {
  btn.addEventListener("click", () => switchTab(btn.dataset.target));
});

document.getElementById("enableNotifBtn").addEventListener("click", async () => {
  if (!("Notification" in window)) {
    alert("Les notifications ne sont pas supportées sur ce navigateur.");
    return;
  }
  const perm = await Notification.requestPermission();
  if (perm === "granted") {
    document.getElementById("notifStatusLabel").textContent = "Rappels activés sur ce navigateur.";
    new Notification("Delta activé", {
      body: "Tes rappels pesée du lundi et bilan du soir sont prêts."
    });
  }
});

function handleUrlActions() {
  const params = new URLSearchParams(window.location.search);
  const action = params.get("action");
  if (action === "poids") {
    selectedDayOffset = 0;
    switchTab("view-today");
    forceShowWeightInput = true;
    renderWeightCard();
    setTimeout(() => document.getElementById("weeklyWeightInput").focus(), 100);
  } else if (action === "bilan") {
    selectedDayOffset = 0;
    switchTab("view-today");
    document.getElementById("nutritionCheckCard").scrollIntoView({ behavior: "smooth" });
  }
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}

renderAll();
handleUrlActions();