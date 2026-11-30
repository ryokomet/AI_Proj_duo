const plannerData = {
  subjects: [],
  tasks: []
};

// Load saved planner data from the browser, or use the empty starter data.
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

const savedPlannerData = loadData();
plannerData.subjects = savedPlannerData.subjects;
plannerData.tasks = savedPlannerData.tasks;
