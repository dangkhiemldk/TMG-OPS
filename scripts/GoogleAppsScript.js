// Mã nguồn Google Apps Script để công bố file Google Sheets thành JSON API
// Cách sử dụng:
// 1. Mở file Google Sheets của bạn.
// 2. Chọn Tiện ích mở rộng > Apps Script.
// 3. Xóa mã mặc định và dán toàn bộ đoạn code này vào.
// 4. Bấm Lưu (biểu tượng đĩa mềm).
// 5. Bấm Deploy (Triển khai) > New deployment (Triển khai mới).
// 6. Chọn type là "Web app" (Ứng dụng web).
//    - Execute as: Me
//    - Who has access: Anyone
// 7. Chọn Deploy và cấp quyền (Authorize). Copy đường link Web App URL để điền vào phần mềm (App).

function doGet(e) {
  var sheetId = '1GwaN9FoOXWxwXbKsTZR27F9S0SuMx0jb3d2X_UkN-aY'; // ID của Sheet hiện tại
  var sheetName = 'Danh Mục Sản Phẩm'; // Đổi lại tên Sheet nếu khác báo lỗi (thường là Trang tính 1 hoặc tương tự)

  // Nếu bạn đang xài trực tiếp trên sheet đó thì có thể dùng:
  // var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  
  // Dùng theo ID để chắc chắn lấy đúng:
  var sheet = SpreadsheetApp.openById(sheetId).getSheets()[0]; // Lấy sheet đầu tiên
  
  var data = sheet.getDataRange().getValues();
  
  // Array chứa kết quả
  var result = [];
  
  // Vòng lặp bỏ qua dòng tiêu đề (i = 1)
  for (var i = 1; i < data.length; i++) {
    var rawData = data[i];
    
    // Nếu Mã SP (cột đầu tiên) rỗng thì bỏ qua
    if (!rawData[0] || rawData[0].toString().trim() === '') {
      continue;
    }
    
    // Đọc theo thứ tự các cột: 
    // [0]: Mã SP
    // [1]: Tên SP
    // [2]: Loại
    // [3]: ĐVT
    // [4]: Giá COG
    // [5]: Cảnh Báo Date (Ngày)
    // [6]: Tồn Tối Thiểu (Min)
    // [7]: Tồn Tối Đa (Max)
    // [8]: Hạn Dùng (Số ngày)
    
    var item = {
      sku: rawData[0].toString().trim(),
      name: rawData[1] ? rawData[1].toString().trim() : "",
      category: rawData[2] ? rawData[2].toString().trim() : "",
      unit: rawData[3] ? rawData[3].toString().trim() : "",
      base_price: parseFloat(rawData[4]) || 0,
      warning_days: parseInt(rawData[5]) || null,
      min_stock: parseFloat(rawData[6]) || 0,
      max_stock: parseFloat(rawData[7]) || 0,
      expiration_days: parseInt(rawData[8]) || null
    };
    
    result.push(item);
  }
  
  // Trả về dữ liệu dạng JSON cho ứng dụng React
  return ContentService.createTextOutput(JSON.stringify({ 
    success: true, 
    total: result.length,
    data: result 
  }))
  .setMimeType(ContentService.MimeType.JSON);
}
