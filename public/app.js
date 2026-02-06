const taskList = document.getElementById("taskList");
const addTaskBtn = document.getElementById("addTask");
const runBtn = document.getElementById("run");
const results = document.getElementById("results");
const rankedList = document.getElementById("ranked");
const scheduleEl = document.getElementById("schedule");
const oneThingEl = document.getElementById("oneThing");
const copyBtn = document.getElementById("copy");

function createTaskCard() {
  const template = document.getElementById("taskTemplate");
  const node = template.content.cloneNode(true);
  const card = node.querySelector(".task-card");
  const removeBtn = node.querySelector(".remove");
  removeBtn.addEventListener("click", () => card.remove());
  return node;
}

function addTask(initial = {}) {
  const node = createTaskCard();
  const card = node.querySelector(".task-card");
  if (initial.title) card.querySelector(".title").value = initial.title;
  if (initial.due) card.querySelector(".due").value = initial.due;
  if (initial.energy) card.querySelector(".energy").value = initial.energy;
  if (initial.estimate) card.querySelector(".estimate").value = initial.estimate;
  if (initial.notes) card.querySelector(".notes").value = initial.notes;
  taskList.appendChild(node);
}

function gatherTasks() {
  const cards = taskList.querySelectorAll(".task-card");
  const tasks = [];
  cards.forEach((card, index) => {
    const title = card.querySelector(".title").value.trim();
    if (!title) return;
    tasks.push({
      id: `task_${index + 1}`,
      title,
      due: card.querySelector(".due").value || null,
      energy: card.querySelector(".energy").value || null,
      estimate_minutes: card.querySelector(".estimate").value ? Number(card.querySelector(".estimate").value) : null,
      notes: card.querySelector(".notes").value.trim() || null
    });
  });
  return tasks;
}

function setLoading(isLoading) {
  runBtn.disabled = isLoading;
  runBtn.textContent = isLoading ? "Thinking..." : "Prioritize";
}

function formatOneThing(oneThing) {
  if (!oneThing) return "";
  return `
    <h3>One Thing Now</h3>
    <p><strong>${oneThing.title}</strong></p>
    <p>First step: ${oneThing.first_step}</p>
  `;
}

function renderResults(data, mode) {
  results.classList.add("active");
  rankedList.innerHTML = "";
  scheduleEl.innerHTML = "";

  if (mode === "one") {
    oneThingEl.innerHTML = formatOneThing(data.one_thing);
    rankedList.parentElement.style.display = "none";
    scheduleEl.parentElement.style.display = "none";
    return;
  }

  rankedList.parentElement.style.display = "block";
  scheduleEl.parentElement.style.display = "block";
  oneThingEl.innerHTML = formatOneThing(data.one_thing);

  data.ranked.forEach((item) => {
    const li = document.createElement("li");
    li.innerHTML = `<strong>${item.title}</strong> · ${Math.round(item.estimate_minutes)} min · Score ${Math.round(item.priority_score)}<br/><span>${item.reason}</span>`;
    rankedList.appendChild(li);
  });

  data.schedule.forEach((block) => {
    const div = document.createElement("div");
    div.className = "block";
    div.innerHTML = `<span>${block.title}</span><span>${block.start}–${block.end}</span>`;
    scheduleEl.appendChild(div);
  });
}

function buildSummary(data, mode) {
  if (mode === "one") {
    return `One Thing Now: ${data.one_thing.title}\nFirst step: ${data.one_thing.first_step}`;
  }

  const ranked = data.ranked
    .map((item, idx) => `${idx + 1}. ${item.title} (${Math.round(item.estimate_minutes)} min)`)
    .join("\n");
  const schedule = data.schedule
    .map((block) => `${block.start}-${block.end}: ${block.title}`)
    .join("\n");

  return `One Thing Now: ${data.one_thing.title}\nFirst step: ${data.one_thing.first_step}\n\nRanked:\n${ranked}\n\nSchedule:\n${schedule}`;
}

addTaskBtn.addEventListener("click", () => addTask());

runBtn.addEventListener("click", async () => {
  const tasks = gatherTasks();
  if (tasks.length === 0) {
    alert("Add at least one task.");
    return;
  }

  const todayDate = new Date();
  const today = todayDate.toISOString().slice(0, 10);
  const dayOfWeek = todayDate.toLocaleDateString("en-US", { weekday: "long" });

  const payload = {
    tasks,
    today,
    dayOfWeek,
    timeWindow: {
      start: document.getElementById("startTime").value,
      end: document.getElementById("endTime").value
    },
    focusMinutes: Number(document.getElementById("focusMinutes").value),
    breakMinutes: Number(document.getElementById("breakMinutes").value),
    mode: document.querySelector("input[name=mode]:checked").value === "one" ? "one" : "full"
  };

  setLoading(true);
  try {
    const res = await fetch("/api/prioritize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Something went wrong");
    }

    renderResults(data, payload.mode);
    copyBtn.onclick = () => {
      const summary = buildSummary(data, payload.mode);
      navigator.clipboard.writeText(summary).then(() => {
        copyBtn.textContent = "Copied!";
        setTimeout(() => (copyBtn.textContent = "Copy summary"), 1500);
      });
    };
  } catch (err) {
    alert(err.message || "Failed to prioritize");
  } finally {
    setLoading(false);
  }
});

addTask({ title: "Email landlord about repair", notes: "Needs response today", energy: "Low" });
addTask({ title: "Finish project outline", notes: "High focus", energy: "High" });
addTask({ title: "Grocery run", notes: "Quick win", energy: "Low" });
