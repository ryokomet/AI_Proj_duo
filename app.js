const plannerData = {
  subjects: [],
  tasks: []
};

let editingSubjectIndex = null;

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
renderSubjects();
