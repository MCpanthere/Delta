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
  dailyLogs: {}, // { "YYYY-MM-DD": { nutrition: bool, workout: bool } }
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
      { id: "dev_assis", name: "Développé assis" },
      { id: "elev_lat", name: "Élévations latérales" },
      { id: "dev_incline", name: "Développé incliné" },
      { id: "ext_triceps", name: "Extension triceps poulie" }
    ],
    "PULL": [
      { id: "tirage_vert", name: "Tirage vertical" },
      { id: "tirage_horiz", name: "Tirage horizontal" },
      { id: "curl_biceps", name: "Curl biceps" },
      { id: "curl_avant_bras", name: "Curl avant-bras poulie" }
    ],
    "LEGS": [
      { id: "presse_inc", name: "Presse inclinée" },
      { id: "leg_ext", name: "Extension de jambe" },
      { id: "adducteurs", name: "Adducteurs" },
      { id: "mollets", name: "Mollets" }
    ],
    "FULL BODY": [
      { id: "presse_inc", name: "Presse inclinée" },
      { id: "dev_assis", name: "Développé assis" },
      { id: "tirage_vert", name: "Tirage vertical" }
    ],
    "UPPER": [
      { id: "dev_assis", name: "Développé assis" },
      { id: "tirage_horiz", name: "Tirage horizontal" },
      { id: "elev_lat", name: "Élévations latérales" }
    ],
    "LOWER": [
      { id: "presse_inc", name: "Presse inclinée" },
      { id: "leg_ext", name: "Extension de jambe" },
      { id: "mollets", name: "Mollets" }
    ]
  },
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
let sessionDraft = {}; // { exoId: { sets, reps, weight, note, done, editing } }
let editingTemplateName = null;
let editingTemplateExos = [];
let forceShowWeightInput = false;

// ==================== HELPERS ====================
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_DATA);
    return { ...structuredClone(DEFAULT_DATA), ...JSON.parse(raw) };
  } catch {
    return structuredClone(DEFAULT_DATA);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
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

// ==================== RENDER ALL ====================
function renderAll() {
  const todayStr = getLocalDateStr();
  const now = new Date();
  document.getElementById("todayDateLabel").textContent = now.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long"
  });

  if (!state.dailyLogs[todayStr]) {
    state.dailyLogs[todayStr] = { nutrition: false, workout: false };
    saveState();
  }

  renderWeightCard();
  renderDailyChecklist(todayStr);
  renderTodayWorkout(todayStr);
  renderSchedule();
  renderTemplatesList();
  renderHistoryView(todayStr);
}

// ==================== 1. POIDS HEBDOMADAIRE ====================
function renderWeightCard() {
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
    alert("Entre un poids valide (ex: 70.4)");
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

// Modale objectifs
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

// ==================== 2. CHECK-LIST QUOTIDIENNE ====================
function renderDailyChecklist(todayStr) {
  const log = state.dailyLogs[todayStr] || { nutrition: false, workout: false };
  const nutCard = document.getElementById("nutritionCheckCard");
  const nutPill = document.getElementById("nutritionPill");
  const nutSub = document.getElementById("nutritionStatusText");

  if (log.nutrition) {
    nutCard.classList.add("status-done");
    nutPill.textContent = "Validé";
    nutSub.textContent = "Surplus calorique validé jusqu'à minuit";
  } else {
    nutCard.classList.remove("status-done");
    nutPill.textContent = "À faire";
    nutSub.textContent = "Appuie pour valider tes calories du jour";
  }

  const dayIndex = new Date().getDay();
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
      wPill.textContent = "Prévue";
      wSub.textContent = "Se valide automatiquement via le bouton en bas";
    }
  } else {
    workoutStatusCard.classList.add("hidden");
  }
}

document.getElementById("nutritionCheckCard").addEventListener("click", () => {
  const todayStr = getLocalDateStr();
  state.dailyLogs[todayStr].nutrition = !state.dailyLogs[todayStr].nutrition;
  saveState();
  renderAll();
});

// ==================== 3. SÉANCE & PROGRESSIVE OVERLOAD ====================
function renderTodayWorkout(todayStr) {
  const dayIndex = new Date().getDay();
  const plannedType = state.schedule[dayIndex];
  const section = document.getElementById("todayWorkoutSection");

  if (!plannedType || plannedType === "REPOS") {
    section.classList.add("hidden");
    return;
  }

  section.classList.remove("hidden");
  document.getElementById("workoutSectionHeading").textContent = `Séance ${plannedType}`;

  const exos = state.templates[plannedType] || [];
  const listEl = document.getElementById("exerciseList");
  listEl.innerHTML = "";

  exos.forEach(exo => {
    const hist = state.exerciseHistory[exo.id] || [];
    const lastEntry = hist[0] || { sets: 3, reps: 10, weight: 20, note: "" };

    if (!sessionDraft[exo.id]) {
      sessionDraft[exo.id] = {
        sets: lastEntry.sets,
        reps: lastEntry.reps,
        weight: lastEntry.weight,
        note: "",
        done: false,
        editing: false
      };
    }

    const draft = sessionDraft[exo.id];
    const card = document.createElement("div");
    card.className = `exo-card ${draft.done ? "exo-done" : ""}`;

    const lastPerfStr = hist[0]
      ? `Dernière : ${hist[0].sets}*${hist[0].reps}@${hist[0].weight}kg`
      : "Nouvel exercice";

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
          <span>${draft.sets} × ${draft.reps} @ ${draft.weight} kg</span>
          ${draft.note ? `<span class="exo-note-badge">${draft.note}</span>` : ""}
        </div>
      ` : `
        <div class="exo-edit-grid">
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
          <div class="exo-note-input-wrap">
            <input type="text" placeholder="Note optionnelle (ex: +2 reps dernière série)" value="${draft.note}" data-action="change-note" data-id="${exo.id}" />
          </div>
        </div>
      `}
    `;
    listEl.appendChild(card);
  });
}

// Délégation d'événements sur la liste d'exercices
document.getElementById("exerciseList").addEventListener("click", (e) => {
  const target = e.target.closest("[data-action]");
  if (!target) return;
  const { action, id, field, delta, name } = target.dataset;

  if (action === "toggle-done") {
    sessionDraft[id].done = !sessionDraft[id].done;
    renderTodayWorkout(getLocalDateStr());
  } else if (action === "toggle-edit") {
    sessionDraft[id].editing = !sessionDraft[id].editing;
    renderTodayWorkout(getLocalDateStr());
  } else if (action === "step") {
    const next = sessionDraft[id][field] + parseInt(delta, 10);
    if (next >= 1 && next <= 100) {
      sessionDraft[id][field] = next;
      renderTodayWorkout(getLocalDateStr());
    }
  } else if (action === "open-history") {
    openExerciseHistory(id, name);
  }
});

document.getElementById("exerciseList").addEventListener("input", (e) => {
  const { action, id } = e.target.dataset;
  if (action === "change-weight") {
    const parsed = parseDecimal(e.target.value);
    if (parsed !== null && parsed >= 0) {
      sessionDraft[id].weight = parsed;
    }
  } else if (action === "change-note") {
    sessionDraft[id].note = e.target.value;
  }
});

// Bouton Valider la séance
document.getElementById("completeWorkoutBtn").addEventListener("click", () => {
  const todayStr = getLocalDateStr();
  const dayIndex = new Date().getDay();
  const plannedType = state.schedule[dayIndex];
  if (!plannedType || plannedType === "REPOS") return;

  const exos = state.templates[plannedType] || [];
  exos.forEach(exo => {
    const d = sessionDraft[exo.id];
    if (!d) return;
    if (!state.exerciseHistory[exo.id]) state.exerciseHistory[exo.id] = [];
    state.exerciseHistory[exo.id].unshift({
      date: todayStr,
      sets: d.sets,
      reps: d.reps,
      weight: d.weight,
      note: d.note.trim()
    });
    d.done = true;
    d.editing = false;
  });

  state.dailyLogs[todayStr].workout = true;
  saveState();
  renderAll();
});

function openExerciseHistory(exoId, exoName) {
  document.getElementById("exoHistoryTitle").textContent = exoName;
  const list = document.getElementById("exoHistoryList");
  const hist = state.exerciseHistory[exoId] || [];
  list.innerHTML = hist.length
    ? hist.map(h => `
        <li>
          <span><strong>${formatDateFR(h.date)}</strong> — ${h.sets}*${h.reps}@${h.weight}kg</span>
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
  const plannedType = state.schedule[new Date().getDay()];
  if (plannedType && plannedType !== "REPOS") {
    openTemplateEditor(plannedType);
  }
});

// ==================== 4. PLANNING & MODÈLES ====================
function renderSchedule() {
  const container = document.getElementById("weekScheduleList");
  const options = ["REPOS", ...Object.keys(state.templates)];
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
    sessionDraft = {};
    saveState();
    renderAll();
  }
});

function renderTemplatesList() {
  const container = document.getElementById("templatesList");
  container.innerHTML = "";

  Object.entries(state.templates).forEach(([name, exos]) => {
    const item = document.createElement("div");
    item.className = "template-item";
    item.innerHTML = `
      <div>
        <strong>${name}</strong>
        <p class="subtitle">${exos.length} exercice(s)</p>
      </div>
      <button type="button" class="btn-ghost-sm" data-edit-template="${name}">Modifier</button>
    `;
    container.appendChild(item);
  });
}

document.getElementById("templatesList").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-edit-template]");
  if (btn) openTemplateEditor(btn.dataset.editTemplate);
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
    editingTemplateExos = structuredClone(state.templates[templateName] || []);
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
  list.innerHTML = editingTemplateExos.map((exo, idx) => `
    <div class="template-exo-row">
      <span>${exo.name}</span>
      <div class="reorder-btns">
        <button type="button" data-move="-1" data-idx="${idx}">↑</button>
        <button type="button" data-move="1" data-idx="${idx}">↓</button>
        <button type="button" data-remove="${idx}" style="color:var(--red)">✕</button>
      </div>
    </div>
  `).join("");
}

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
  editingTemplateExos.push({ id, name });
  input.value = "";
  renderTemplateExosEditor();
});

document.getElementById("saveTemplateBtn").addEventListener("click", () => {
  const newName = document.getElementById("templateNameInput").value.trim().toUpperCase();
  if (!newName) {
    alert("Donne un nom au modèle de séance.");
    return;
  }
  if (editingTemplateName && editingTemplateName !== newName) {
    delete state.templates[editingTemplateName];
    Object.keys(state.schedule).forEach(d => {
      if (state.schedule[d] === editingTemplateName) state.schedule[d] = newName;
    });
  }
  state.templates[newName] = editingTemplateExos;
  sessionDraft = {};
  saveState();
  document.getElementById("templateEditorModal").classList.add("hidden");
  renderAll();
});

document.getElementById("deleteTemplateBtn").addEventListener("click", () => {
  if (!editingTemplateName) return;
  delete state.templates[editingTemplateName];
  Object.keys(state.schedule).forEach(d => {
    if (state.schedule[d] === editingTemplateName) state.schedule[d] = "REPOS";
  });
  saveState();
  document.getElementById("templateEditorModal").classList.add("hidden");
  renderAll();
});

document.getElementById("closeTemplateModal").addEventListener("click", () => {
  document.getElementById("templateEditorModal").classList.add("hidden");
});

// ==================== 5. HISTORIQUE, HEATMAPS & BACKUP ====================
function renderHistoryView(todayStr) {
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

    // Nutrition cell
    const nCell = document.createElement("div");
    nCell.className = "heat-cell";
    nCell.textContent = dayNum;
    if (log && log.nutrition) nCell.classList.add("valid");
    else if (isPast && log) nCell.classList.add("missed");
    nutGrid.appendChild(nCell);

    // Workout cell
    const wCell = document.createElement("div");
    wCell.className = "heat-cell";
    wCell.textContent = dayNum;
    const scheduled = state.schedule[d.getDay()];
    if (log && log.workout) wCell.classList.add("valid");
    else if (isPast && scheduled && scheduled !== "REPOS" && log) wCell.classList.add("missed");
    workGrid.appendChild(wCell);
  }

  // Weight history
  const wList = document.getElementById("weightHistoryList");
  wList.innerHTML = [...state.weights].reverse().map(w => `
    <li>
      <span>${formatDateFR(w.date)}</span>
      <strong>${w.kg.toFixed(1)} kg</strong>
    </li>
  `).join("");
}

// Export / Import JSON
document.getElementById("exportJsonBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `masstrack-backup-${getLocalDateStr()}.json`;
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

  const titles = {
    "view-today": "Aujourd'hui",
    "view-planning": "Planning",
    "view-history": "Historique"
  };
  document.getElementById("pageTitle").textContent = titles[targetId];
}

document.querySelectorAll(".nav-item").forEach(btn => {
  btn.addEventListener("click", () => switchTab(btn.dataset.target));
});

// Notifications API + Service Worker
document.getElementById("enableNotifBtn").addEventListener("click", async () => {
  if (!("Notification" in window)) {
    alert("Les notifications ne sont pas supportées sur ce navigateur.");
    return;
  }
  const perm = await Notification.requestPermission();
  if (perm === "granted") {
    document.getElementById("notifStatusLabel").textContent = "Rappels activés sur ce navigateur.";
    new Notification("MassTrack activé", {
      body: "Tes rappels pesée du lundi et bilan du soir sont prêts."
    });
  }
});

function handleUrlActions() {
  const params = new URLSearchParams(window.location.search);
  const action = params.get("action");
  if (action === "poids") {
    switchTab("view-today");
    forceShowWeightInput = true;
    renderWeightCard();
    setTimeout(() => document.getElementById("weeklyWeightInput").focus(), 100);
  } else if (action === "bilan") {
    switchTab("view-today");
    document.getElementById("nutritionCheckCard").scrollIntoView({ behavior: "smooth" });
  }
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}

// Init
renderAll();
handleUrlActions();