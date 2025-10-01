import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js";
import { doc, getDoc, collection, getDocs } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";

const auth = window.firebaseAuth;
const db = window.firebaseDb;

onAuthStateChanged(auth, async (user) => {
  if (user) {
    console.log("User logged in:", user.uid);
    const studentDocRef = doc(db, "students", user.uid);
    await fetchAndDisplayStudentData(studentDocRef);
  } else {
    console.log("User logged out, redirecting...");
    window.location.href = "index.html";
  }
});

async function fetchAndDisplayStudentData(studentDocRef) {
  try {
    // 1. Fetch Profile
    const profileSnap = await getDoc(studentDocRef);
    if (profileSnap.exists()) {
      renderProfile(profileSnap.data());
    } else {
      console.error("Student document not found!");
      return;
    }

    // 2. Fetch Payments
    const paymentsSnap = await getDocs(collection(studentDocRef, "payments"));
    renderTable(paymentsSnap, "payments-table", renderPaymentRow);

    // 3. Fetch Library History
    const librarySnap = await getDocs(collection(studentDocRef, "library"));
    renderTable(librarySnap, "library-table", renderLibraryRow);

    // 4. Fetch Results
    const resultsSnap = await getDocs(collection(studentDocRef, "results"));
    renderResults(resultsSnap);

    // 5. Fetch Applications
    const applicationsSnap = await getDocs(collection(studentDocRef, "applications"));
    renderTable(applicationsSnap, "applications-table", renderApplicationRow);

  } catch (error) {
    console.error("Error fetching student data:", error);
  }
}

function renderProfile(data) {
  document.getElementById("studentName").textContent = data.name;
  const content = `
    <p><strong>Student ID:</strong> ${data.studentId}</p>
    <p><strong>Email:</strong> ${data.email}</p>
    <p><strong>Phone:</strong> ${data.phone}</p>
    <p><strong>Program:</strong> ${data.program}</p>
    <p><strong>Admission Year:</strong> ${data.admissionYear}</p>
  `;
  document.getElementById("profile-content").innerHTML = content;
}

function renderTable(snapshot, tableId, rowRenderer) {
  const tableBody = document.querySelector(`#${tableId} tbody`);
  if (!tableBody) return;
  tableBody.innerHTML = ""; // Clear existing rows
  snapshot.forEach(doc => {
    tableBody.appendChild(rowRenderer(doc.data()));
  });
}

function renderPaymentRow(data) {
  const row = document.createElement("tr");
  row.innerHTML = `
    <td>${data.date.toDate().toLocaleDateString()}</td>
    <td>${data.type}</td>
    <td>₹${data.amount.toLocaleString()}</td>
    <td><span class="status status-${data.status}">${data.status}</span></td>
    <td>${data.transactionId}</td>
  `;
  return row;
}

function renderLibraryRow(data) {
  const row = document.createElement("tr");
  row.innerHTML = `
    <td>${data.bookTitle}</td>
    <td>${data.issueDate.toDate().toLocaleDateString()}</td>
    <td>${data.dueDate.toDate().toLocaleDateString()}</td>
    <td>${data.returnDate ? data.returnDate.toDate().toLocaleDateString() : 'Not Returned'}</td>
    <td>₹${data.fine}</td>
  `;
  return row;
}

function renderApplicationRow(data) {
  const row = document.createElement("tr");
  row.innerHTML = `
    <td>${data.appliedOn.toDate().toLocaleDateString()}</td>
    <td>${data.type}</td>
    <td><span class="status status-${data.status}">${data.status}</span></td>
  `;
  return row;
}

function renderResults(snapshot) {
  const container = document.getElementById("results-content");
  container.innerHTML = "";
  snapshot.forEach(doc => {
    const data = doc.data();
    const semId = doc.id;
    let gradesHtml = Object.entries(data.grades).map(([course, grade]) => `<li>${course}: <strong>${grade}</strong></li>`).join('');
    
    const resultCard = document.createElement('div');
    resultCard.className = 'result-card';
    resultCard.innerHTML = `
      <h3>Semester: ${semId.toUpperCase()}</h3>
      <p><strong>SGPA:</strong> ${data.sgpa}</p>
      <ul>${gradesHtml}</ul>
      <small>Declared on: ${data.declaredOn.toDate().toLocaleDateString()}</small>
    `;
    container.appendChild(resultCard);
  });
}

document.getElementById("logoutBtn").addEventListener("click", () => {
  signOut(auth).catch(error => console.error("Logout failed:", error));
});
