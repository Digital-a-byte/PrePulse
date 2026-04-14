const STORAGE_KEY = "preppulse-state-v1";

const defaultState = {
  selectedSubject: "All",
  syllabus: {
    Physics: [
      { name: "Kinematics", completed: true },
      { name: "Laws of Motion", completed: true },
      { name: "Work, Power & Energy", completed: false },
      { name: "Electrostatics", completed: false }
    ],
    Chemistry: [
      { name: "Atomic Structure", completed: true },
      { name: "Chemical Bonding", completed: false },
      { name: "Thermodynamics", completed: false },
      { name: "Organic Basics", completed: true }
    ],
    Math: [
      { name: "Functions", completed: true },
      { name: "Quadratic Equations", completed: false },
      { name: "Calculus", completed: false },
      { name: "Probability", completed: false }
    ],
    Biology: [
      { name: "Cell Structure", completed: true },
      { name: "Human Physiology", completed: false },
      { name: "Genetics", completed: false },
      { name: "Plant Kingdom", completed: true }
    ]
  },
  tests: [
    { subject: "Physics", topic: "Kinematics", score: 78, date: "2026-04-06" },
    { subject: "Physics", topic: "Electrostatics", score: 42, date: "2026-04-08" },
    { subject: "Chemistry", topic: "Chemical Bonding", score: 51, date: "2026-04-09" },
    { subject: "Math", topic: "Functions", score: 81, date: "2026-04-10" },
    { subject: "Biology", topic: "Human Physiology", score: 49, date: "2026-04-12" }
  ],
  studyLog: [
    "2026-03-28", "2026-03-29", "2026-03-30", "2026-04-01", "2026-04-02",
    "2026-04-03", "2026-04-04", "2026-04-05", "2026-04-07", "2026-04-08",
    "2026-04-09", "2026-04-10", "2026-04-12", "2026-04-13"
  ]
};

const state = loadState();

const subjectFilters = document.getElementById("subjectFilters");
const syllabusList = document.getElementById("syllabusList");
const weakAreaList = document.getElementById("weakAreaList");
const testHistory = document.getElementById("testHistory");
const calendarGrid = document.getElementById("calendarGrid");
const testForm = document.getElementById("testForm");
const testSubject = document.getElementById("testSubject");
const testTopic = document.getElementById("testTopic");
const testScore = document.getElementById("testScore");
const syllabusItemTemplate = document.getElementById("syllabusItemTemplate");

document.getElementById("markTodayBtn").addEventListener("click", markTodayStudied);
document.getElementById("resetDataBtn").addEventListener("click", resetData);
document.getElementById("exportCsvBtn").addEventListener("click", exportCsvReport);
document.getElementById("exportPdfBtn").addEventListener("click", () => window.print());
testForm.addEventListener("submit", handleTestSubmit);

init();

function init() {
  renderSubjectFilters();
  populateSubjectOptions();
  renderAll();
}

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return structuredClone(defaultState);

  try {
    const parsed = JSON.parse(saved);
    return {
      ...structuredClone(defaultState),
      ...parsed
    };
  } catch (error) {
    return structuredClone(defaultState);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function renderAll() {
  renderSyllabus();
  renderAnalysis();
  renderCalendar();
  renderCharts();
  updateMetrics();
}

function renderSubjectFilters() {
  const subjects = ["All", ...Object.keys(state.syllabus)];
  subjectFilters.innerHTML = "";

  subjects.forEach((subject) => {
    const button = document.createElement("button");
    button.className = `filter-btn${state.selectedSubject === subject ? " active" : ""}`;
    button.type = "button";
    button.textContent = subject;
    button.addEventListener("click", () => {
      state.selectedSubject = subject;
      saveState();
      renderSubjectFilters();
      renderAll();
    });
    subjectFilters.appendChild(button);
  });
}

function populateSubjectOptions() {
  testSubject.innerHTML = "";
  Object.keys(state.syllabus).forEach((subject) => {
    const option = document.createElement("option");
    option.value = subject;
    option.textContent = subject;
    testSubject.appendChild(option);
  });
}

function renderSyllabus() {
  syllabusList.innerHTML = "";
  const subjects = getVisibleSubjects();

  subjects.forEach((subject) => {
    const topics = state.syllabus[subject];
    const doneCount = topics.filter((topic) => topic.completed).length;
    const progress = Math.round((doneCount / topics.length) * 100);
    const fragment = syllabusItemTemplate.content.cloneNode(true);
    const item = fragment.querySelector(".syllabus-item");

    fragment.querySelector("h3").textContent = subject;
    fragment.querySelector(".topic-count").textContent = `${doneCount}/${topics.length} topics completed`;
    fragment.querySelector(".subject-progress").textContent = `${progress}%`;
    fragment.querySelector(".progress-bar span").style.width = `${progress}%`;

    const topicList = fragment.querySelector(".topic-list");
    topics.forEach((topic) => {
      const row = document.createElement("div");
      row.className = "topic-row";

      const label = document.createElement("label");
      label.textContent = topic.name;

      const status = document.createElement("span");
      status.textContent = topic.completed ? "Completed" : "Pending";

      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = `topic-toggle${topic.completed ? " done" : ""}`;
      toggle.textContent = topic.completed ? "Mark Pending" : "Mark Done";
      toggle.addEventListener("click", () => {
        topic.completed = !topic.completed;
        saveState();
        renderAll();
      });

      row.append(label, status, toggle);
      topicList.appendChild(row);
    });

    syllabusList.appendChild(item);
  });
}

function renderAnalysis() {
  const visibleSubjects = new Set(getVisibleSubjects());
  const visibleTests = state.tests
    .filter((entry) => visibleSubjects.has(entry.subject))
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const weakAreas = getWeakAreas(visibleTests);

  weakAreaList.innerHTML = "";
  if (!weakAreas.length) {
    weakAreaList.innerHTML = `<div class="empty-state">No weak areas yet. Add a few test results to unlock automatic insights.</div>`;
  } else {
    weakAreas.slice(0, 4).forEach((entry) => {
      const card = document.createElement("div");
      card.className = "weak-card";
      card.innerHTML = `
        <div>
          <strong>${entry.subject}: ${entry.topic}</strong>
          <div class="topic-count">Needs attention based on your recent scores</div>
        </div>
        <div class="weak-score">${entry.average}% avg</div>
      `;
      weakAreaList.appendChild(card);
    });
  }

  testHistory.innerHTML = "";
  if (!visibleTests.length) {
    testHistory.innerHTML = `<div class="empty-state">No tests added for the current filter.</div>`;
    return;
  }

  visibleTests.slice(0, 8).forEach((entry) => {
    const row = document.createElement("div");
    row.className = "history-row";
    row.innerHTML = `
      <div>
        <strong>${entry.subject} - ${entry.topic}</strong>
        <br>
        <small>${formatDate(entry.date)}</small>
      </div>
      <strong>${entry.score}%</strong>
    `;
    testHistory.appendChild(row);
  });
}

function renderCalendar() {
  calendarGrid.innerHTML = "";
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const totalDays = new Date(year, month + 1, 0).getDate();
  const todayIso = toIsoDate(today);
  const studySet = new Set(state.studyLog);

  for (let day = 1; day <= totalDays; day += 1) {
    const date = new Date(year, month, day);
    const isoDate = toIsoDate(date);
    const cell = document.createElement("div");
    const isActive = studySet.has(isoDate);
    cell.className = `calendar-cell${isActive ? " active" : ""}${isoDate === todayIso ? " today" : ""}`;
    cell.innerHTML = `<span>${day}</span><span class="dot"></span>`;
    cell.title = `${formatDate(isoDate)}${isActive ? " • Studied" : " • Not marked"}`;
    calendarGrid.appendChild(cell);
  }
}

function renderCharts() {
  renderBarChart();
  renderLineChart();
}

function renderBarChart() {
  const barChart = document.getElementById("barChart");
  barChart.innerHTML = "";
  const subjects = getVisibleSubjects();

  subjects.forEach((subject) => {
    const topics = state.syllabus[subject];
    const progress = Math.round((topics.filter((topic) => topic.completed).length / topics.length) * 100);
    const row = document.createElement("div");
    row.className = "bar-row";
    row.innerHTML = `
      <span>${subject}</span>
      <div class="bar-track"><div class="bar-fill" style="width:${progress}%"></div></div>
      <strong>${progress}%</strong>
    `;
    barChart.appendChild(row);
  });
}

function renderLineChart() {
  const lineChart = document.getElementById("lineChart");
  const visibleSubjects = new Set(getVisibleSubjects());
  const visibleTests = state.tests
    .filter((entry) => visibleSubjects.has(entry.subject))
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(-6);

  const width = 360;
  const height = 220;
  const padding = 28;

  if (!visibleTests.length) {
    lineChart.innerHTML = `<text x="50%" y="50%" fill="#9cb7c9" text-anchor="middle">Add tests to view score trends</text>`;
    return;
  }

  const points = visibleTests.map((entry, index) => {
    const x = padding + (index * ((width - padding * 2) / Math.max(visibleTests.length - 1, 1)));
    const y = height - padding - ((entry.score / 100) * (height - padding * 2));
    return { x, y, ...entry };
  });

  const polyline = points.map((point) => `${point.x},${point.y}`).join(" ");
  const circles = points.map((point) => `
    <circle cx="${point.x}" cy="${point.y}" r="5" fill="#3dd598">
      <title>${point.subject} - ${point.topic}: ${point.score}%</title>
    </circle>
  `).join("");
  const labels = points.map((point) => `
    <text x="${point.x}" y="${height - 8}" text-anchor="middle" font-size="10" fill="#9cb7c9">${point.topic.slice(0, 8)}</text>
  `).join("");

  lineChart.innerHTML = `
    <defs>
      <linearGradient id="lineStroke" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#3ea2ff"></stop>
        <stop offset="100%" stop-color="#3dd598"></stop>
      </linearGradient>
    </defs>
    <line x1="${padding}" y1="${height - padding}" x2="${width - padding}" y2="${height - padding}" stroke="rgba(156,183,201,0.4)"></line>
    <line x1="${padding}" y1="${padding}" x2="${padding}" y2="${height - padding}" stroke="rgba(156,183,201,0.4)"></line>
    <polyline fill="none" stroke="url(#lineStroke)" stroke-width="4" points="${polyline}"></polyline>
    ${circles}
    ${labels}
  `;
}

function updateMetrics() {
  const subjects = getVisibleSubjects();
  const topics = subjects.flatMap((subject) => state.syllabus[subject]);
  const overallProgress = Math.round((topics.filter((topic) => topic.completed).length / topics.length) * 100);
  const streakData = getStreakData();
  const visibleTests = state.tests.filter((entry) => subjects.includes(entry.subject));
  const weakAreas = getWeakAreas(visibleTests);

  document.getElementById("overallProgressValue").textContent = `${overallProgress}%`;
  document.getElementById("currentStreakValue").textContent = `${streakData.current} days`;
  document.getElementById("testsTakenValue").textContent = `${visibleTests.length}`;
  document.getElementById("weakAreaValue").textContent = weakAreas[0] ? `${weakAreas[0].subject} / ${weakAreas[0].topic}` : "-";
  document.getElementById("streakHeadline").textContent = `${streakData.current} days`;
  document.getElementById("bestStreakValue").textContent = `${streakData.best} days`;
}

function handleTestSubmit(event) {
  event.preventDefault();

  state.tests.push({
    subject: testSubject.value,
    topic: testTopic.value.trim(),
    score: Number(testScore.value),
    date: toIsoDate(new Date())
  });

  testForm.reset();
  saveState();
  renderAll();
}

function markTodayStudied() {
  const today = toIsoDate(new Date());
  if (!state.studyLog.includes(today)) {
    state.studyLog.push(today);
    state.studyLog.sort();
    saveState();
  }
  renderAll();
}

function resetData() {
  Object.assign(state, structuredClone(defaultState));
  saveState();
  renderSubjectFilters();
  populateSubjectOptions();
  renderAll();
}

function exportCsvReport() {
  const rows = [["Type", "Subject", "Topic", "Value", "Date"]];

  Object.entries(state.syllabus).forEach(([subject, topics]) => {
    topics.forEach((topic) => {
      rows.push(["Syllabus", subject, topic.name, topic.completed ? "Completed" : "Pending", ""]);
    });
  });

  state.tests.forEach((entry) => {
    rows.push(["Test", entry.subject, entry.topic, `${entry.score}%`, entry.date]);
  });

  state.studyLog.forEach((date) => {
    rows.push(["Study Day", "", "", "Studied", date]);
  });

  const csv = rows.map((row) => row.map(csvEscape).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "preppulse-report.csv";
  anchor.click();
  URL.revokeObjectURL(url);
}

function getVisibleSubjects() {
  return state.selectedSubject === "All" ? Object.keys(state.syllabus) : [state.selectedSubject];
}

function getWeakAreas(tests) {
  const grouped = new Map();

  tests.forEach((entry) => {
    const key = `${entry.subject}__${entry.topic}`;
    if (!grouped.has(key)) {
      grouped.set(key, { subject: entry.subject, topic: entry.topic, scores: [] });
    }
    grouped.get(key).scores.push(entry.score);
  });

  return [...grouped.values()]
    .map((entry) => ({
      subject: entry.subject,
      topic: entry.topic,
      average: Math.round(entry.scores.reduce((sum, score) => sum + score, 0) / entry.scores.length)
    }))
    .filter((entry) => entry.average < 65)
    .sort((a, b) => a.average - b.average);
}

function getStreakData() {
  const dates = [...new Set(state.studyLog)].sort();
  if (!dates.length) return { current: 0, best: 0 };

  let best = 1;
  let running = 1;

  for (let index = 1; index < dates.length; index += 1) {
    const current = new Date(dates[index]);
    const previous = new Date(dates[index - 1]);
    const diffDays = Math.round((current - previous) / 86400000);
    if (diffDays === 1) {
      running += 1;
      best = Math.max(best, running);
    } else {
      running = 1;
    }
  }

  let current = 0;
  const studySet = new Set(dates);
  const cursor = new Date();

  while (studySet.has(toIsoDate(cursor))) {
    current += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return { current, best };
}

function csvEscape(value) {
  const stringValue = String(value ?? "");
  if (stringValue.includes(",") || stringValue.includes('"') || stringValue.includes("\n")) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  return stringValue;
}

function formatDate(value) {
  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function toIsoDate(date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
