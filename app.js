const plannerData = {
  subjects: [],
  tasks: []
};

let editingSubjectIndex = null;
let editingTaskIndex = null;
const taskTypes = ['assignment', 'quiz', 'reviewer', 'exam'];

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
  row.append(subjectLabel, typeLabel);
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

// Draw tasks in groups labeled with their subject names.
function renderTasks() {
  const taskList = document.getElementById('task-list');
  taskList.replaceChildren();

  plannerData.subjects.forEach((subject) => {
    const matchingTasks = plannerData.tasks
      .map((task, index) => ({ task, index }))
      .filter(({ task }) => (task.subject || task.subjectName) === subject);

    if (!matchingTasks.length) {
      return;
    }

    const group = document.createElement('section');
    group.className = 'task-group';
    const heading = document.createElement('h3');
    heading.textContent = subject;
    const list = document.createElement('ul');
    list.className = 'task-group-list';

    matchingTasks.forEach(({ task, index }) => {
      const item = document.createElement('li');
      item.className = 'task-item';
      item.dataset.index = index;

      if (editingTaskIndex === index) {
        item.append(createTaskEditForm(task, index));
        list.append(item);
        return;
      }

      const itemHeading = document.createElement('div');
      itemHeading.className = 'task-item-heading';
      const textBlock = document.createElement('div');
      const title = document.createElement('h4');
      title.className = 'task-item-title';
      title.textContent = task.title;
      const type = document.createElement('span');
      type.className = 'task-type';
      type.textContent = task.type;
      textBlock.append(title, type);

      const actions = document.createElement('div');
      actions.className = 'task-actions';
      const editButton = makeSubjectButton('Edit', 'edit-task');
      editButton.dataset.index = index;
      editButton.setAttribute('aria-label', `Edit ${task.title}`);
      const deleteButton = makeSubjectButton('Delete', 'delete-task', 'delete');
      deleteButton.dataset.index = index;
      deleteButton.setAttribute('aria-label', `Delete ${task.title}`);
      actions.append(editButton, deleteButton);
      itemHeading.append(textBlock, actions);
      item.append(itemHeading);

      if (task.notes) {
        const notes = document.createElement('p');
        notes.className = 'task-notes';
        notes.textContent = task.notes;
        item.append(notes);
      }

      list.append(item);
    });

    group.append(heading, list);
    taskList.append(group);
  });
}

// Add a task after checking its title and subject.
function addTask(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const title = form.elements.title.value.trim();
  const subject = form.elements.subject.value;
  const type = form.elements.type.value;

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

  plannerData.tasks.push({
    title,
    subject,
    type,
    notes: form.elements.notes.value.trim()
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

  plannerData.tasks[taskIndex] = {
    ...plannerData.tasks[taskIndex],
    title,
    subject,
    type,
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
updateTaskSubjectOptions();
renderSubjects();
