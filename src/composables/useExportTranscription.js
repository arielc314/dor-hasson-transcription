/**
 * Composable for Exporting Transcriptions
 * ייצוא תמלולים לפורמטים שונים
 */

import { ref } from 'vue';

export function useExportTranscription() {
  const isExporting = ref(false);
  const exportError = ref(null);

  // Export as plain text
  const exportAsText = (text, filename = 'transcription') => {
    if (!text) {
      exportError.value = 'אין טקסט לייצוא';
      return false;
    }

    try {
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${filename}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      return true;
    } catch (error) {
      console.error('Error exporting text:', error);
      exportError.value = 'שגיאה בייצוא הטקסט';
      return false;
    }
  };

  // Export as PDF (using simple HTML to PDF conversion)
  const exportAsPDF = async (text, filename = 'transcription', title = 'תמלול') => {
    if (!text) {
      exportError.value = 'אין טקסט לייצוא';
      return false;
    }

    isExporting.value = true;
    exportError.value = null;

    try {
      // Create HTML content
      const htmlContent = `
        <!DOCTYPE html>
        <html dir="rtl" lang="he">
        <head>
          <meta charset="UTF-8">
          <title>${title}</title>
          <style>
            @page {
              margin: 2cm;
            }
            body {
              font-family: 'Arial', 'Helvetica', sans-serif;
              font-size: 14px;
              line-height: 1.8;
              direction: rtl;
              text-align: right;
              color: #333;
            }
            h1 {
              font-size: 24px;
              margin-bottom: 20px;
              border-bottom: 2px solid #333;
              padding-bottom: 10px;
            }
            .content {
              white-space: pre-wrap;
              word-wrap: break-word;
            }
            .footer {
              margin-top: 30px;
              padding-top: 20px;
              border-top: 1px solid #ccc;
              font-size: 12px;
              color: #666;
              text-align: center;
            }
          </style>
        </head>
        <body>
          <h1>${title}</h1>
          <div class="content">${text.replace(/\n/g, '<br>')}</div>
          <div class="footer">
            <p>נוצר ב-${new Date().toLocaleDateString('he-IL', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}</p>
            <p>תמלול בעברית - האפליקציה של דור חסון 🐱</p>
          </div>
        </body>
        </html>
      `;

      // Try using browser's print to PDF if available
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(htmlContent);
        printWindow.document.close();
        
        // Wait for content to load
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Trigger print dialog (user can save as PDF)
        printWindow.print();
        
        // Close window after a delay
        setTimeout(() => {
          printWindow.close();
        }, 1000);
        
        isExporting.value = false;
        return true;
      } else {
        // Fallback: download as HTML
        const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${filename}.html`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        isExporting.value = false;
        return true;
      }
    } catch (error) {
      console.error('Error exporting PDF:', error);
      exportError.value = 'שגיאה בייצוא PDF';
      isExporting.value = false;
      return false;
    }
  };

  // Export as DOCX (using HTML format that can be opened in Word)
  const exportAsDOCX = (text, filename = 'transcription', title = 'תמלול') => {
    if (!text) {
      exportError.value = 'אין טקסט לייצוא';
      return false;
    }

    try {
      // Create HTML content that Word can open
      const htmlContent = `
        <!DOCTYPE html>
        <html dir="rtl" lang="he">
        <head>
          <meta charset="UTF-8">
          <meta name="ProgId" content="Word.Document">
          <meta name="Generator" content="Microsoft Word">
          <meta name="Originator" content="Microsoft Word">
          <title>${title}</title>
          <style>
            body {
              font-family: 'Arial', 'Calibri', sans-serif;
              font-size: 12pt;
              line-height: 1.5;
              direction: rtl;
              text-align: right;
            }
            h1 {
              font-size: 18pt;
              margin-bottom: 12pt;
              border-bottom: 1pt solid black;
              padding-bottom: 6pt;
            }
            .content {
              white-space: pre-wrap;
              word-wrap: break-word;
            }
          </style>
        </head>
        <body>
          <h1>${title}</h1>
          <div class="content">${text.replace(/\n/g, '<br>')}</div>
        </body>
        </html>
      `;

      // Save as HTML but with .doc extension (Word can open it)
      const blob = new Blob(['\ufeff', htmlContent], { 
        type: 'application/msword;charset=utf-8' 
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${filename}.doc`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      return true;
    } catch (error) {
      console.error('Error exporting DOCX:', error);
      exportError.value = 'שגיאה בייצוא DOCX';
      return false;
    }
  };

  // Clear error
  const clearError = () => {
    exportError.value = null;
  };

  return {
    isExporting,
    exportError,
    exportAsText,
    exportAsPDF,
    exportAsDOCX,
    clearError,
  };
}

