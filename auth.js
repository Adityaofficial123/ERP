// ================================
// Firebase Authentication & Role-based Login
// ================================

// Import Firebase modules
import { signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js";
import { doc, getDoc, updateDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";

document.addEventListener("DOMContentLoaded", () => {
    setTimeout(() => {
        if (!window.firebaseAuth || !window.firebaseDb) {
            console.error("❌ Firebase not initialized properly");
            showError("Firebase initialization failed. Please refresh the page.");
            return;
        }
        initializeAuth();
    }, 1000);
});

function initializeAuth() {
    const auth = window.firebaseAuth;
    const db = window.firebaseDb;

    // Form elements
    const loginForm = document.getElementById("loginForm");
    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");
    const roleSelect = document.getElementById("role");
    const signInBtn = document.getElementById("signInBtn");
    const forgotPasswordLink = document.getElementById("forgotPasswordLink");

    // ======================
    // Auto redirect if already logged in
    // ======================
    onAuthStateChanged(auth, (user) => {
        if (user && (window.location.pathname.includes("index.html") || window.location.pathname === "/")) {
            checkUserRoleAndRedirect(user.uid);
        }
    });

    // ======================
    // Login form submit
    // ======================
    loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const email = emailInput.value.trim();
        const password = passwordInput.value.trim();
        const expectedRole = roleSelect.value;

        clearErrorStates();
        hideError();

        if (validateForm(email, password, expectedRole)) {
            await login(email, password, expectedRole);
        }
    });

    // ======================
    // Login with Firebase
    // ======================
    async function login(email, password, expectedRole) {
        try {
            setLoadingState(true);

            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            console.log("✅ Signed in:", user.email);

            // Fetch role from Firestore
            const userDoc = await getUserFromFirestore(user.uid);
            if (!userDoc) throw new Error("User profile not found. Contact admin.");

            const userRole = userDoc.role;

            // Role mismatch check
            if (userRole !== expectedRole) {
                await signOut(auth);
                throw new Error(`Access denied. You don't have ${expectedRole} privileges.`);
            }

            // Update last login
            await updateLastLogin(user.uid);

            // Redirect
            redirectToDashboard(userRole);

        } catch (error) {
            console.error("❌ Login error:", error);
            handleAuthError(error);
        } finally {
            setLoadingState(false);
        }
    }

    // ======================
    // Check user role and redirect (for auto-login)
    // ======================
    async function checkUserRoleAndRedirect(uid) {
        try {
            const userDoc = await getUserFromFirestore(uid);
            if (userDoc && userDoc.role) {
                redirectToDashboard(userDoc.role);
            }
        } catch (error) {
            console.error("Error checking user role:", error);
        }
    }

    // ======================
    // Fetch user role
    // ======================
    async function getUserFromFirestore(uid) {
        const ref = doc(db, "users", uid);
        const snap = await getDoc(ref);
        return snap.exists() ? snap.data() : null;
    }

    // ======================
    // Update last login
    // ======================
    async function updateLastLogin(uid) {
        try {
            await updateDoc(doc(db, "users", uid), { lastLogin: serverTimestamp() });
            console.log("⏳ Last login updated");
        } catch (err) {
            console.warn("⚠️ Failed to update last login:", err);
        }
    }

    // ======================
    // Redirect
    // ======================
    function redirectToDashboard(role) {
        const dashboards = {
            "student": "student-dashboard.html",
            "admin": "admin-dashboard.html",
            "teacher": "teacher-dashboard.html",  // you can add more roles
            "staff": "staff-dashboard.html"
        };

        if (dashboards[role]) {
            console.log(`➡️ Redirecting to ${role} dashboard`);
            window.location.href = dashboards[role];
        } else {
            showError("Invalid role. Contact administrator.");
        }
    }

    // ======================
    // Error Handling
    // ======================
    function handleAuthError(error) {
        let msg;
        switch (error.code) {
            case "auth/user-not-found": msg = "No account found with this email."; break;
            case "auth/wrong-password": msg = "Incorrect password."; break;
            case "auth/invalid-email": msg = "Invalid email format."; break;
            case "auth/user-disabled": msg = "Account disabled. Contact admin."; break;
            case "auth/too-many-requests": msg = "Too many failed attempts. Try later."; break;
            case "auth/network-request-failed": msg = "Network error. Check connection."; break;
            default: msg = error.message || "Login failed. Try again.";
        }
        showError(msg);
        loginForm.classList.add("shake");
        setTimeout(() => loginForm.classList.remove("shake"), 500);
    }

    // ======================
    // Validation
    // ======================
    function validateForm(email, password, role) {
        let valid = true, fields = [];

        if (!email || !isValidEmail(email)) { markFieldAsError(emailInput); fields.push("Valid email"); valid = false; }
        if (!password) { markFieldAsError(passwordInput); fields.push("Password"); valid = false; }
        if (!role) { markFieldAsError(roleSelect); fields.push("Role"); valid = false; }

        if (!valid) showError("Please provide: " + fields.join(", "));
        return valid;
    }

    function isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    // ======================
    // UI Helpers
    // ======================
    function setLoadingState(loading) {
        const btnText = signInBtn.querySelector(".btn-text");
        const spinner = signInBtn.querySelector(".loading-spinner");
        btnText.textContent = loading ? "Signing In..." : "Sign In";
        spinner.style.display = loading ? "inline-block" : "none";
        signInBtn.disabled = loading;
        signInBtn.style.opacity = loading ? "0.7" : "1";
    }

    function showError(msg) {
        const el = document.getElementById("errorMessage");
        el.textContent = msg;
        el.style.display = "block";
        setTimeout(hideError, 5000);
    }

    function hideError() {
        document.getElementById("errorMessage").style.display = "none";
    }

    function markFieldAsError(field) {
        field.classList.add("error");
        setTimeout(() => field.classList.remove("error"), 3000);
    }

    function clearErrorStates() {
        [emailInput, passwordInput, roleSelect].forEach(f => f.classList.remove("error"));
    }

    // ======================
    // Forgot Password (basic)
    // ======================
    forgotPasswordLink.addEventListener("click", (e) => {
        e.preventDefault();
        alert("Password reset feature will be added soon.\nPlease contact admin for now.");
    });

    // ======================
    // UX Enhancements
    // ======================
    emailInput.focus();
    [emailInput, passwordInput, roleSelect].forEach((input, i, arr) => {
        input.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
                e.preventDefault();
                i === arr.length - 1 ? loginForm.dispatchEvent(new Event("submit")) : arr[i + 1].focus();
            }
        });
    });

    console.log("✅ Firebase Auth Ready");
}
