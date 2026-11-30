const plannerData = {
  subjects: [],
  tasks: []
};

let editingSubjectIndex = null;
let editingTaskIndex = null;
const taskTypes = ['assignment', 'quiz', 'reviewer', 'exam'];
const taskPriorities = ['high', 'medium', 'low'];

// Load saved planner data from the browser, or use empty starter data.
function loadData() {
  const savedData = localStorage.getItem('studentStudyPlanner');

  if (!savedData) {
    return { subjects: [], tasks: [] };
  }

  try {
    const parsedData = JSON.parse(savedData);
    return {
      subjects: Array.isArray(parsedData.subjects) ? parsedData.subjects : [],
      tasks: Array.isArray(parsedData.tasks) ? parsedData.tasks : []
    };
  } catch (error) {
    return { subjects: [], tasks: [] };
  }
}

// Save the current planner data in the browser's localStorage.
function saveData(data) {
  localStorage.setItem('studentStudyPlanner', JSON.stringify(data));
}

// Update the progress bar and message from the task completion checkboxes.
function renderProgress() {
  const totalTasks = plannerData.tasks.length;
  const completedTasks = plannerData.tasks.filter((task) => task.done === true).length;
  const percentage = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);
  const progressTrack = document.querySelector('.progress-track');

  document.getElementById('progress-value').textContent = `${percentage}%`;
  document.getElementById('progress-text').textContent =
    `${completedTasks} of ${totalTasks} tasks done (${percentage}%)`;
  progressTrack.setAttribute('aria-valuenow', percentage);
  progressTrack.querySelector('.progress-fill').style.width = `${percentage}%`;
}

// Return today's date in the same format used by date inputs.
function getTodayDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Check whether a task is overdue and still unfinished.
function isTaskMissed(task) {
  return Boolean(task.dueDate && task.dueDate < getTodayDate() && task.done !== true);
}

// Refresh the bell count and its list of missed tasks.
function renderMissedReminder() {
  const today = getTodayDate();
  const missedTasks = plannerData.tasks
    .filter((task) => task.dueDate && task.dueDate < today && task.done !== true)
    .sort((first, second) => first.dueDate.localeCompare(second.dueDate));
  const missedCount = document.getElementById('missed-count');
  const missedList = document.getElementById('missed-list');
  const bellButton = document.getElementById('missed-bell');

  missedCount.textContent = missedTasks.length;
  bellButton.setAttribute(
    'aria-label',
    `Show ${missedTasks.length} missed ${missedTasks.length === 1 ? 'task' : 'tasks'}`
  );
  missedList.replaceChildren();

  if (missedTasks.length === 0) {
    const emptyMessage = document.createElement('li');
    emptyMessage.className = 'missed-empty';
    emptyMessage.textContent = 'No missed tasks. You are all caught up.';
    missedList.append(emptyMessage);
    return;
  }

  missedTasks.forEach((task) => {
    const item = document.createElement('li');
    const title = document.createElement('p');
    title.className = 'missed-task-title';
    title.textContent = task.title;
    const details = document.createElement('p');
    details.className = 'missed-task-details';
    details.textContent = `${task.subject || task.subjectName || 'No subject'} · Due ${formatDueDate(task.dueDate)}`;
    item.append(title, details);
    missedList.append(item);
  });
}

// Show or hide the list of missed tasks when the bell is clicked.
function toggleMissedList() {
  const bellButton = document.getElementById('missed-bell');
  const missedPopover = document.getElementById('missed-popover');
  missedPopover.hidden = !missedPopover.hidden;
  bellButton.setAttribute('aria-expanded', String(!missedPopover.hidden));
}

// Show a short message under the subject form.
function showSubjectMessage(message) {
  document.getElementById('subject-message').textContent = message;
}

// Make a button for one of the subject actions.
function makeSubjectButton(label, action, extraClass = '') {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `subject-action ${extraClass}`.trim();
  button.textContent = label;
  button.dataset.action = action;
  return button;
}

// Draw the current subjects as a list.
function renderSubjects() {
  const subjectList = document.getElementById('subject-list');
  subjectList.replaceChildren();

  plannerData.subjects.forEach((subject, index) => {
    const item = document.createElement('li');
    item.className = 'subject-item';

    if (editingSubjectIndex === index) {
      const editForm = document.createElement('form');
      editForm.className = 'edit-subject-form';
      editForm.dataset.index = index;

      const input = document.createElement('input');
      input.type = 'text';
      input.name = 'subjectName';
      input.value = subject;
      input.maxLength = 60;
      input.setAttribute('aria-label', `Edit ${subject}`);

      const actions = document.createElement('div');
      actions.className = 'edit-subject-actions';
      const saveButton = document.createElement('button');
      saveButton.type = 'submit';
      saveButton.className = 'primary-button';
      saveButton.textContent = 'Save';
      const cancelButton = makeSubjectButton('Cancel', 'cancel', 'cancel');
      actions.append(saveButton, cancelButton);
      editForm.append(input, actions);
      item.append(editForm);
      subjectList.append(item);
      input.focus();
      input.select();
      return;
    }

    const name = document.createElement('span');
    name.className = 'subject-name';
    name.textContent = subject;

    const actions = document.createElement('div');
    actions.className = 'subject-actions';
    const editButton = makeSubjectButton('Edit', 'edit');
    editButton.setAttribute('aria-label', `Edit ${subject}`);
    const deleteButton = makeSubjectButton('Delete', 'delete', 'delete');
    deleteButton.setAttribute('aria-label', `Delete ${subject}`);
    actions.append(editButton, deleteButton);
    item.append(name, actions);
    subjectList.append(item);
  });

  updateTaskSubjectOptions();
  renderTasks();
}

// Fill the task subject menu with the current subjects.
function updateTaskSubjectOptions() {
  const subjectSelect = document.getElementById('task-subject');
  const selectedSubject = subjectSelect.value;
  subjectSelect.replaceChildren();

  const prompt = document.createElement('option');
  prompt.value = '';
  prompt.textContent = plannerData.subjects.length ? 'Choose a subject' : 'Add a subject first';
  subjectSelect.append(prompt);

  plannerData.subjects.forEach((subject) => {
    const option = document.createElement('option');
    option.value = subject;
    option.textContent = subject;
    subjectSelect.append(option);
  });

  subjectSelect.value = plannerData.subjects.includes(selectedSubject) ? selectedSubject : '';
}

// Add a labeled input to a task form.
function addTaskFormField(form, labelText, field, fieldName) {
  const label = document.createElement('label');
  label.textContent = labelText;
  label.append(field);
  field.name = fieldName;
  form.append(label);
  return field;
}

// Turn a saved date into a friendly month, day, and year label.
function formatDueDate(dateValue) {
  if (!dateValue) {
    return 'Due date not set';
  }

  const [year, month, day] = dateValue.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(date);
}

// Build the inline form used to edit a task.
function createTaskEditForm(task, taskIndex) {
  const form = document.createElement('form');
  form.className = 'edit-task-form';
  form.dataset.index = taskIndex;

  const title = document.createElement('input');
  title.type = 'text';
  title.maxLength = 100;
  title.value = task.title || '';
  addTaskFormField(form, 'Task title', title, 'title');

  const dueDate = document.createElement('input');
  dueDate.type = 'date';
  dueDate.value = task.dueDate || '';
  dueDate.required = true;
  addTaskFormField(form, 'Due date', dueDate, 'dueDate');

  const row = document.createElement('div');
  row.className = 'task-form-row';
  const subjectLabel = document.createElement('label');
  subjectLabel.textContent = 'Subject';
  const subjectSelect = document.createElement('select');
  subjectSelect.name = 'subject';
  plannerData.subjects.forEach((subject) => {
    const option = document.createElement('option');
    option.value = subject;
    option.textContent = subject;
    subjectSelect.append(option);
  });
  subjectSelect.value = task.subject || task.subjectName || '';
  subjectLabel.append(subjectSelect);

  const typeLabel = document.createElement('label');
  typeLabel.textContent = 'Type';
  const typeSelect = document.createElement('select');
  typeSelect.name = 'type';
  taskTypes.forEach((type) => {
    const option = document.createElement('option');
    option.value = type;
    option.textContent = type[0].toUpperCase() + type.slice(1);
    typeSelect.append(option);
  });
  typeSelect.value = task.type || 'assignment';
  typeLabel.append(typeSelect);
  const priorityLabel = document.createElement('label');
  priorityLabel.textContent = 'Priority';
  const prioritySelect = document.createElement('select');
  prioritySelect.name = 'priority';
  taskPriorities.forEach((priority) => {
    const option = document.createElement('option');
    option.value = priority;
    option.textContent = priority[0].toUpperCase() + priority.slice(1);
    prioritySelect.append(option);
  });
  prioritySelect.value = task.priority || 'medium';
  priorityLabel.append(prioritySelect);
  row.append(subjectLabel, typeLabel, priorityLabel);
  form.append(row);

  const notes = document.createElement('textarea');
  notes.rows = 3;
  notes.maxLength = 500;
  notes.value = task.notes || '';
  addTaskFormField(form, 'Notes (optional)', notes, 'notes');

  const actions = document.createElement('div');
  actions.className = 'edit-task-actions';
  const saveButton = document.createElement('button');
  saveButton.type = 'submit';
  saveButton.className = 'primary-button';
  saveButton.textContent = 'Save';
  const cancelButton = makeSubjectButton('Cancel', 'cancel-edit', 'cancel');
  actions.append(saveButton, cancelButton);
  form.append(actions);
  return form;
}

// Draw all tasks in due date order and show each task's subject.
function renderTasks() {
  const taskList = document.getElementById('task-list');
  taskList.replaceChildren();
  const sortedTasks = plannerData.tasks
    .map((task, index) => ({ task, index }))
    .sort((first, second) => {
      const firstDate = first.task.dueDate || '9999-12-31';
      const secondDate = second.task.dueDate || '9999-12-31';
      return firstDate.localeCompare(secondDate) || first.index - second.index;
    });
  const selectedPriority = document.getElementById('task-priority-filter').value;
  const visibleTasks = sortedTasks.filter(({ task }) => (
    selectedPriority === 'all' || (task.priority || 'medium') === selectedPriority
  ));

  if (plannerData.tasks.length > 0 && visibleTasks.length === 0) {
    const message = document.createElement('p');
    message.className = 'no-tasks-match';
    message.textContent = 'No tasks match this priority.';
    taskList.append(message);
  }

  visibleTasks.forEach(({ task, index }) => {
    const item = document.createElement('article');
    item.className = 'task-item';
    item.dataset.index = index;
    item.classList.toggle('is-complete', task.done === true);
    item.classList.toggle('is-missed', isTaskMissed(task));

    if (editingTaskIndex === index) {
      item.append(createTaskEditForm(task, index));
      taskList.append(item);
      return;
    }

    const itemHeading = document.createElement('div');
    itemHeading.className = 'task-item-heading';
    const completionBox = document.createElement('input');
    completionBox.type = 'checkbox';
    completionBox.className = 'task-completion';
    completionBox.checked = task.done === true;
    completionBox.dataset.index = index;
    completionBox.setAttribute('aria-label', `Mark ${task.title} as done`);
    const textBlock = document.createElement('div');
    textBlock.className = 'task-text';
    const title = document.createElement('h3');
    title.className = 'task-item-title';
    title.textContent = task.title;
    const meta = document.createElement('div');
    meta.className = 'task-meta';
    const subject = document.createElement('span');
    subject.className = 'task-subject';
    subject.textContent = task.subject || task.subjectName || 'No subject';
    const type = document.createElement('span');
    type.className = 'task-type';
    type.textContent = task.type;
    const priority = task.priority || 'medium';
    const priorityLabel = document.createElement('span');
    priorityLabel.className = `task-priority priority-${priority}`;
    priorityLabel.textContent = priority[0].toUpperCase() + priority.slice(1);
    const dueDate = document.createElement('time');
    dueDate.className = 'task-due-date';
    dueDate.dateTime = task.dueDate || '';
    dueDate.textContent = formatDueDate(task.dueDate);
    meta.append(subject, type, priorityLabel, dueDate);
    textBlock.append(title, meta);

    const actions = document.createElement('div');
    actions.className = 'task-actions';
    const editButton = makeSubjectButton('Edit', 'edit-task');
    editButton.dataset.index = index;
    editButton.setAttribute('aria-label', `Edit ${task.title}`);
    const deleteButton = makeSubjectButton('Delete', 'delete-task', 'delete');
    deleteButton.dataset.index = index;
    deleteButton.setAttribute('aria-label', `Delete ${task.title}`);
    actions.append(editButton, deleteButton);
    itemHeading.append(completionBox, textBlock, actions);
    item.append(itemHeading);

    if (task.notes) {
      const notes = document.createElement('p');
      notes.className = 'task-notes';
      notes.textContent = task.notes;
      item.append(notes);
    }

    taskList.append(item);
  });

  renderProgress();
  renderMissedReminder();
}

// Add a task after checking its title and subject.
function addTask(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const title = form.elements.title.value.trim();
  const subject = form.elements.subject.value;
  const type = form.elements.type.value;
  const priority = form.elements.priority.value;
  const dueDate = form.elements.dueDate.value;

  if (!title) {
    showTaskMessage('Please enter a task title.');
    form.elements.title.focus();
    return;
  }

  if (!subject || !plannerData.subjects.includes(subject)) {
    showTaskMessage('Please choose a subject from your list.');
    form.elements.subject.focus();
    return;
  }

  if (!taskTypes.includes(type)) {
    showTaskMessage('Please choose a task type.');
    form.elements.type.focus();
    return;
  }

  if (!taskPriorities.includes(priority)) {
    showTaskMessage('Please choose a priority.');
    form.elements.priority.focus();
    return;
  }

  if (!dueDate) {
    showTaskMessage('Please choose a due date.');
    form.elements.dueDate.focus();
    return;
  }

  plannerData.tasks.push({
    title,
    subject,
    type,
    priority,
    dueDate,
    notes: form.elements.notes.value.trim(),
    done: false
  });
  saveData(plannerData);
  form.reset();
  showTaskMessage('Task added.');
  renderTasks();
  form.elements.title.focus();
}

// Show a short message under the task form.
function showTaskMessage(message) {
  document.getElementById('task-message').textContent = message;
}

// Save changes to an edited task.
function editTask(event) {
  event.preventDefault();
  const form = event.target;
  const taskIndex = Number(form.dataset.index);
  const title = form.elements.title.value.trim();
  const subject = form.elements.subject.value;
  const type = form.elements.type.value;
  const priority = form.elements.priority.value;
  const dueDate = form.elements.dueDate.value;

  if (!title) {
    showTaskMessage('Please enter a task title.');
    form.elements.title.focus();
    return;
  }

  if (!subject || !plannerData.subjects.includes(subject)) {
    showTaskMessage('Please choose a subject from your list.');
    form.elements.subject.focus();
    return;
  }

  if (!taskTypes.includes(type)) {
    showTaskMessage('Please choose a task type.');
    form.elements.type.focus();
    return;
  }

  if (!taskPriorities.includes(priority)) {
    showTaskMessage('Please choose a priority.');
    form.elements.priority.focus();
    return;
  }

  if (!dueDate) {
    showTaskMessage('Please choose a due date.');
    form.elements.dueDate.focus();
    return;
  }

  plannerData.tasks[taskIndex] = {
    ...plannerData.tasks[taskIndex],
    title,
    subject,
    type,
    priority,
    dueDate,
    notes: form.elements.notes.value.trim()
  };
  editingTaskIndex = null;
  saveData(plannerData);
  showTaskMessage('Task updated.');
  renderTasks();
}

// Handle clicks on task edit, delete, and cancel buttons.
function handleTaskActions(event) {
  const button = event.target.closest('button[data-action]');

  if (!button) {
    return;
  }

  const taskIndex = Number(button.dataset.index);

  if (button.dataset.action === 'edit-task') {
    editingTaskIndex = taskIndex;
    showTaskMessage('');
    renderTasks();
  }

  if (button.dataset.action === 'delete-task') {
    plannerData.tasks.splice(taskIndex, 1);
    editingTaskIndex = null;
    saveData(plannerData);
    showTaskMessage('Task deleted.');
    renderTasks();
  }

  if (button.dataset.action === 'cancel-edit') {
    editingTaskIndex = null;
    showTaskMessage('');
    renderTasks();
  }
}

// Save a task's checked state and refresh the progress display.
function handleTaskCompletion(event) {
  const checkbox = event.target;

  if (!checkbox.matches('.task-completion')) {
    return;
  }

  const taskIndex = Number(checkbox.dataset.index);
  plannerData.tasks[taskIndex].done = checkbox.checked;
  saveData(plannerData);
  checkbox.closest('.task-item').classList.toggle('is-complete', checkbox.checked);
  checkbox.closest('.task-item').classList.toggle('is-missed', isTaskMissed(plannerData.tasks[taskIndex]));
  renderProgress();
  renderMissedReminder();
}

// Add a subject after checking that its name is valid and unique.
function addSubject(event) {
  event.preventDefault();
  const input = document.getElementById('subject-name');
  const subjectName = input.value.trim();

  if (!subjectName) {
    showSubjectMessage('Please enter a subject name.');
    input.focus();
    return;
  }

  const nameAlreadyUsed = plannerData.subjects.some(
    (subject) => subject.toLowerCase() === subjectName.toLowerCase()
  );

  if (nameAlreadyUsed) {
    showSubjectMessage('That subject is already on your list. Try a different name.');
    input.focus();
    return;
  }

  plannerData.subjects.push(subjectName);
  saveData(plannerData);
  input.value = '';
  showSubjectMessage('Subject added.');
  renderSubjects();
  input.focus();
}

// Save an edited subject name after checking it.
function editSubject(event) {
  event.preventDefault();
  const editForm = event.target;
  const subjectIndex = Number(editForm.dataset.index);
  const input = editForm.elements.subjectName;
  const subjectName = input.value.trim();

  if (!subjectName) {
    showSubjectMessage('Please enter a subject name.');
    input.focus();
    return;
  }

  const nameAlreadyUsed = plannerData.subjects.some(
    (subject, index) => index !== subjectIndex && subject.toLowerCase() === subjectName.toLowerCase()
  );

  if (nameAlreadyUsed) {
    showSubjectMessage('That subject is already on your list. Try a different name.');
    input.focus();
    return;
  }

  const oldName = plannerData.subjects[subjectIndex];
  plannerData.subjects[subjectIndex] = subjectName;
  plannerData.tasks = plannerData.tasks.map((task) => {
    if (task.subject === oldName) {
      return { ...task, subject: subjectName };
    }
    if (task.subjectName === oldName) {
      return { ...task, subjectName };
    }
    return task;
  });
  editingSubjectIndex = null;
  saveData(plannerData);
  showSubjectMessage('Subject updated.');
  renderSubjects();
}

// Ask before removing a subject and its tasks.
function deleteSubject(subjectIndex) {
  const subjectName = plannerData.subjects[subjectIndex];
  const confirmed = window.confirm(`Delete "${subjectName}" and its tasks?`);

  if (!confirmed) {
    return;
  }

  plannerData.subjects.splice(subjectIndex, 1);
  plannerData.tasks = plannerData.tasks.filter((task) => (
    task.subject !== subjectName && task.subjectName !== subjectName
  ));
  saveData(plannerData);
  showSubjectMessage(`"${subjectName}" and its tasks were deleted.`);
  renderSubjects();
}

// Handle clicks on the edit, delete, and cancel buttons.
function handleSubjectActions(event) {
  const button = event.target.closest('button[data-action]');

  if (!button) {
    return;
  }

  const item = button.closest('.subject-item');
  const subjectIndex = Array.from(item.parentElement.children).indexOf(item);
  const action = button.dataset.action;

  if (action === 'edit') {
    editingSubjectIndex = subjectIndex;
    showSubjectMessage('');
    renderSubjects();
  }

  if (action === 'delete') {
    deleteSubject(subjectIndex);
  }

  if (action === 'cancel') {
    editingSubjectIndex = null;
    showSubjectMessage('');
    renderSubjects();
  }
}

const savedPlannerData = loadData();
plannerData.subjects = savedPlannerData.subjects.filter((subject) => typeof subject === 'string');
plannerData.tasks = savedPlannerData.tasks;

document.getElementById('subject-form').addEventListener('submit', addSubject);
document.getElementById('subject-list').addEventListener('click', handleSubjectActions);
document.getElementById('subject-list').addEventListener('submit', editSubject);
document.getElementById('task-form').addEventListener('submit', addTask);
document.getElementById('task-list').addEventListener('click', handleTaskActions);
document.getElementById('task-list').addEventListener('submit', editTask);
document.getElementById('task-list').addEventListener('change', handleTaskCompletion);
document.getElementById('task-priority-filter').addEventListener('change', renderTasks);
document.getElementById('missed-bell').addEventListener('click', toggleMissedList);
updateTaskSubjectOptions();
renderSubjects();
