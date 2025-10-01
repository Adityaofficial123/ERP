// admin.js
import { getAuth, signOut } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js";
import { getFirestore, doc, setDoc, serverTimestamp, collection } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";

const auth = window.firebaseAuth;
const db = window.firebaseDb;

// Handle new student form
document.getElementById("newStudentForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const name = document.getElementById("studentName").value.trim();
  const email = document.getElementById("studentEmail").value.trim();
  const branch = document.getElementById("studentBranch").value.trim();
  const year = document.getElementById("studentYear").value.trim();
  const roll = document.getElementById("studentRoll").value.trim();

  try {
    // For now, admin must create the Auth user manually in Firebase console.
    // Once student UID is generated, paste it here or fetch later.
    const fakeUid = "TEMP-" + Date.now(); // temporary ID until Auth is created

    // Create user doc
    const userRef = doc(collection(db, "users"), fakeUid);
    await setDoc(userRef, {
      uid: fakeUid,
      email: email,
      name: name,
      role: "student",
      createdAt: serverTimestamp(),
    });

    // Create student profile
    const studentRef = doc(collection(db, "students"), fakeUid);
    await setDoc(studentRef, {
      personalInfo: {
        name: name,
        email: email,
        branch: branch,
        year: year,
        rollNo: roll,
      },
      academicInfo: {
        course: "B.Tech",
        admissionYear: new Date().getFullYear(),
      }
    });

    document.getElementById("status").innerText = `✅ Student ${name} created successfully!`;
  } catch (err) {
    console.error(err);
    document.getElementById("status").innerText = "❌ Error: " + err.message;
  }
});

// Logout
document.getElementById("logoutBtn").addEventListener("click", () => {
  signOut(auth).then(() => {
    window.location.href = "index.html";
  }).catch(error => {
    console.error("Logout failed:", error);
  });
});
