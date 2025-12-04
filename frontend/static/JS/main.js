// ملف JavaScript الرئيسي - إدارة الواجهة والتواصل مع الخادم

// ========== المتغيرات العامة ==========
let currentTheme = 'light';
let currentQrId = null;
let qrLibrary = [];
let colorPickerActive = '#000000';
let colorBgActive = '#FFFFFF';

// ========== تهيئة التطبيق ==========
document.addEventListener('DOMContentLoaded', function() {
    console.log('QR Code Generator Pro - Initializing...');
    
    // تهيئة جميع المكونات
    initTheme();
    initEventListeners();
    initDynamicFields();
    loadStats();
    loadQrLibrary();
    
    // عرض رسالة ترحيب
    showToast('تم تحميل النظام بنجاح!', 'success');
});

// ========== إدارة الثيم (الوضع الداكن/فاتح) ==========
function initTheme() {
    const themeToggle = document.getElementById('themeToggle');
    const savedTheme = localStorage.getItem('qrTheme') || 'light';
    
    currentTheme = savedTheme;
    document.documentElement.setAttribute('data-theme', currentTheme);
    
    // تحديث نص الزر
    updateThemeButton(themeToggle);
    
    themeToggle.addEventListener('click', function() {
        currentTheme = currentTheme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', currentTheme);
        localStorage.setItem('qrTheme', currentTheme);
        updateThemeButton(this);
        showToast(`تم التبديل إلى الوضع ${currentTheme === 'light' ? 'الفاتح' : 'الداكن'}`, 'info');
    });
}

function updateThemeButton(button) {
    const icon = button.querySelector('i');
    const text = currentTheme === 'light' ? 'الداكن' : 'الفاتح';
    icon.className = currentTheme === 'light' ? 'fas fa-moon' : 'fas fa-sun';
    button.innerHTML = `<i class="${icon.className}"></i> الوضع ${text}`;
}

// ========== إعداد مستمعي الأحداث ==========
function initEventListeners() {
    // زر التوليد الرئيسي
    document.getElementById('generateBtn').addEventListener('click', generateNewQr);
    
    // أدوات التخصيص
    document.getElementById('qrSize').addEventListener('input', updateSizeValue);
    document.getElementById('qrBorder').addEventListener('input', updateBorderValue);
    
    // منتقي الألوان
    document.querySelectorAll('.color-option').forEach(option => {
        option.addEventListener('click', function() {
            const color = this.getAttribute('data-color');
            colorPickerActive = color;
            document.getElementById('qrColor').value = color;
            document.getElementById('qrColorHex').value = color;
            
            // إزالة التحديد من جميع الألوان
            document.querySelectorAll('.color-option').forEach(opt => {
                opt.classList.remove('active');
            });
            // تحديد اللون المختار
            this.classList.add('active');
            
            showToast(`تم اختيار اللون: ${color}`, 'info');
        });
    });
    
    // أدوات اللون المخصص
    document.getElementById('qrColor').addEventListener('input', function() {
        const color = this.value;
        colorPickerActive = color;
        document.getElementById('qrColorHex').value = color;
    });
    
    document.getElementById('qrColorHex').addEventListener('change', function() {
        const color = this.value;
        if (/^#[0-9A-F]{6}$/i.test(color)) {
            colorPickerActive = color;
            document.getElementById('qrColor').value = color;
        }
    });
    
    document.getElementById('qrBgColor').addEventListener('input', function() {
        colorBgActive = this.value;
        document.getElementById('qrBgColorHex').value = this.value;
    });
    
    document.getElementById('qrBgColorHex').addEventListener('change', function() {
        const color = this.value;
        if (/^#[0-9A-F]{6}$/i.test(color)) {
            colorBgActive = color;
            document.getElementById('qrBgColor').value = color;
        }
    });
    
    // زر التحميل
    document.getElementById('downloadBtn').addEventListener('click', downloadQr);
    
    // زر حفظ في المكتبة
    document.getElementById('saveBtn').addEventListener('click', saveToLibrary);
    
    // البحث والتصفية
    document.getElementById('searchQr').addEventListener('input', searchQrCodes);
    document.querySelectorAll('.filter-buttons button').forEach(btn => {
        btn.addEventListener('click', function() {
            const filter = this.getAttribute('data-filter');
            filterQrLibrary(filter);
            
            // تحديث حالة الأزرار النشطة
            document.querySelectorAll('.filter-buttons button').forEach(b => {
                b.classList.remove('active');
            });
            this.classList.add('active');
        });
    });
    
    // رفع الشعار
    const logoUpload = document.getElementById('logoUpload');
    const logoUploadArea = document.getElementById('logoUploadArea');
    
    logoUpload.addEventListener('change', handleLogoUpload);
    
    // Drag & Drop للشعار
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        logoUploadArea.addEventListener(eventName, preventDefaults, false);
    });
    
    ['dragenter', 'dragover'].forEach(eventName => {
        logoUploadArea.addEventListener(eventName, highlightArea, false);
    });
    
    ['dragleave', 'drop'].forEach(eventName => {
        logoUploadArea.addEventListener(eventName, unhighlightArea, false);
    });
    
    logoUploadArea.addEventListener('drop', handleDrop, false);
}

// ========== الحقول الديناميكية حسب نوع المحتوى ==========
function initDynamicFields() {
    const qrTypeSelect = document.getElementById('qrType');
    qrTypeSelect.addEventListener('change', updateDynamicFields);
    updateDynamicFields(); // تشغيل عند التحميل
}

function updateDynamicFields() {
    const type = document.getElementById('qrType').value;
    const dynamicFields = document.getElementById('dynamicFields');
    let html = '';
    
    switch(type) {
        case 'wifi':
            html = `
                <div class="form-group">
                    <label for="wifiSsid"><i class="fas fa-wifi"></i> اسم الشبكة (SSID)</label>
                    <input type="text" id="wifiSsid" class="form-control" placeholder="اسم الشبكة">
                </div>
                <div class="form-group">
                    <label for="wifiPassword"><i class="fas fa-key"></i> كلمة المرور</label>
                    <input type="text" id="wifiPassword" class="form-control" placeholder="كلمة المرور">
                </div>
                <div class="form-group">
                    <label for="wifiSecurity"><i class="fas fa-shield-alt"></i> نوع الحماية</label>
                    <select id="wifiSecurity" class="form-control">
                        <option value="WPA">WPA/WPA2</option>
                        <option value="WEP">WEP</option>
                        <option value="nopass">بدون حماية</option>
                    </select>
                </div>
            `;
            document.getElementById('qrContent').placeholder = "سيتم توليد تلقائياً من الحقول أعلاه";
            break;
            
        case 'vcard':
            html = `
                <div class="form-group">
                    <label for="vcardName"><i class="fas fa-user"></i> الاسم الكامل</label>
                    <input type="text" id="vcardName" class="form-control" placeholder="الاسم">
                </div>
                <div class="form-group">
                    <label for="vcardPhone"><i class="fas fa-phone"></i> رقم الهاتف</label>
                    <input type="tel" id="vcardPhone" class="form-control" placeholder="+966500000000">
                </div>
                <div class="form-group">
                    <label for="vcardEmail"><i class="fas fa-envelope"></i> البريد الإلكتروني</label>
                    <input type="email" id="vcardEmail" class="form-control" placeholder="email@example.com">
                </div>
                <div class="form-group">
                    <label for="vcardCompany"><i class="fas fa-building"></i> الشركة (اختياري)</label>
                    <input type="text" id="vcardCompany" class="form-control" placeholder="اسم الشركة">
                </div>
            `;
            document.getElementById('qrContent').placeholder = "سيتم توليد تلقائياً من الحقول أعلاه";
            break;
            
        case 'email':
            html = `
                <div class="form-group">
                    <label for="emailTo"><i class="fas fa-envelope"></i> البريد المستلم</label>
                    <input type="email" id="emailTo" class="form-control" placeholder="receiver@example.com">
                </div>
                <div class="form-group">
                    <label for="emailSubject"><i class="fas fa-heading"></i> عنوان الرسالة</label>
                    <input type="text" id="emailSubject" class="form-control" placeholder="عنوان البريد">
                </div>
                <div class="form-group">
                    <label for="emailBody"><i class="fas fa-file-alt"></i> نص الرسالة</label>
                                    <textarea id="emailBody" class="form-control" rows="3" placeholder="نص البريد الإلكتروني"></textarea>
                                </div>
                            `;
                            document.getElementById('qrContent').placeholder = "سيتم توليد تلقائياً من الحقول أعلاه";
                            break;
                            
                        case 'sms':
                            html = `
                                <div class="form-group">
                                    <label for="smsNumber"><i class="fas fa-phone"></i> رقم الهاتف</label>
                                    <input type="tel" id="smsNumber" class="form-control" placeholder="+966500000000">
                                </div>
                                <div class="form-group">
                                    <label for="smsMessage"><i class="fas fa-comment-alt"></i> نص الرسالة</label>
                                    <textarea id="smsMessage" class="form-control" rows="3" placeholder="نص الرسالة النصية"></textarea>
                                </div>
                            `;
                            document.getElementById('qrContent').placeholder = "سيتم توليد تلقائياً من الحقول أعلاه";
                            break;
                            
                        case 'geo':
                            html = `
                                <div class="form-group">
                                    <label for="geoLat"><i class="fas fa-map-marker-alt"></i> خط العرض (Latitude)</label>
                                    <input type="text" id="geoLat" class="form-control" placeholder="24.7136">
                                </div>
                                <div class="form-group">
                                    <label for="geoLng"><i class="fas fa-map-marker-alt"></i> خط الطول (Longitude)</label>
                                    <input type="text" id="geoLng" class="form-control" placeholder="46.6753">
                                </div>
                                <button type="button" id="getLocationBtn" class="btn btn-sm btn-outline-primary">
                                    <i class="fas fa-location-arrow"></i> استخدام موقعي الحالي
                                </button>
                            `;
                            document.getElementById('qrContent').placeholder = "سيتم توليد تلقائياً من الحقول أعلاه";
                            
                            // إضافة مستمع لزر الحصول على الموقع
                            setTimeout(() => {
                                const locationBtn = document.getElementById('getLocationBtn');
                                if (locationBtn) {
                                    locationBtn.addEventListener('click', getCurrentLocation);
                                }
                            }, 100);
                            break;
                            
                        default:
                            html = '';
                            document.getElementById('qrContent').placeholder = "أدخل النص أو الرابط هنا...";
                    }
                    
                    dynamicFields.innerHTML = html;
                }
                
                // ========== توليد QR جديد ==========
                async function generateNewQr() {
                    const qrType = document.getElementById('qrType').value;
                    let qrContent = document.getElementById('qrContent').value.trim();
                    const qrTitle = document.getElementById('qrTitle').value.trim() || 'QR Code جديد';
                    
                    // بناء المحتوى حسب النوع
                    if (qrType !== 'text' && qrType !== 'url') {
                        qrContent = buildContentByType(qrType);
                        if (!qrContent) {
                            showToast('يرجى ملء جميع الحقول المطلوبة', 'error');
                            return;
                        }
                    }
                    
                    if (!qrContent) {
                        showToast('يرجى إدخال محتوى للـ QR Code', 'error');
                        return;
                    }
                    
                    // إذا كان نوع url ولكن لا يحتوي على http://
                    if (qrType === 'url' && !qrContent.startsWith('http')) {
                        qrContent = 'https://' + qrContent;
                    }
                    
                    // جمع بيانات التخصيص
                    const qrData = {
                        content: qrContent,
                        title: qrTitle,
                        type: qrType,
                        color: colorPickerActive,
                        bg_color: colorBgActive,
                        size: parseInt(document.getElementById('qrSize').value),
                        border: parseInt(document.getElementById('qrBorder').value)
                    };
                    
                    // إضافة تصحيح الخطأ إذا كان موجوداً
                    const errorCorrection = document.getElementById('errorCorrection');
                    if (errorCorrection) {
                        qrData.error_correction = errorCorrection.value;
                    }
                    
                    // إظهار حالة التحميل
                    const generateBtn = document.getElementById('generateBtn');
                    const originalText = generateBtn.innerHTML;
                    generateBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري التوليد...';
                    generateBtn.disabled = true;
                    
                    try {
                        // إرسال طلب إلى الخادم
                        const response = await fetch('/api/generate', {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify(qrData)
                        });
                        
                        const result = await response.json();
                        
                        if (result.success) {
                            // حفظ ID الـ QR الحالي
                            currentQrId = result.qr_id;
                            
                            // عرض QR في المعاينة
                            displayQrPreview(result.qr_image);
                            
                            // تمكين أزرار التحكم
                            document.getElementById('downloadBtn').disabled = false;
                            document.getElementById('saveBtn').disabled = false;
                            document.getElementById('shareBtn').disabled = false;
                            
                            // تحديث معلومات المعاينة
                            updatePreviewInfo(qrData);
                            
                            // إعادة تحميل الإحصائيات والمكتبة
                            loadStats();
                            loadQrLibrary();
                            
                            showToast('تم توليد QR Code بنجاح!', 'success');
                        } else {
                            showToast(result.error || 'حدث خطأ في التوليد', 'error');
                        }
                    } catch (error) {
                        console.error('Error generating QR:', error);
                        showToast('خطأ في الاتصال بالخادم', 'error');
                    } finally {
                        // إعادة حالة الزر
                        generateBtn.innerHTML = originalText;
                        generateBtn.disabled = false;
                    }
                }
                
                // ========== بناء المحتوى حسب النوع ==========
                function buildContentByType(type) {
                    switch(type) {
                        case 'wifi':
                            const ssid = document.getElementById('wifiSsid')?.value.trim();
                            const password = document.getElementById('wifiPassword')?.value.trim();
                            const security = document.getElementById('wifiSecurity')?.value || 'WPA';
                            
                            if (!ssid) return null;
                            return `WIFI:S:${ssid};T:${security};P:${password || ''};;`;
                            
                        case 'vcard':
                            const name = document.getElementById('vcardName')?.value.trim();
                            const phone = document.getElementById('vcardPhone')?.value.trim();
                            const email = document.getElementById('vcardEmail')?.value.trim();
                            const company = document.getElementById('vcardCompany')?.value.trim() || '';
                            
                            if (!name || !phone || !email) return null;
                            return `BEGIN:VCARD
VERSION:3.0
FN:${name}
TEL:${phone}
EMAIL:${email}
ORG:${company}
END:VCARD`;
                            
                        case 'email':
                            const to = document.getElementById('emailTo')?.value.trim();
                            const subject = document.getElementById('emailSubject')?.value.trim();
                            const body = document.getElementById('emailBody')?.value.trim();
                            
                            if (!to) return null;
                            return `mailto:${to}?subject=${encodeURIComponent(subject || '')}&body=${encodeURIComponent(body || '')}`;
                            
                        case 'sms':
                            const number = document.getElementById('smsNumber')?.value.trim();
                            const message = document.getElementById('smsMessage')?.value.trim();
                            
                            if (!number) return null;
                            return `smsto:${number}:${message || ''}`;
                            
                        case 'geo':
                            const lat = document.getElementById('geoLat')?.value.trim();
                            const lng = document.getElementById('geoLng')?.value.trim();
                            
                            if (!lat || !lng) return null;
                            return `geo:${lat},${lng}`;
                            
                        default:
                            return document.getElementById('qrContent')?.value.trim();
                    }
                }
                
                // ========== عرض معاينة QR ==========
                function displayQrPreview(imageData) {
                    const qrPreview = document.getElementById('qrPreview');
                    qrPreview.innerHTML = `<img src="${imageData}" alt="QR Code Preview" class="qr-image">`;
                }
                
                function updatePreviewInfo(data) {
                    document.getElementById('previewSize').textContent = `${data.size * 29}x${data.size * 29} px`;
                    document.getElementById('previewColors').textContent = `${data.color} / ${data.bg_color}`;
                    document.getElementById('previewBorder').textContent = `${data.border} مربعات`;
                }
                
                // ========== تحميل QR كصورة ==========
                async function downloadQr() {
                    if (!currentQrId) {
                        showToast('لا يوجد QR Code للتحميل', 'error');
                        return;
                    }
                    
                    try {
                        const response = await fetch(`/api/download/${currentQrId}`);
                        if (response.ok) {
                            const blob = await response.blob();
                            const url = window.URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `qr_${currentQrId}.png`;
                            document.body.appendChild(a);
                            a.click();
                            document.body.removeChild(a);
                            window.URL.revokeObjectURL(url);
                            
                            showToast('تم بدء تحميل QR Code', 'success');
                        } else {
                            showToast('خطأ في تحميل QR Code', 'error');
                        }
                    } catch (error) {
                        console.error('Error downloading QR:', error);
                        showToast('خطأ في الاتصال بالخادم', 'error');
                    }
                }
                
                // ========== حفظ في المكتبة ==========
                async function saveToLibrary() {
                    if (!currentQrId) {
                        showToast('لا يوجد QR Code للحفظ', 'error');
                        return;
                    }
                    
                    // في هذا الإصدار، الحفظ تلقائي عند التوليد
                    // هذه الدالة للتحسينات المستقبلية
                    showToast('تم حفظ QR Code في المكتبة تلقائياً', 'info');
                }
                
                // ========== تحميل الإحصائيات ==========
                async function loadStats() {
                    try {
                        const response = await fetch('/api/stats');
                        if (response.ok) {
                            const stats = await response.json();
                            
                            // تحديث الإحصائيات في الهيدر
                            document.getElementById('totalQrCount').textContent = stats.total_qr_codes;
                            document.getElementById('totalScanCount').textContent = stats.total_scans;
                            document.getElementById('todayQrCount').textContent = stats.today_qr_codes;
                            
                            // تحديث الإحصائيات في قسم التحليلات
                            document.getElementById('statsTotalQr').textContent = stats.total_qr_codes;
                            document.getElementById('statsTotalScans').textContent = stats.total_scans;
                            document.getElementById('statsAvgScans').textContent = stats.avg_scans_per_qr;
                            document.getElementById('statsTodayCreated').textContent = stats.today_qr_codes;
                        }
                    } catch (error) {
                        console.error('Error loading stats:', error);
                    }
                }
                
                // ========== تحميل مكتبة QR ==========
                async function loadQrLibrary() {
                    try {
                        const response = await fetch('/api/qrcodes');
                        if (response.ok) {
                            qrLibrary = await response.json();
                            displayQrLibrary(qrLibrary);
                        }
                    } catch (error) {
                        console.error('Error loading QR library:', error);
                    }
                }
                
                function displayQrLibrary(qrCodes) {
                    const libraryContainer = document.getElementById('qrLibrary');
                    
                    if (qrCodes.length === 0) {
                        libraryContainer.innerHTML = `
                            <div class="empty-state">
                                <i class="fas fa-inbox"></i>
                                <h4>لا توجد QR Codes بعد</h4>
                                <p>أنشئ أول QR Code باستخدام المنشئ أعلاه</p>
                            </div>
                        `;
                        return;
                    }
                    
                    let html = '';
                    qrCodes.forEach(qr => {
                        html += `
                            <div class="qr-item" data-id="${qr.id}" data-type="${qr.type}" data-scans="${qr.scan_count}">
                                <div class="qr-item-header">
                                    <h5>${qr.title}</h5>
                                    <span class="qr-type-badge">${getTypeName(qr.type)}</span>
                                </div>
                                <div class="qr-item-body">
                                    <div class="qr-item-image">
                                        <img src="/api/download/${qr.id}" alt="${qr.title}" width="120">
                                    </div>
                                    <div class="qr-item-content">
                                        <p class="qr-content-preview">${qr.content_preview}</p>
                                        <div class="qr-item-stats">
                                            <div class="qr-stat">
                                                <i class="fas fa-eye"></i>
                                                <span>${qr.scan_count}</span>
                                            </div>
                                            <div class="qr-stat">
                                                <i class="fas fa-calendar"></i>
                                                <span>${qr.created_at}</span>
                                            </div>
                                        </div>
                                        <div class="qr-actions">
                                            <button class="btn btn-sm btn-outline-primary" onclick="downloadSingleQr(${qr.id})">
                                                <i class="fas fa-download"></i> تحميل
                                            </button>
                                            <button class="btn btn-sm btn-outline-danger" onclick="deleteQr(${qr.id})">
                                                <i class="fas fa-trash"></i> حذف
                                            </button>
                                            <button class="btn btn-sm btn-outline-info" onclick="trackQrScan(${qr.id})">
                                                <i class="fas fa-sync"></i> تحديث المسح
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        `;
                    });
                    
                    libraryContainer.innerHTML = html;
                }
                
                function getTypeName(type) {
                    const types = {
                        'text': 'نص',
                        'url': 'رابط',
                        'wifi': 'واي فاي',
                        'vcard': 'بطاقة اتصال',
                        'email': 'بريد',
                        'sms': 'رسالة',
                        'geo': 'موقع'
                    };
                    return types[type] || type;
                }
                
                // ========== البحث والتصفية ==========
                function searchQrCodes() {
                    const searchTerm = document.getElementById('searchQr').value.toLowerCase();
                    const filtered = qrLibrary.filter(qr => 
                        qr.title.toLowerCase().includes(searchTerm) || 
                        qr.content_preview.toLowerCase().includes(searchTerm)
                    );
                    displayQrLibrary(filtered);
                }
                
                function filterQrLibrary(filter) {
                    let filtered = [...qrLibrary];
                    
                    switch(filter) {
                        case 'today':
                            const today = new Date().toISOString().split('T')[0];
                            filtered = filtered.filter(qr => qr.created_at.includes(today));
                            break;
                        case 'popular':
                            filtered = filtered.sort((a, b) => b.scan_count - a.scan_count);
                            break;
                        case 'url':
                            filtered = filtered.filter(qr => qr.type === 'url');
                            break;
                        // 'all' هو الإفتراضي
                    }
                    
                    displayQrLibrary(filtered);
                }
                
                // ========== دوال مساعدة للمكتبة ==========
                async function downloadSingleQr(qrId) {
                    try {
                        const response = await fetch(`/api/download/${qrId}`);
                        if (response.ok) {
                            const blob = await response.blob();
                            const url = window.URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `qr_${qrId}.png`;
                            document.body.appendChild(a);
                            a.click();
                            document.body.removeChild(a);
                            window.URL.revokeObjectURL(url);
                            
                            showToast('تم بدء تحميل QR Code', 'success');
                        }
                    } catch (error) {
                        console.error('Error downloading QR:', error);
                        showToast('خطأ في تحميل QR Code', 'error');
                    }
                }
                
                async function deleteQr(qrId) {
                    if (!confirm('هل أنت متأكد من حذف هذا QR Code؟')) {
                        return;
                    }
                    
                    try {
                        const response = await fetch(`/api/delete/${qrId}`, {
                            method: 'DELETE'
                        });
                        
                        if (response.ok) {
                            showToast('تم حذف QR Code بنجاح', 'success');
                            loadQrLibrary();
                            loadStats();
                        }
                    } catch (error) {
                        console.error('Error deleting QR:', error);
                        showToast('خطأ في حذف QR Code', 'error');
                    }
                }
                
                async function trackQrScan(qrId) {
                    try {
                        const response = await fetch(`/api/scan/${qrId}`, {
                            method: 'POST'
                        });
                        
                        if (response.ok) {
                            const result = await response.json();
                            showToast(`تم تحديث عدد مرات المسح: ${result.new_count}`, 'info');
                            loadQrLibrary();
                            loadStats();
                        }
                    } catch (error) {
                        console.error('Error tracking scan:', error);
                    }
                }
                
                // ========== دوال مساعدة للتخصيص ==========
                function updateSizeValue() {
                    const sizeValue = document.getElementById('sizeValue');
                    sizeValue.textContent = this.value;
                }
                
                function updateBorderValue() {
                    const borderValue = document.getElementById('borderValue');
                    borderValue.textContent = this.value;
                }
                
                // ========== رفع ومعالجة الشعار ==========
                function handleLogoUpload(event) {
                    const file = event.target.files[0];
                    if (file) {
                        processLogoFile(file);
                    }
                }
                
                function preventDefaults(e) {
                    e.preventDefault();
                    e.stopPropagation();
                }
                
                function highlightArea() {
                    document.getElementById('logoUploadArea').classList.add('highlight');
                }
                
                function unhighlightArea() {
                    document.getElementById('logoUploadArea').classList.remove('highlight');
                }
                
                function handleDrop(e) {
                    const dt = e.dataTransfer;
                    const files = dt.files;
                    
                    if (files.length > 0) {
                        processLogoFile(files[0]);
                    }
                }
                
                function processLogoFile(file) {
                    // التحقق من نوع الملف
                    if (!file.type.match('image.*')) {
                        showToast('يرجى رفع ملف صورة فقط', 'error');
                        return;
                    }
                    
                    // التحقق من الحجم (حد أقصى 2MB)
                    if (file.size > 2 * 1024 * 1024) {
                        showToast('حجم الملف كبير جداً (الحد الأقصى 2MB)', 'error');
                        return;
                    }
                    
                    // عرض معاينة للشعار
                    const reader = new FileReader();
                    reader.onload = function(e) {
                        const logoUploadArea = document.getElementById('logoUploadArea');
                        logoUploadArea.innerHTML = `
                            <img src="${e.target.result}" alt="Logo Preview" style="max-width: 100px; max-height: 100px;">
                            <p>${file.name}</p>
                            <button class="btn btn-sm btn-outline-danger" onclick="removeLogo()">
                                <i class="fas fa-times"></i> إزالة
                            </button>
                        `;
                        logoUploadArea.classList.add('has-logo');
                        
                        showToast('تم رفع الشعار بنجاح', 'success');
                    };
                    reader.readAsDataURL(file);
                }
                
                function removeLogo() {
                    const logoUploadArea = document.getElementById('logoUploadArea');
                    logoUploadArea.innerHTML = `
                        <i class="fas fa-cloud-upload-alt"></i>
                        <p>اسحب وأفلت صورة الشعار هنا</p>
                        <button class="btn btn-sm btn-outline-secondary" onclick="document.getElementById('logoUpload').click()">
                            اختر ملف
                        </button>
                    `;
                    logoUploadArea.classList.remove('has-logo');
                    document.getElementById('logoUpload').value = '';
                }
                
                // ========== الحصول على الموقع الجغرافي ==========
                function getCurrentLocation() {
                    if (!navigator.geolocation) {
                        showToast('متصفحك لا يدعم تحديد الموقع', 'error');
                        return;
                    }
                    
                    showToast('جاري تحديد موقعك...', 'info');
                    
                    navigator.geolocation.getCurrentPosition(
                        function(position) {
                            const lat = position.coords.latitude.toFixed(6);
                            const lng = position.coords.longitude.toFixed(6);
                            
                            document.getElementById('geoLat').value = lat;
                            document.getElementById('geoLng').value = lng;
                            
                            showToast(`تم تحديد موقعك: ${lat}, ${lng}`, 'success');
                        },
                        function(error) {
                            let errorMessage = 'تعذر تحديد الموقع';
                            switch(error.code) {
                                case error.PERMISSION_DENIED:
                                    errorMessage = 'تم رفض إذن الموقع';
                                    break;
                                case error.POSITION_UNAVAILABLE:
                                    errorMessage = 'معلومات الموقع غير متاحة';
                                    break;
                                case error.TIMEOUT:
                                    errorMessage = 'انتهت مهلة طلب الموقع';
                                    break;
                            }
                            showToast(errorMessage, 'error');
                        }
                    );
                }
                
                // ========== عرض الرسائل العائمة ==========
                function showToast(message, type = 'info') {
                    const toastContainer = document.getElementById('toastContainer');
                    const toastId = 'toast-' + Date.now();
                    
                    const icons = {
                        'success': 'fas fa-check-circle',
                        'error': 'fas fa-exclamation-circle',
                        'warning': 'fas fa-exclamation-triangle',
                        'info': 'fas fa-info-circle'
                    };
                    
                    const toast = document.createElement('div');
                    toast.className = `toast ${type}`;
                    toast.id = toastId;
                    toast.innerHTML = `
                        <i class="${icons[type] || icons.info}"></i>
                        <span>${message}</span>
                        <button class="toast-close" onclick="closeToast('${toastId}')">
                            <i class="fas fa-times"></i>
                        </button>
                    `;
                    
                    toastContainer.appendChild(toast);
                    
                    // إزالة تلقائية بعد 5 ثواني
                    setTimeout(() => {
                        closeToast(toastId);
                    }, 5000);
                }
                
                function closeToast(toastId) {
                    const toast = document.getElementById(toastId);
                    if (toast) {
                        toast.style.animation = 'slideOutRight 0.3s ease';
                        setTimeout(() => {
                            toast.remove();
                        }, 300);
                    }
                }
                
                // ========== جعل الدوال متاحة عالمياً ==========
                window.downloadSingleQr = downloadSingleQr;
                window.deleteQr = deleteQr;
                window.trackQrScan = trackQrScan;
                window.removeLogo = removeLogo;
                window.closeToast = closeToast;