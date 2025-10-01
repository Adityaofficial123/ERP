// Google Integration - HYBRID VERSION (Uses Direct API - WORKING METHOD)
// This uses the method that works from simple-test.html

class GoogleIntegration {
  constructor() {
    // CONFIRMED WORKING VALUES:
    this.SHEET_ID = '1coCADYD9f8sdGN6TlWq0F5zFrqYV7Dt9Ml5a2dHoagI';
    this.API_KEY = 'AIzaSyAIbVlk-fVf_f7NFWDJo2FNXNRMv5fLKgU';
    this.SERVICE_ACCOUNT_EMAIL = 'erp-service-account@sih-erp-system.iam.gserviceaccount.com';
    
    // OPTIONAL: Apps Script Web App for write-back (set after you deploy)
    // Example: https://script.google.com/macros/s/AKfycby.../exec
    this.WRITEBACK_URL = 'https://script.google.com/macros/s/AKfycbySoymVojxFDH8y2QT3x26jXw6L5DKA1mAAZ3Gor17K4ybQd7BcNPd6aRdiBW6h21s/exec';
    // Set a shared secret in both the Web App and here
    this.WRITEBACK_SECRET = '7b003e87a4bb38ba1c674af551bdb95c15a8736b3952943f44217911532e3364';

    this.SHEETS = {
      STUDENTS: 'Sheet1',
      FEES: 'Fee Records', 
      HOSTEL: 'Hostel Occupancy',
      LIBRARY: 'Library Records',
      FACULTY: 'Faculty Data',
      ATTENDANCE: 'Attendance Records',
      ADMISSIONS: 'Admissions'
    };

    this.isInitialized = true; // Direct API doesn't need initialization
  }

  // Initialize (not needed for direct API, but keeping for compatibility)
  async initializeGoogleSheets() {
    console.log(' Using Direct API - No initialization needed');
    return true;
  }

  // Sync student data using DIRECT API (the working method)
  async syncStudentToSheets(studentData) {
    try {
      const values = [[
        studentData.id,
        studentData.name,
        studentData.email,
        studentData.program,
        studentData.department,
        studentData.admissionYear,
        studentData.currentSemester,
        studentData.phone,
        studentData.status || 'Active',
        new Date().toISOString()
      ]];

      // Use direct API call (this works!)
      const url = `https://sheets.googleapis.com/v4/spreadsheets/${this.SHEET_ID}/values/${this.SHEETS.STUDENTS}!A:J:append?valueInputOption=RAW&key=${this.API_KEY}`;
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ values })
      });

      if (response.ok) {
        console.log(' Student data synced to Google Sheets successfully');
        return true;
      } else {
        const errorData = await response.json();
        console.error(' Sync failed:', errorData);
        return false;
      }
    } catch (error) {
      console.error(' Error syncing student data:', error);
      return false;
    }
  }

  // Get students using direct API
  async getStudentsFromSheets() {
    try {
      // Properly encode the sheet name
      const sheetName = encodeURIComponent(this.SHEETS.STUDENTS);
      const url = `https://sheets.googleapis.com/v4/spreadsheets/${this.SHEET_ID}/values/${sheetName}!A2:J?key=${this.API_KEY}`;
      
      const response = await fetch(url);
      const data = await response.json();
      
      if (response.ok) {
        return data.values || [];
      } else {
        console.error(' Failed to fetch students:', data);
        return [];
      }
    } catch (error) {
      console.error(' Error fetching students:', error);
      return [];
    }
  }

  // Sync fee payment using direct API
  async syncFeePayment(paymentData) {
    try {
      const values = [[
        paymentData.studentId,
        paymentData.studentName,
        paymentData.amount,
        paymentData.paymentType,
        paymentData.paymentDate,
        paymentData.receiptNumber,
        paymentData.status,
        new Date().toISOString()
      ]];

      const url = `https://sheets.googleapis.com/v4/spreadsheets/${this.SHEET_ID}/values/${this.SHEETS.FEES}!A:H:append?valueInputOption=RAW&key=${this.API_KEY}`;
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ values })
      });

      return response.ok;
    } catch (error) {
      console.error(' Error syncing fee payment:', error);
      return false;
    }
  }

  // Get admissions (read-only) from Google Sheets
  async getAdmissionsFromSheets() {
    try {
      const sheetName = encodeURIComponent(this.SHEETS.ADMISSIONS);
      const url = `https://sheets.googleapis.com/v4/spreadsheets/${this.SHEET_ID}/values/${sheetName}!A2:J?key=${this.API_KEY}`;
      const response = await fetch(url);
      const data = await response.json();
      if (response.ok) {
        return data.values || [];
      } else {
        console.error(' Failed to fetch admissions:', data);
        return [];
      }
    } catch (error) {
      console.error(' Error fetching admissions:', error);
      return [];
    }
  }

  // Write-back: mark an admission row as Approved (requires Apps Script Web App)
  async markAdmissionApproved({ rowNumber, approvedBy = 'System Admin', status = 'Approved' }) {
    try {
      if (!this.WRITEBACK_URL || !this.WRITEBACK_SECRET) {
        console.warn(' Write-back not configured (WRITEBACK_URL/SECRET missing)');
        return false;
      }

      const payload = {
        secret: this.WRITEBACK_SECRET,
        sheetId: this.SHEET_ID,
        tabName: this.SHEETS.ADMISSIONS,
        rowNumber,
        status,
        approvedBy,
        approvedAt: new Date().toISOString()
      };

      // Use text/plain to avoid CORS preflight with Apps Script
      const res = await fetch(this.WRITEBACK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        console.error(' Write-back HTTP error:', res.status, await res.text());
        return false;
      }
      const data = await res.json().catch(() => ({}));
      if (data && data.success) {
        console.log(' ✅ Sheet write-back: Approved marked for row', rowNumber);
        return true;
      }
      console.warn(' Write-back response did not indicate success:', data);
      return false;
    } catch (err) {
      console.error(' Error during write-back:', err);
      return false;
    }
  }

  // Test integration using direct API (this works!)
  async testIntegration() {
    console.log(' Testing Google Integration with Direct API...');
    
    try {
      // 1) Test: Sheet metadata access
      const metaUrl = `https://sheets.googleapis.com/v4/spreadsheets/${this.SHEET_ID}?key=${this.API_KEY}`;
      const metaRes = await fetch(metaUrl);
      const meta = await metaRes.json();
      
      if (!metaRes.ok) {
        console.error(' Cannot access sheet:', meta.error?.message || meta);
        return false;
      }
      console.log(` Sheet accessible: "${meta.properties.title}"`);

      // 2) Test: Read-only header row (no write)
      const sheetName = encodeURIComponent(this.SHEETS.STUDENTS);
      const headerUrl = `https://sheets.googleapis.com/v4/spreadsheets/${this.SHEET_ID}/values/${sheetName}!A1:J1?key=${this.API_KEY}`;
      const headerRes = await fetch(headerUrl);
      const headerData = await headerRes.json();

      if (!headerRes.ok) {
        console.error(' Cannot read header row:', headerData.error?.message || headerData);
        return false;
      }

      const headers = headerData.values ? headerData.values[0] : [];
      console.log(` Read-only header check passed (${headers.length} columns)`);
      
      // IMPORTANT: Do NOT attempt to write here (API key cannot write)
      return true;
    } catch (error) {
      console.error(' Test integration error:', error);
      return false;
    }
  }

  // Check sheet access using direct API
  async checkSheetAccess() {
    try {
      const url = `https://sheets.googleapis.com/v4/spreadsheets/${this.SHEET_ID}?key=${this.API_KEY}`;
      const response = await fetch(url);
      const data = await response.json();
      
      if (response.ok) {
        console.log(' Sheet is accessible:', data.properties.title);
        return true;
      } else {
        console.error(' Cannot access sheet:', data.error.message);
        return false;
      }
    } catch (error) {
      console.error(' Sheet access error:', error);
      return false;
    }
  }

  // Generate automated receipt
  generateReceipt(paymentData) {
    const receiptHTML = `
      <div style="max-width: 600px; margin: 0 auto; padding: 20px; border: 2px solid #333; font-family: Arial, sans-serif;">
        <div style="text-align: center; margin-bottom: 20px;">
          <h2 style="color: #1e40af; margin: 0;">College ERP System</h2>
          <p style="margin: 5px 0;">Fee Payment Receipt</p>
        </div>
        
        <div style="border-bottom: 1px solid #ccc; padding-bottom: 15px; margin-bottom: 15px;">
          <p><strong>Receipt No:</strong> ${paymentData.receiptNumber}</p>
          <p><strong>Date:</strong> ${new Date(paymentData.paymentDate).toLocaleDateString()}</p>
        </div>
        
        <div style="margin-bottom: 20px;">
          <p><strong>Student ID:</strong> ${paymentData.studentId}</p>
          <p><strong>Student Name:</strong> ${paymentData.studentName}</p>
          <p><strong>Payment Type:</strong> ${paymentData.paymentType}</p>
          <p><strong>Amount Paid:</strong> ₹${paymentData.amount}</p>
          <p><strong>Status:</strong> <span style="color: green;">${paymentData.status}</span></p>
        </div>
        
        <div style="text-align: center; margin-top: 30px; padding-top: 15px; border-top: 1px solid #ccc;">
          <p style="font-size: 12px; color: #666;">This is a computer-generated receipt</p>
        </div>
      </div>
    `;

    return receiptHTML;
  }
}

// Initialize Google Integration
const googleIntegration = new GoogleIntegration();

// Make it globally available
window.googleIntegration = googleIntegration;

console.log(' Google Integration (Hybrid/Direct API) loaded successfully!');
