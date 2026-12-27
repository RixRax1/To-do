const form = document.querySelector("#task-form");
const input = document.querySelector("#task-input");
const categorySelect = document.querySelector("#task-category");
const categoryFilter = document.querySelector("#category-filter");
const list = document.querySelector("#task-list");
const taskCount = document.querySelector("#task-count");
const emptyMessage = document.querySelector("#empty-message");
const undoMessage = document.querySelector("#undo-message");
const undoButton = document.querySelector("#undo-button");
const filterButtons = document.querySelectorAll("#task-filters button");

let currentFilter = "all";
let lastDeletedTask = null;

// =========================
// TASK COUNTER
// =========================

function updateTaskCount() {
  const remaining = list.querySelectorAll(
    'input[type="checkbox"]:not(:checked)',
  ).length;

  taskCount.textContent =
    remaining === 1 ? "1 oppgave igjen" : `${remaining} oppgaver igjen`;
}

// =========================
// FILTERS AND EMPTY MESSAGE
// =========================

function filterTasks() {
  let visibleCount = 0;
  const selectedCategory = categoryFilter.value;

  list.querySelectorAll("li").forEach(function (task) {
    const completed = task.querySelector('input[type="checkbox"]').checked;

    const matchesStatus =
      currentFilter === "all" ||
      (currentFilter === "active" && !completed) ||
      (currentFilter === "completed" && completed);

    const matchesCategory =
      selectedCategory === "all" || task.dataset.category === selectedCategory;

    const visible = matchesStatus && matchesCategory;

    task.hidden = !visible;

    if (visible) {
      visibleCount++;
    }
  });

  filterButtons.forEach(function (button) {
    const selected = button.dataset.filter === currentFilter;
    button.setAttribute("aria-pressed", String(selected));
  });

  if (selectedCategory !== "all") {
    const messages = {
      all: `Ingen oppgaver i kategorien «${selectedCategory}».`,
      active: `Ingen aktive oppgaver i kategorien «${selectedCategory}».`,
      completed: `Ingen ferdige oppgaver i kategorien «${selectedCategory}».`,
    };

    emptyMessage.textContent = messages[currentFilter];
  } else {
    const messages = {
      all: "Ingen oppgaver ennå. Legg til din første!",
      active: "Ingen aktive oppgaver. Alt er gjort!",
      completed: "Ingen ferdige oppgaver ennå.",
    };

    emptyMessage.textContent = messages[currentFilter];
  }

  emptyMessage.hidden = visibleCount > 0;
}

filterButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    currentFilter = button.dataset.filter;
    filterTasks();
  });
});

categoryFilter.addEventListener("change", function () {
  filterTasks();
});

// =========================
// SAVE TASKS
// =========================

function saveTasks() {
  const tasks = [];

  list.querySelectorAll("li").forEach(function (task) {
    tasks.push({
      text: task.querySelector(".task-text").textContent,
      completed: task.querySelector('input[type="checkbox"]').checked,
      category: task.dataset.category,
    });
  });

  localStorage.setItem("tasks", JSON.stringify(tasks));

  updateTaskCount();
  filterTasks();
}

// =========================
// UNDO DELETE
// =========================

undoButton.addEventListener("click", function () {
  if (lastDeletedTask === null) {
    return;
  }

  const { task, index } = lastDeletedTask;
  const nextTask = list.children[index] || null;

  list.insertBefore(task, nextTask);

  lastDeletedTask = null;
  undoMessage.hidden = true;

  saveTasks();

  if (!task.hidden) {
    task.querySelector(".button-edit").focus();
  } else {
    input.focus();
  }
});

// =========================
// CREATE TASK
// =========================

function createTask(text, completed = false, category = "Annet") {
  const task = document.createElement("li");
  task.className = "task";
  task.dataset.category = category;

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = completed;

  const taskLabel = document.createElement("label");
  taskLabel.className = "task-label";

  const taskSpan = document.createElement("span");
  taskSpan.className = "task-text";
  taskSpan.textContent = text;

  taskLabel.appendChild(checkbox);
  taskLabel.appendChild(taskSpan);

  const categoryBadge = document.createElement("span");
  categoryBadge.className = "task-category";
  categoryBadge.textContent = category;

  checkbox.addEventListener("change", function () {
    saveTasks();
  });

  const actions = document.createElement("div");
  actions.className = "task-actions";

  // =========================
  // EDIT TASK
  // =========================

  const editButton = document.createElement("button");
  editButton.type = "button";
  editButton.className = "button-edit";
  editButton.textContent = "Rediger";

  const editForm = document.createElement("form");
  editForm.className = "task-edit-form";
  editForm.hidden = true;

  const editInput = document.createElement("input");
  editInput.type = "text";
  editInput.className = "task-edit-input";
  editInput.required = true;
  editInput.setAttribute("aria-label", "Rediger oppgavetekst");

  const editCategory = document.createElement("select");
  editCategory.className = "task-edit-input";
  editCategory.setAttribute("aria-label", "Rediger kategori");

  Array.from(categorySelect.options).forEach(function (option) {
    const editOption = document.createElement("option");
    editOption.value = option.value;
    editOption.textContent = option.textContent;
    editCategory.appendChild(editOption);
  });

  const categoryExists = Array.from(editCategory.options).some(
    function (option) {
      return option.value === category;
    },
  );

  if (!categoryExists) {
    const savedOption = document.createElement("option");
    savedOption.value = category;
    savedOption.textContent = category;
    editCategory.appendChild(savedOption);
  }

  const editActions = document.createElement("div");
  editActions.className = "edit-actions";

  const saveButton = document.createElement("button");
  saveButton.type = "submit";
  saveButton.className = "button-save";
  saveButton.textContent = "Lagre";

  const cancelButton = document.createElement("button");
  cancelButton.type = "button";
  cancelButton.className = "button-cancel";
  cancelButton.textContent = "Avbryt";

  editActions.appendChild(saveButton);
  editActions.appendChild(cancelButton);

  editForm.appendChild(editInput);
  editForm.appendChild(editCategory);
  editForm.appendChild(editActions);

  function closeEditor() {
    editForm.hidden = true;
    taskLabel.hidden = false;
    categoryBadge.hidden = false;
    actions.hidden = false;
    editButton.focus();
  }

  editButton.addEventListener("click", function () {
    editInput.value = taskSpan.textContent;
    editCategory.value = task.dataset.category;
    editInput.setCustomValidity("");

    taskLabel.hidden = true;
    categoryBadge.hidden = true;
    actions.hidden = true;
    editForm.hidden = false;

    editInput.focus();
    editInput.select();
  });

  editInput.addEventListener("input", function () {
    editInput.setCustomValidity("");
  });

  editForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const updatedText = editInput.value.trim();

    if (updatedText === "") {
      editInput.setCustomValidity("Skriv inn en oppgave.");
      editInput.reportValidity();
      return;
    }

    taskSpan.textContent = updatedText;
    task.dataset.category = editCategory.value;
    categoryBadge.textContent = editCategory.value;

    closeEditor();
    saveTasks();

    if (task.hidden) {
      categoryFilter.focus();
    }
  });

  cancelButton.addEventListener("click", closeEditor);

  editForm.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeEditor();
    }
  });

  // =========================
  // DELETE TASK
  // =========================

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "button-delete";
  deleteButton.textContent = "Slett";

  deleteButton.addEventListener("click", function () {
    const index = Array.from(list.children).indexOf(task);

    lastDeletedTask = {
      task: task,
      index: index,
    };

    task.remove();
    undoMessage.hidden = false;

    saveTasks();
    undoButton.focus();
  });

  actions.appendChild(editButton);
  actions.appendChild(deleteButton);

  task.appendChild(taskLabel);
  task.appendChild(categoryBadge);
  task.appendChild(actions);
  task.appendChild(editForm);

  list.appendChild(task);
}

// =========================
// ADD TASK
// =========================

form.addEventListener("submit", function (event) {
  event.preventDefault();

  const taskText = input.value.trim();

  if (taskText === "") {
    return;
  }

  createTask(taskText, false, categorySelect.value);
  saveTasks();

  input.value = "";
  input.focus();
});

// =========================
// LOAD SAVED TASKS
// =========================

const savedTasks = JSON.parse(localStorage.getItem("tasks") || "[]");

savedTasks.forEach(function (task) {
  createTask(task.text, task.completed, task.category || "Annet");
});

updateTaskCount();
filterTasks();
