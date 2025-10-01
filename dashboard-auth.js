// Dashboard Authentication Guard
// Include this script in your dashboard pages (student-dashboard.html, admin-dashboard.html)

import { onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js';
import { doc, getDoc } from 'https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js';

// Wait for Firebase to be initialized
setTimeout(() => {
    if (!window.firebaseAuth || !window.firebaseDb) {
        console.error('Firebase not initialized');
        redirectToLogin();
        return;
    }
    
    initializeDashboardAuth();
}, 1000);

function initializeDashboardAuth() {
    const auth = window.firebaseAuth;
    const db = window.firebaseDb;
    
    // Get current page to determine required role
    const currentPage = window.location.pathname;
    let requiredRole = '';
    
    if (currentPage.includes('student-dashboard')) {
        requiredRole = 'student';
    } else if (currentPage.includes('admin-dashboard')) {
        requiredRole = 'admin';
    }
    
    // Check authentication state
    onAuthStateChanged(auth, async (user) => {
        if (!user) {
            // No user is signed in, redirect to login
            console.log('No user authenticated, redirecting to login');
            redirectToLogin();
            return;
        }
        
        try {
            // User is signed in, verify their role
            const userDoc = await getUserFromFirestore(user.uid);
            
            if (!userDoc) {
                console.log('User document not found');
                await signOut(auth);
                redirectToLogin();
                return;
            }
            
            // Check if user has the required role for this dashboard
            if (requiredRole && userDoc.role !== requiredRole) {
                console.log(`Access denied. Required: ${requiredRole}, User has: ${userDoc.role}`);
                alert(`Access denied. You don't have ${requiredRole} privileges.`);
                await signOut(auth);
                redirectToLogin();
                return;
            }
            
            // User is authenticated and has correct role
            console.log(`User ${user.email} authenticated successfully for ${userDoc.role} dashboard`);
            
            // Initialize dashboard with user data
            initializeDashboard(user, userDoc);
            
        } catch (error) {
            console.error('Error verifying user:', error);
            alert('Error verifying your account. Please login again.');
            await signOut(auth);
            redirectToLogin();
        }
    });
    
    // Get user document from Firestore
    async function getUserFromFirestore(uid) {
        try {
            const userDocRef = doc(db, 'users', uid);
            const userDocSnap = await getDoc(userDocRef);
            
            if (userDocSnap.exists()) {
                return userDocSnap.data();
            } else {
                return null;
            }
        } catch (error) {
            console.error('Error fetching user document:', error);
            throw error;
        }
    }
    
    // Initialize dashboard with user data
    function initializeDashboard(user, userData) {
        // Update dashboard with user information
        const welcomeElement = document.getElementById('welcomeMessage');
        const userNameElement = document.getElementById('userName');
        const userEmailElement = document.getElementById('userEmail');
        const userRoleElement = document.getElementById('userRole');
        
        if (welcomeElement) {
            welcomeElement.textContent = `Welcome, ${userData.name || user.email}!`;
        }
        
        if (userNameElement) {
            userNameElement.textContent = userData.name || 'N/A';
        }
        
        if (userEmailElement) {
            userEmailElement.textContent = user.email;
        }
        
        if (userRoleElement) {
            userRoleElement.textContent = userData.role.charAt(0).toUpperCase() + userData.role.slice(1);
        }
        
        // Set up logout functionality
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', async () => {
                try {
                    await signOut(auth);
                    console.log('User signed out successfully');
                    redirectToLogin();
                } catch (error) {
                    console.error('Error signing out:', error);
                    alert('Error signing out. Please try again.');
                }
            });
        }
        
        // Hide loading screen if present
        const loadingScreen = document.getElementById('loadingScreen');
        if (loadingScreen) {
            loadingScreen.style.display = 'none';
        }
        
        // Show main content
        const mainContent = document.getElementById('mainContent');
        if (mainContent) {
            mainContent.style.display = 'block';
        }
    }
    
    // Redirect to login page
    function redirectToLogin() {
        window.location.href = 'index.html';
    }
}

console.log('Dashboard authentication guard loaded');