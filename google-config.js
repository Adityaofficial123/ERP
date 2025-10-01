// Google Integration Configuration for SIH ERP System
// This file handles all Google Sheets and Forms integration

class GoogleIntegration {
  constructor() {
    // REPLACE THESE WITH YOUR ACTUAL VALUES:
    // 1. Get SHEET_ID from your Google Sheet URL (the long string between /d/ and /edit)
    // 2. Get API_KEY from Google Cloud Console → Credentials
    // 3. Get SERVICE_ACCOUNT_EMAIL from your downloaded JSON file
    
    this.SHEET_ID = '1coCADYD9f8sdGN6TlWq0F5zFrqYV7Dt9Ml5a2dHoagI'; // From Step 4 above
    this.API_KEY = 'AIzaSyAIbVlk-fVf_f7NFWDJo2FNXNRMv5fLKgU'; // We'll get this next
    this.SERVICE_ACCOUNT_EMAIL = 'erp-service-account@sih-erp-system.iam.gserviceaccount.com';
    
    // Sheet names for different modules
    this.SHEETS = {
      STUDENTS: 'Master Student Database',
      FEES: 'Fee Records', 
      HOSTEL: 'Hostel Occupancy',
      LIBRARY: 'Library Records',
      FACULTY: 'Faculty Data',
      ATTENDANCE: 'Attendance Records'
    };

    this.isInitialized = false;
  }

  // Initialize Google Sheets API with proper authentication
  async initializeGoogleSheets() {
    try {
      // Load Google API
      await this.loadGoogleAPI();
      
      // Initialize the API client
      await new Promise((resolve, reject) => {
        gapi.load('client', {
          callback: resolve,
          onerror: reject
        });
      });

      // Initialize the client with API key
      await gapi.client.init({
        apiKey: this.API_KEY,
        discoveryDocs: ['https://sheets.googleapis.com/$discovery/rest?version=v4']
      });

      this.isInitialized = true;
      console.log('Google Sheets API initialized successfully');
      return true;
    } catch (error) {
      console.error('Failed to initialize Google Sheets API:', error);
      return false;
    }
  }

  // Load Google API dynamically
  loadGoogleAPI() {
    return new Promise((resolve, reject) => {
      if (window.gapi) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://apis.google.com/js/api.js';
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  // Sync student data to Google Sheets using proper API
  async syncStudentToSheets(studentData) {
    try {
      // Make sure API is initialized
      if (!this.isInitialized) {
        const initialized = await this.initializeGoogleSheets();
        if (!initialized) {
          throw new Error('Failed to initialize Google Sheets API');
        }
      }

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

      // Use gapi.client to make the request
      const response = await gapi.client.sheets.spreadsheets.values.append({
        spreadsheetId: this.SHEET_ID,
        range: `${this.SHEETS.STUDENTS}!A:J`,
        valueInputOption: 'RAW',
        resource: {
          values: values
        }
      });

      if (response.status === 200) {
        console.log('Student data synced to Google Sheets successfully');
        return true;
      } else {
        throw new Error('Failed to sync to Google Sheets');
      }
    } catch (error) {
      console.error('Error syncing student data:', error);
      
      // If it's a CORS or auth error, provide helpful message
      if (error.message && (error.message.includes('Failed to fetch') || error.status === 403)) {
        console.error(' SOLUTION: Make sure your Google Sheet is shared with your service account email!');
        console.error(' Share with:', this.SERVICE_ACCOUNT_EMAIL);
      } else if (error.status === 403) {
        console.error(' SOLUTION: Make sure your Google Sheet is shared with your service account email!');
        console.error(' Share with:', this.SERVICE_ACCOUNT_EMAIL);
      }
      
      return false;
    }
  }

  // Get all students from Google Sheets
  async getStudentsFromSheets() {
    try {
      if (!this.isInitialized) {
        const initialized = await this.initializeGoogleSheets();
        if (!initialized) {
          throw new Error('Failed to initialize Google Sheets API');
        }
      }

      const response = await gapi.client.sheets.spreadsheets.values.get({
        spreadsheetId: this.SHEET_ID,
        range: `${this.SHEETS.STUDENTS}!A2:J`
      });

      if (response.status === 200) {
        return response.result.values || [];
      } else {
        throw new Error('Failed to fetch from Google Sheets');
      }
    } catch (error) {
      console.error('Error fetching students from sheets:', error);
      return [];
    }
  }

  // Sync fee payment to Google Sheets
  async syncFeePayment(paymentData) {
    try {
      if (!this.isInitialized) {
        const initialized = await this.initializeGoogleSheets();
        if (!initialized) {
          return false;
        }
      }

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

      const response = await gapi.client.sheets.spreadsheets.values.append({
        spreadsheetId: this.SHEET_ID,
        range: `${this.SHEETS.FEES}!A:H`,
        valueInputOption: 'RAW',
        resource: {
          values: values
        }
      });

      return response.status === 200;
    } catch (error) {
      console.error('Error syncing fee payment:', error);
      return false;
    }
  }

  // Create Google Form for faculty use
  createFacultyForm(formType) {
    const formConfigs = {
      attendance: {
        title: 'Daily Attendance Marking',
        description: 'Mark attendance for your class',
        fields: [
          { type: 'text', title: 'Faculty Name', required: true },
          { type: 'text', title: 'Subject Code', required: true },
          { type: 'date', title: 'Date', required: true },
          { type: 'text', title: 'Class/Section', required: true },
          { type: 'paragraph', title: 'Student IDs (Present)', required: true }
        ]
      },
      grades: {
        title: 'Grade Entry Form',
        description: 'Enter grades for students',
        fields: [
          { type: 'text', title: 'Faculty Name', required: true },
          { type: 'text', title: 'Subject Code', required: true },
          { type: 'text', title: 'Exam Type', required: true },
          { type: 'text', title: 'Student ID', required: true },
          { type: 'text', title: 'Grade', required: true }
        ]
      }
    };

    const config = formConfigs[formType];
    if (!config) {
      console.error('Invalid form type');
      return null;
    }

    // Return Google Form URL (you'll create these manually first)
    const formUrls = {
      attendance: 'https://forms.gle/YOUR_ATTENDANCE_FORM_ID',
      grades: 'https://forms.gle/YOUR_GRADES_FORM_ID'
    };

    return formUrls[formType];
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

  // Test Google integration with better error handling
  async testIntegration() {
    console.log('Testing Google Integration...');
    
    // Check if configuration is set
    if (this.SHEET_ID === 'PASTE_YOUR_GOOGLE_SHEET_ID_HERE' || 
        this.API_KEY === 'PASTE_YOUR_API_KEY_HERE') {
      console.error(' Configuration not set! Please update your API key and Sheet ID.');
      return false;
    }
    
    try {
      // Test data
      const testStudent = {
        id: 'TEST001',
        name: 'Test Student',
        email: 'test@college.edu',
        program: 'B.Tech Computer Science',
        department: 'CSE',
        admissionYear: 2024,
        currentSemester: 1,
        phone: '+91 9876543210'
      };

      // Try to sync test data
      const success = await this.syncStudentToSheets(testStudent);
      
      if (success) {
        console.log(' Google Integration working correctly!');
        return true;
      } else {
        console.log(' Google Integration failed. Check your configuration.');
        console.log(' Make sure:');
        console.log('1. Your Google Sheet is shared with:', this.SERVICE_ACCOUNT_EMAIL);
        console.log('2. Your API key has Google Sheets API enabled');
        console.log('3. Your Sheet ID is correct');
        return false;
      }
    } catch (error) {
      console.error(' Test integration error:', error);
      console.log(' Make sure:');
      console.log('1. Your Google Sheet is shared with:', this.SERVICE_ACCOUNT_EMAIL);
      console.log('2. Your API key has Google Sheets API enabled');
      console.log('3. Your Sheet ID is correct');
      return false;
    }
  }

  // Helper method to check if sheet is accessible
  async checkSheetAccess() {
    try {
      if (!this.isInitialized) {
        await this.initializeGoogleSheets();
      }

      const response = await gapi.client.sheets.spreadsheets.get({
        spreadsheetId: this.SHEET_ID
      });

      if (response.status === 200) {
        console.log(' Sheet is accessible:', response.result.properties.title);
        return true;
      }
    } catch (error) {
      console.error(' Cannot access sheet:', error);
      if (error.status === 403) {
        console.error(' SOLUTION: Share your Google Sheet with:', this.SERVICE_ACCOUNT_EMAIL);
      }
      return false;
    }
  }
}

// Initialize Google Integration
const googleIntegration = new GoogleIntegration();

// Make it globally available
window.googleIntegration = googleIntegration;

console.log('Google Integration module loaded successfully!');
