// ======================
// CONFIG
// ======================

// Change this when you host online, e.g. https://your-backend.onrender.com
const API_BASE = "https://madarsa-backend-6dbe.onrender.com";

// ======================
// AUTH HELPERS
// ======================

function getAuthHeaders() {
  const token = localStorage.getItem("authToken");
  return {
    "Content-Type": "application/json",
    "Authorization": "Bearer " + token
  };
}

function checkAuth() {
  const token = localStorage.getItem("authToken");
  const path = window.location.pathname;

  const isLoginPage = path.endsWith("login.html") || path.endsWith("/");

  if (!token && !isLoginPage) {
    // Not logged in → go to login
    window.location.href = "login.html";
  }

  if (token && isLoginPage) {
    // Logged in → go to dashboard
    window.location.href = "index.html";
  }
}


// ======================
// LOGIN (SERVER)
// ======================

function login(e) {
  e.preventDefault();

  const username = document.getElementById("adminUsername").value;
  const password = document.getElementById("adminPassword").value;

  fetch(`${API_BASE}/api/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password })
  })
    .then(res => {
      if (!res.ok) throw new Error("Login failed");
      return res.json();
    })
    .then(data => {
      localStorage.setItem("authToken", data.token);
      window.location.href = "index.html";
    })
    .catch(() => {
      const el = document.getElementById("loginError");
      if (el) el.textContent = "Invalid username or password";
    });
}

// ======================
// API HELPERS
// ======================

async function fetchStudents() {
  const res = await fetch(`${API_BASE}/api/students`, { headers: getAuthHeaders() });
  if (!res.ok) throw new Error("Failed to load students");
  return await res.json();
}

async function fetchTeachers() {
  const res = await fetch(`${API_BASE}/api/teachers`, { headers: getAuthHeaders() });
  if (!res.ok) throw new Error("Failed to load teachers");
  return await res.json();
}

// ======================
// STUDENTS
// ======================

// Add or Update student
async function addStudent(e) {
  e.preventDefault();

  const payload = {
    name: document.getElementById("studentName").value,
    father: document.getElementById("fatherName").value,
    aadhar: document.getElementById("aadhar").value,
    dob: document.getElementById("dob").value,
    studentClass: document.getElementById("studentClass").value,
    phone: document.getElementById("phone").value,
    hifz: document.getElementById("hifzStatus").value
  };

  const editId = sessionStorage.getItem("editStudentId");

  if (editId) {
    await fetch(`${API_BASE}/api/students/${editId}`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify({ ...payload, qualified: false })
    });
    sessionStorage.removeItem("editStudentId");
  } else {
    await fetch(`${API_BASE}/api/students`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
  }

  window.location.href = "students.html";
}

// Render normal students
async function renderStudents() {
  const table = document.getElementById("studentsTable");
  if (!table) return;

  table.innerHTML = "";
  try {
    const students = await fetchStudents();

    students.forEach(s => {
      if (s.qualified) return;

      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${s.name}</td>
        <td>${s.father}</td>
        <td>${s.aadhar || ""}</td>
        <td>${s.dob || ""}</td>
        <td>${s.studentClass || ""}</td>
        <td>${s.phone || ""}</td>
        <td>
          <button onclick="editStudent(${s.id})">Edit</button>
          <button onclick="markQualified(${s.id})">Qualify</button>
          <button onclick="deleteStudent(${s.id})">Delete</button>
        </td>
      `;
      table.appendChild(row);
    });
  } catch (e) {
    console.error("Render students error:", e);
  }
}

// Render qualified students
async function renderQualified() {
  const table = document.getElementById("qualifiedTable");
  if (!table) return;

  table.innerHTML = "";
  const students = await fetchStudents();

  students.forEach(s => {
    if (!s.qualified) return;

    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${s.name}</td>
      <td>${s.father}</td>
      <td>${s.aadhar || ""}</td>
      <td>${s.dob || ""}</td>
      <td>${s.studentClass || ""}</td>
      <td>${s.phone || ""}</td>
      <td>
        <button onclick="editStudent(${s.id})">Edit</button>
        <button onclick="deleteStudent(${s.id})">Delete</button>
      </td>
    `;
    table.appendChild(row);
  });
}

// Delete student
async function deleteStudent(id) {
  await fetch(`${API_BASE}/api/students/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders()
  });
  renderStudents();
  renderQualified();
}

// Mark as qualified
async function markQualified(id) {
  const students = await fetchStudents();
  const s = students.find(x => x.id === id);
  if (!s) return;

  await fetch(`${API_BASE}/api/students/${id}`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify({
      name: s.name,
      father: s.father,
      aadhar: s.aadhar,
      dob: s.dob,
      studentClass: s.studentClass,
      phone: s.phone,
      hifz: s.hifz,
      qualified: true
    })
  });

  renderStudents();
  renderQualified();
}

// Edit student
function editStudent(id) {
  sessionStorage.setItem("editStudentId", id);
  window.location.href = "add-student.html";
}

// Load student into form if editing
async function loadStudentForEdit() {
  const editId = sessionStorage.getItem("editStudentId");
  if (!editId) return;

  const students = await fetchStudents();
  const s = students.find(x => x.id === Number(editId));
  if (!s) return;

  document.getElementById("studentName").value = s.name || "";
  document.getElementById("fatherName").value = s.father || "";
  document.getElementById("aadhar").value = s.aadhar || "";
  document.getElementById("dob").value = s.dob || "";
  document.getElementById("studentClass").value = s.studentClass || "";
  document.getElementById("phone").value = s.phone || "";
  document.getElementById("hifzStatus").value = s.hifz || "Not Started";
}

// Search students
async function searchStudents() {
  const q = document.getElementById("studentSearch").value.toLowerCase();
  const table = document.getElementById("studentsTable");
  if (!table) return;

  table.innerHTML = "";
  const students = await fetchStudents();

  students.forEach(s => {
    if (s.qualified) return;

    const text = (
  s.name + s.father + (s.aadhar||"") + (s.dob||"") + (s.studentClass||"") + (s.phone||"")
).toLowerCase();


    if (text.includes(q)) {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${s.name}</td>
        <td>${s.father}</td>
        <td>${s.aadhar || ""}</td>
        <td>${s.dob || ""}</td>
        <td>${s.studentClass || ""}</td>
        <td>${s.phone || ""}</td>
        <td>
          <button onclick="editStudent(${s.id})">Edit</button>
          <button onclick="markQualified(${s.id})">Qualify</button>
          <button onclick="deleteStudent(${s.id})">Delete</button>
        </td>
      `;
      table.appendChild(row);
    }
  });
}

// ======================
// TEACHERS
// ======================

async function renderTeachers() {
  const table = document.getElementById("teachersTable");
  if (!table) return;

  table.innerHTML = "";
  const teachers = await fetchTeachers();

  teachers.forEach(t => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${t.name}</td>
      <td>${t.phone || ""}</td>
      <td>${t.salary || ""}</td>
      <td>
        <button onclick="editTeacher(${t.id})">Edit</button>
        <button onclick="deleteTeacher(${t.id})">Delete</button>
      </td>
    `;
    table.appendChild(row);
  });
}

async function addTeacher(e) {
  e.preventDefault();

  const payload = {
    name: document.getElementById("teacherName").value,
    phone: document.getElementById("teacherPhone").value,
    salary: document.getElementById("teacherSalary").value
  };

  const editId = sessionStorage.getItem("editTeacherId");

  if (editId) {
    await fetch(`${API_BASE}/api/teachers/${editId}`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    sessionStorage.removeItem("editTeacherId");
  } else {
    await fetch(`${API_BASE}/api/teachers`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
  }

  window.location.href = "teachers.html";
}

async function deleteTeacher(id) {
  await fetch(`${API_BASE}/api/teachers/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders()
  });
  renderTeachers();
}

function editTeacher(id) {
  sessionStorage.setItem("editTeacherId", id);
  window.location.href = "add-teacher.html";
}

async function loadTeacherForEdit() {
  const editId = sessionStorage.getItem("editTeacherId");
  if (!editId) return;

  const teachers = await fetchTeachers();
  const t = teachers.find(x => x.id === Number(editId));
  if (!t) return;

  document.getElementById("teacherName").value = t.name || "";
  document.getElementById("teacherPhone").value = t.phone || "";
  document.getElementById("teacherSalary").value = t.salary || "";
}

// ======================
// DASHBOARD COUNTS
// ======================

async function updateDashboardCounts() {
  try {
    const students = await fetchStudents();
    const activeStudents = students.filter(s => !s.qualified);

    const teachers = await fetchTeachers();

    const studentEl = document.getElementById("totalStudents");
    const teacherEl = document.getElementById("totalTeachers");

    if (studentEl) studentEl.textContent = activeStudents.length;
    if (teacherEl) teacherEl.textContent = teachers.length;
  } catch (e) {
    console.error("Dashboard count error:", e);
  }
}

// ======================
// BACKUP / RESTORE
// ======================

async function exportBackup() {
  const res = await fetch(`${API_BASE}/api/backup`, { headers: getAuthHeaders() });
  const data = await res.json();

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "madarsa-backup.json";
  a.click();
}

async function importBackup() {
  const fileInput = document.getElementById("importFile");
  const file = fileInput.files[0];
  if (!file) return;

  const text = await file.text();
  const data = JSON.parse(text);

  await fetch(`${API_BASE}/api/restore`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(data)
  });

  alert("Backup restored successfully!");
  updateDashboardCounts();
  renderStudents();
  renderQualified();
  renderTeachers();
}

// ======================
// ON LOAD
// ======================

document.addEventListener("DOMContentLoaded", function () {
  checkAuth();

  const path = window.location.pathname.toLowerCase();

  // If we are on login page, DO NOTHING ELSE
  if (path.endsWith("login.html")) {
    console.log("On login page, skipping API calls");
    return;
  }

  // Only dashboard pages reach here
  renderStudents();
  renderQualified();
  renderTeachers();
  loadStudentForEdit();
  loadTeacherForEdit();
  updateDashboardCounts();
});



// ======================
// CHANGE PASSWORD (SERVER)
// ======================

async function changePassword(e) {
  e.preventDefault();

  const oldPassword = document.getElementById("oldPassword").value;
  const newPassword = document.getElementById("newPassword").value;
  const confirmPassword = document.getElementById("confirmPassword").value;

  const msgEl = document.getElementById("changePassMsg");

  if (newPassword !== confirmPassword) {
    msgEl.textContent = "❌ New passwords do not match";
    msgEl.style.color = "red";
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/api/change-password`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ oldPassword, newPassword })
    });

    const data = await res.json();

    if (!res.ok) {
      msgEl.textContent = "❌ " + (data.error || "Failed to change password");
      msgEl.style.color = "red";
      return;
    }

    msgEl.textContent = "✅ Password changed successfully. Please login again.";
    msgEl.style.color = "green";

    // Force logout after change
    setTimeout(() => {
      logout();
    }, 1500);

  } catch (err) {
    msgEl.textContent = "❌ Server error. Try again.";
    msgEl.style.color = "red";
  }
}
