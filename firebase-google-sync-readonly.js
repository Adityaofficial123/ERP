// Firebase-Google Sheets READ-ONLY Integration for SIH ERP
// This creates unified dashboards by reading from Google Sheets

// Using global Firebase objects injected by the hosting page (window.db, window.collection, window.getDocs)
// Do not use module imports here.

class FirebaseGoogleReadOnlySync {
  constructor() {
    this.googleIntegration = window.googleIntegration;
    this.isInitialized = false;
  }

  // Initialize the read-only sync system
  async initialize() {
    try {
      if (!this.googleIntegration) {
        console.error('❌ Google Integration not found. Make sure google-config.js is loaded.');
        return false;
      }
      
      this.isInitialized = true;
      console.log('✅ Firebase-Google Read-Only Sync initialized');
      return true;
    } catch (error) {
      console.error('❌ Failed to initialize Firebase-Google Read-Only Sync:', error);
      return false;
    }
  }

  // Get unified dashboard data from both Firebase and Google Sheets
  async getUnifiedDashboardData() {
    try {
      if (!this.isInitialized) {
        await this.initialize();
      }

      console.log('📊 Fetching unified dashboard data...');

      // Get data from both sources in parallel
      const [firebaseStats, googleSheetsData] = await Promise.all([
        this.getFirebaseStats(),
        this.getGoogleSheetsData()
      ]);

      const unifiedData = {
        timestamp: new Date().toISOString(),
        firebase: firebaseStats,
        googleSheets: googleSheetsData,
        summary: {
          totalStudentsFirebase: firebaseStats.totalStudents,
          totalStudentsGoogleSheets: googleSheetsData.students.length,
          isDataSynced: firebaseStats.totalStudents === googleSheetsData.students.length
        }
      };

      console.log('✅ Unified dashboard data ready:', unifiedData.summary);
      return unifiedData;
    } catch (error) {
      console.error('❌ Error getting unified dashboard data:', error);
      return null;
    }
  }

  // Get Firebase statistics
  async getFirebaseStats() {
    try {
      // Guard: if page didn't expose Firebase globals, return empty stats to avoid runtime errors
      if (!window.db || typeof window.collection !== 'function' || typeof window.getDocs !== 'function') {
        console.warn('Firebase globals not found; returning empty stats (demo/read-only page)');
        return {
          totalStudents: 0,
          activeStudents: 0,
          programBreakdown: {},
          yearBreakdown: {},
          source: 'Firebase',
          lastUpdated: new Date().toISOString()
        };
      }

      const studentsRef = window.collection(window.db, "students");
      const querySnapshot = await window.getDocs(studentsRef);
      
      let activeStudents = 0;
      let programBreakdown = {};
      let yearBreakdown = {};

      querySnapshot.forEach(doc => {
        const data = doc.data();
        const status = (data.status || '').toString().toLowerCase();
        if (status === 'active') activeStudents++;
        
        const program = data.program || 'Unknown';
        const year = data.admissionYear || 'Unknown';
        
        programBreakdown[program] = (programBreakdown[program] || 0) + 1;
        yearBreakdown[year] = (yearBreakdown[year] || 0) + 1;
      });

      return {
        totalStudents: querySnapshot.size,
        activeStudents,
        programBreakdown,
        yearBreakdown,
        source: 'Firebase',
        lastUpdated: new Date().toISOString()
      };
    } catch (error) {
      console.error('❌ Error getting Firebase stats:', error);
      return { totalStudents: 0, activeStudents: 0, programBreakdown: {}, yearBreakdown: {} };
    }
  }

  // Get Google Sheets data (READ-ONLY)
  async getGoogleSheetsData() {
    try {
      // Read students from Google Sheets
      const students = await this.googleIntegration.getStudentsFromSheets();
      
      let activeStudents = 0;
      let programBreakdown = {};
      let yearBreakdown = {};

      students.forEach(student => {
        // Assuming columns: ID, Name, Email, Program, Department, Year, Semester, Phone, Status, Created
        const status = student[8] || 'Unknown';
        const program = student[3] || 'Unknown';
        const year = student[5] || 'Unknown';
        
        if (status === 'Active') activeStudents++;
        
        programBreakdown[program] = (programBreakdown[program] || 0) + 1;
        yearBreakdown[year] = (yearBreakdown[year] || 0) + 1;
      });

      return {
        students,
        totalStudents: students.length,
        activeStudents,
        programBreakdown,
        yearBreakdown,
        source: 'Google Sheets',
        lastUpdated: new Date().toISOString()
      };
    } catch (error) {
      console.error('❌ Error getting Google Sheets data:', error);
      return { students: [], totalStudents: 0, activeStudents: 0, programBreakdown: {}, yearBreakdown: {} };
    }
  }

  // Generate faculty-friendly report from Google Sheets
  async generateFacultyReport() {
    try {
      const googleData = await this.getGoogleSheetsData();
      
      const report = {
        title: 'Faculty Dashboard Report',
        generatedAt: new Date().toLocaleString(),
        summary: {
          totalStudents: googleData.totalStudents,
          activeStudents: googleData.activeStudents,
          inactiveStudents: googleData.totalStudents - googleData.activeStudents
        },
        programWise: googleData.programBreakdown,
        yearWise: googleData.yearBreakdown,
        recentStudents: googleData.students.slice(-10) // Last 10 students
      };

      console.log('📋 Faculty report generated:', report.summary);
      return report;
    } catch (error) {
      console.error('❌ Error generating faculty report:', error);
      return null;
    }
  }

  // Check data consistency between Firebase and Google Sheets
  async checkDataConsistency() {
    try {
      const unifiedData = await this.getUnifiedDashboardData();
      
      if (!unifiedData) {
        return { isConsistent: false, message: 'Failed to fetch data' };
      }

      const firebaseCount = unifiedData.firebase.totalStudents;
      const googleCount = unifiedData.googleSheets.totalStudents;
      const difference = Math.abs(firebaseCount - googleCount);

      return {
        isConsistent: difference === 0,
        firebaseCount,
        googleCount,
        difference,
        message: difference === 0 
          ? '✅ Data is perfectly synchronized'
          : `⚠️ ${difference} records difference between Firebase and Google Sheets`
      };
    } catch (error) {
      console.error('❌ Error checking data consistency:', error);
      return { isConsistent: false, message: 'Error checking consistency' };
    }
  }

  // Get real-time dashboard widget data
  async getDashboardWidgets() {
    try {
      const unifiedData = await this.getUnifiedDashboardData();
      
      if (!unifiedData) return [];

      const widgets = [
        {
          title: 'Total Students (Firebase)',
          value: unifiedData.firebase.totalStudents,
          icon: '👥',
          color: '#3b82f6',
          source: 'Firebase'
        },
        {
          title: 'Total Students (Google Sheets)',
          value: unifiedData.googleSheets.totalStudents,
          icon: '📊',
          color: '#10b981',
          source: 'Google Sheets'
        },
        {
          title: 'Active Students',
          value: unifiedData.firebase.activeStudents,
          icon: '✅',
          color: '#059669',
          source: 'Firebase'
        },
        {
          title: 'Data Sync Status',
          value: unifiedData.summary.isDataSynced ? 'Synced' : 'Out of Sync',
          icon: unifiedData.summary.isDataSynced ? '🔄' : '⚠️',
          color: unifiedData.summary.isDataSynced ? '#10b981' : '#f59e0b',
          source: 'System'
        }
      ];

      return widgets;
    } catch (error) {
      console.error('❌ Error getting dashboard widgets:', error);
      return [];
    }
  }

  // Test the read-only integration
  async testReadOnlyIntegration() {
    console.log('🧪 Testing Firebase-Google Read-Only Integration...');
    
    try {
      const consistency = await this.checkDataConsistency();
      const widgets = await this.getDashboardWidgets();
      const facultyReport = await this.generateFacultyReport();

      const testResults = {
        consistencyCheck: consistency.isConsistent,
        widgetsLoaded: widgets.length > 0,
        facultyReportGenerated: facultyReport !== null,
        overallSuccess: consistency.isConsistent && widgets.length > 0 && facultyReport !== null
      };

      if (testResults.overallSuccess) {
        console.log('✅ Read-Only Integration test PASSED!');
        console.log('📊 Consistency:', consistency.message);
        console.log('🎯 Widgets loaded:', widgets.length);
        console.log('📋 Faculty report ready');
      } else {
        console.log('❌ Read-Only Integration test FAILED!');
        console.log('Results:', testResults);
      }

      return testResults;
    } catch (error) {
      console.error('❌ Read-only integration test error:', error);
      return { overallSuccess: false, error: error.message };
    }
  }
}

// Initialize Firebase-Google Read-Only Sync
const firebaseGoogleReadOnlySync = new FirebaseGoogleReadOnlySync();

// Make it globally available
window.firebaseGoogleReadOnlySync = firebaseGoogleReadOnlySync;

console.log('📖 Firebase-Google Read-Only Sync module loaded successfully!');
