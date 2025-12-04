// دوال متقدمة لتوليد ومعالجة رموز QR

// ========== إنشاء QR Code على العميل (بدون خادم) ==========
class ClientQRGenerator {
    constructor() {
        this.qrCodeUrl = 'https://api.qrserver.com/v1/create-qr-code/';
    }
    
    // توليد QR بسيط باستخدام API خارجي
    generateSimpleQR(content, options = {}) {
        const params = new URLSearchParams({
            data: content,
            size: options.size || '300x300',
            color: options.color || '000000',
            bgcolor: options.bgcolor || 'ffffff',
            format: options.format || 'png',
            margin: options.margin || '10',
            qzone: options.qzone || '1'
        });
        
        return `${this.qrCodeUrl}?${params.toString()}`;
    }
    
    // إنشاء QR مع شعار
    generateQRWithLogo(content, logoUrl, options = {}) {
        const params = new URLSearchParams({
            data: content,
            size: options.size || '300x300',
            color: options.color || '000000',
            bgcolor: options.bgcolor || 'ffffff',
            format: options.format || 'png',
            margin: options.margin || '10'
        });
        
        // إذا كان هناك شعار
        if (logoUrl) {
            params.append('logo', logoUrl);
            params.append('logosize', options.logoSize || '70');
        }
        
        return `${this.qrCodeUrl}?${params.toString()}`;
    }
    
    // تحويل نص إلى صورة QR محلياً (إذا كان هناك مكتبة QR في العميل)
    generateLocalQR(content, canvasId) {
        try {
            // هذه الدالة تتطلب مكتبة qrcode.js في العميل
            if (typeof QRCode !== 'undefined') {
                const canvas = document.getElementById(canvasId);
                if (canvas) {
                    QRCode.toCanvas(canvas, content, {
                        width: 300,
                        margin: 2,
                        color: {
                            dark: '#000000',
                            light: '#ffffff'
                        }
                    });
                    return true;
                }
            }
            return false;
        } catch (error) {
            console.error('Error generating local QR:', error);
            return false;
        }
    }
}

// ========== أدوات لتحليل QR Codes ==========
class QRAnalyzer {
    // استخراج نوع المحتوى من QR
    static analyzeContent(content) {
        const analysis = {
            type: 'unknown',
            details: {},
            isValid: false
        };
        
        if (!content) return analysis;
        
        analysis.isValid = true;
        
        // تحليل الروابط
        if (content.startsWith('http://') || content.startsWith('https://')) {
            analysis.type = 'url';
            analysis.details = {
                url: content,
                domain: this.extractDomain(content),
                isSecure: content.startsWith('https://')
            };
        }
        // تحليل البريد الإلكتروني
        else if (content.startsWith('mailto:')) {
            analysis.type = 'email';
            const emailMatch = content.match(/mailto:([^?]+)/);
            if (emailMatch) {
                analysis.details.email = emailMatch[1];
            }
        }
        // تحليل WiFi
        else if (content.startsWith('WIFI:')) {
            analysis.type = 'wifi';
            const wifiData = this.parseWifiString(content);
            analysis.details = wifiData;
        }
        // تحليل vCard
        else if (content.includes('BEGIN:VCARD')) {
            analysis.type = 'vcard';
            analysis.details = this.parseVCard(content);
        }
        // تحليل SMS
        else if (content.startsWith('smsto:')) {
            analysis.type = 'sms';
            const smsMatch = content.match(/smsto:([^:]+):?(.*)/);
            if (smsMatch) {
                analysis.details.phone = smsMatch[1];
                analysis.details.message = smsMatch[2] || '';
            }
        }
        // تحليل الموقع الجغرافي
        else if (content.startsWith('geo:')) {
            analysis.type = 'geo';
            const geoMatch = content.match(/geo:([^,]+),([^,]+)/);
            if (geoMatch) {
                analysis.details.latitude = geoMatch[1];
                analysis.details.longitude = geoMatch[2];
            }
        }
        // تحليل الهاتف
        else if (content.startsWith('tel:')) {
            analysis.type = 'phone';
            analysis.details.phone = content.replace('tel:', '');
        }
        // نص عادي
        else {
            analysis.type = 'text';
            analysis.details = {
                length: content.length,
                hasArabic: /[\u0600-\u06FF]/.test(content),
                hasNumbers: /\d/.test(content),
                hasSpecialChars: /[!@#$%^&*(),.?":{}|<>]/.test(content)
            };
        }
        
        return analysis;
    }
    
    static extractDomain(url) {
        try {
            const urlObj = new URL(url);
            return urlObj.hostname;
        } catch {
            return 'unknown';
        }
    }
    
    static parseWifiString(wifiString) {
        const result = {
            ssid: '',
            password: '',
            security: 'nopass',
            hidden: false
        };
        
        // إزالة WIFI: من البداية
        const data = wifiString.replace('WIFI:', '');
        
        // تقسيم البيانات
        const parts = data.split(';');
        parts.forEach(part => {
            if (part.startsWith('S:')) {
                result.ssid = part.substring(2);
            } else if (part.startsWith('T:')) {
                result.security = part.substring(2);
            } else if (part.startsWith('P:')) {
                result.password = part.substring(2);
            } else if (part.startsWith('H:')) {
                result.hidden = part.substring(2) === 'true';
            }
        });
        
        return result;
    }
    
    static parseVCard(vcardString) {
        const result = {
            name: '',
            phone: '',
            email: '',
            company: '',
            title: ''
        };
        
        const lines = vcardString.split('\n');
        lines.forEach(line => {
            if (line.startsWith('FN:')) {
                result.name = line.substring(3);
            } else if (line.startsWith('TEL:')) {
                result.phone = line.substring(4);
            } else if (line.startsWith('EMAIL:')) {
                result.email = line.substring(6);
            } else if (line.startsWith('ORG:')) {
                result.company = line.substring(4);
            } else if (line.startsWith('TITLE:')) {
                result.title = line.substring(6);
            }
        });
        
        return result;
    }
}

// ========== مصمم قوالب QR ==========
class QRTemplateDesigner {
    static templates = {
        modern: {
            name: 'مودرن',
            color: '#2196F3',
            bgColor: '#FFFFFF',
            size: 12,
            border: 4,
            hasLogo: true,
            logoPosition: 'center'
        },
        elegant: {
            name: 'أنيق',
            color: '#9C27B0',
            bgColor: '#F3E5F5',
            size: 10,
            border: 6,
            hasLogo: false,
            gradient: true
        },
        business: {
            name: 'أعمال',
            color: '#000000',
            bgColor: '#F5F5F5',
            size: 8,
            border: 8,
            hasLogo: true,
            logoPosition: 'bottom-right'
        },
        colorful: {
            name: 'ملون',
            color: '#FF5722',
            bgColor: '#FFF3E0',
            size: 15,
            border: 3,
            hasLogo: false,
            pattern: 'dots'
        },
        minimal: {
            name: 'مينيمال',
            color: '#607D8B',
            bgColor: '#FFFFFF',
            size: 6,
            border: 10,
            hasLogo: false,
            style: 'clean'
        }
    };
    
    static applyTemplate(templateName, formElements) {
        const template = this.templates[templateName];
        if (!template) {
            console.warn(`Template ${templateName} not found`);
            return false;
        }
        
        // تطبيق الإعدادات على النموذج
        if (formElements.colorPicker) {
            formElements.colorPicker.value = template.color;
            formElements.colorPicker.dispatchEvent(new Event('input'));
        }
        
        if (formElements.bgColorPicker) {
            formElements.bgColorPicker.value = template.bgColor;
            formElements.bgColorPicker.dispatchEvent(new Event('input'));
        }
        
        if (formElements.sizeSlider) {
            formElements.sizeSlider.value = template.size;
            formElements.sizeSlider.dispatchEvent(new Event('input'));
        }
        
        if (formElements.borderSlider) {
            formElements.borderSlider.value = template.border;
            formElements.borderSlider.dispatchEvent(new Event('input'));
        }
        
        return true;
    }
    
    static getTemplatePreview(templateName) {
        const template = this.templates[templateName];
        if (!template) return null;
        
        return {
            name: template.name,
            color: template.color,
            bgColor: template.bgColor,
            cssPreview: this.generateCSSPreview(template)
        };
    }
    
    static generateCSSPreview(template) {
        return `
            .qr-template-${template.name.toLowerCase()} {
                background-color: ${template.bgColor};
                border: ${template.border}px solid #ddd;
                padding: 20px;
            }
            .qr-template-${template.name.toLowerCase()} .qr-code {
                fill: ${template.color};
            }
        `;
    }
}

// ========== مدير حملات QR ==========
class QRCampaignManager {
    constructor() {
        this.campaigns = JSON.parse(localStorage.getItem('qrCampaigns') || '[]');
    }
    
    createCampaign(name, description, qrCodes = []) {
        const campaign = {
            id: Date.now().toString(),
            name,
            description,
            qrCodes,
            createdAt: new Date().toISOString(),
            stats: {
                totalScans: 0,
                lastScan: null,
                scansByDay: {}
            }
        };
        
        this.campaigns.push(campaign);
        this.saveToLocalStorage();
        return campaign;
    }
    
    addQRToCampaign(campaignId, qrId, qrData) {
        const campaign = this.campaigns.find(c => c.id === campaignId);
        if (campaign) {
            campaign.qrCodes.push({
                qrId,
                qrData,
                addedAt: new Date().toISOString(),
                scanCount: 0
            });
            this.saveToLocalStorage();
            return true;
        }
        return false;
    }
    
    recordScan(campaignId, qrId) {
        const campaign = this.campaigns.find(c => c.id === campaignId);
        if (campaign) {
            campaign.stats.totalScans++;
            campaign.stats.lastScan = new Date().toISOString();
            
            const today = new Date().toISOString().split('T')[0];
            campaign.stats.scansByDay[today] = (campaign.stats.scansByDay[today] || 0) + 1;
            
            const qr = campaign.qrCodes.find(q => q.qrId === qrId);
            if (qr) {
                qr.scanCount++;
            }
            
            this.saveToLocalStorage();
            return true;
        }
        return false;
    }
    
    getCampaignStats(campaignId) {
        const campaign = this.campaigns.find(c => c.id === campaignId);
        if (!campaign) return null;
        
        return {
            ...campaign.stats,
            qrCount: campaign.qrCodes.length,
            averageScansPerQR: campaign.qrCodes.length > 0 
                ? campaign.stats.totalScans / campaign.qrCodes.length 
                : 0,
            mostScannedQR: campaign.qrCodes.reduce((max, qr) => 
                qr.scanCount > max.scanCount ? qr : max, 
                { scanCount: 0 }
            )
        };
    }
    
    saveToLocalStorage() {
        localStorage.setItem('qrCampaigns', JSON.stringify(this.campaigns));
    }
    
    getAllCampaigns() {
        return this.campaigns;
    }
}

// ========== مصدر بيانات QR (للمخططات) ==========
class QRDataSource {
    static async getDailyScansData(days = 7) {
        try {
            const response = await fetch('/api/qrcodes');
            if (response.ok) {
                const qrCodes = await response.json();
                
                // حساب المسح اليومي (هذا مثال مبسط)
                const dailyData = {};
                const today = new Date();
                
                for (let i = days - 1; i >= 0; i--) {
                    const date = new Date(today);
                    date.setDate(date.getDate() - i);
                    const dateStr = date.toISOString().split('T')[0];
                    dailyData[dateStr] = 0;
                }
                
                // في تطبيق حقيقي، ستأتي هذه البيانات من الخادم
                // هذا مجرد مثال توضيحي
                qrCodes.forEach(qr => {
                    if (qr.last_scan) {
                        const scanDate = qr.last_scan.split(' ')[0];
                        if (dailyData[scanDate] !== undefined) {
                            dailyData[scanDate] += qr.scan_count;
                        }
                    }
                });
                
                // تحويل إلى صيغة Chart.js
                return {
                    labels: Object.keys(dailyData),
                    datasets: [{
                        label: 'عدد مرات المسح',
                        data: Object.values(dailyData),
                        backgroundColor: 'rgba(74, 111, 165, 0.2)',
                        borderColor: 'rgba(74, 111, 165, 1)',
                        borderWidth: 2,
                        fill: true
                    }]
                };
            }
            return null;
        } catch (error) {
            console.error('Error getting daily scans data:', error);
            return null;
        }
    }
    
    static async getQRTypesData() {
        try {
            const response = await fetch('/api/qrcodes');
            if (response.ok) {
                const qrCodes = await response.json();
                
                // تجميع حسب النوع
                const typeCounts = {};
                qrCodes.forEach(qr => {
                    typeCounts[qr.type] = (typeCounts[qr.type] || 0) + 1;
                });
                
                // ألوان لكل نوع
                const typeColors = {
                    'text': '#FF6384',
                    'url': '#36A2EB',
                    'wifi': '#FFCE56',
                    'vcard': '#4BC0C0',
                    'email': '#9966FF',
                    'sms': '#FF9F40',
                    'geo': '#C9CBCF'
                };
                
                return {
                    labels: Object.keys(typeCounts).map(type => 
                        type === 'text' ? 'نص' :
                        type === 'url' ? 'رابط' :
                        type === 'wifi' ? 'واي فاي' :
                        type === 'vcard' ? 'بطاقة اتصال' :
                        type === 'email' ? 'بريد' :
                        type === 'sms' ? 'رسالة' :
                        type === 'geo' ? 'موقع' : type
                    ),
                    datasets: [{
                        data: Object.values(typeCounts),
                        backgroundColor: Object.keys(typeCounts).map(type => 
                            typeColors[type] || '#CCCCCC'
                        ),
                        hoverBackgroundColor: Object.keys(typeCounts).map(type => 
                            typeColors[type] || '#CCCCCC'
                        )
                    }]
                };
            }
            return null;
        } catch (error) {
            console.error('Error getting QR types data:', error);
            return null;
        }
    }
}

// ========== التصدير والاستيراد ==========
class QRExporter {
    static exportAsJSON(qrData) {
        const dataStr = JSON.stringify(qrData, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
        
        return {
            data: dataStr,
            uri: dataUri,
            filename: `qr-codes-${new Date().toISOString().split('T')[0]}.json`
        };
    }
    
    static exportAsCSV(qrData) {
        let csv = 'ID,Title,Type,Content,Scans,Created\n';
        
        qrData.forEach(qr => {
            const row = [
                qr.id,
                `"${qr.title.replace(/"/g, '""')}"`,
                qr.type,
                `"${qr.content_preview.replace(/"/g, '""')}"`,
                qr.scan_count,
                qr.created_at
            ].join(',');
            csv += row + '\n';
        });
        
        const dataUri = 'data:text/csv;charset=utf-8,'+ encodeURIComponent(csv);
        
        return {
            data: csv,
            uri: dataUri,
            filename: `qr-codes-${new Date().toISOString().split('T')[0]}.csv`
        };
    }
    
    static async generateBatchQRCodes(qrList, options = {}) {
        // دالة لإنشاء مجموعة من QR Codes دفعة واحدة
        const batchResults = [];
        
        for (const qrItem of qrList) {
            try {
                const qrData = {
                    content: qrItem.content,
                    title: qrItem.title || `QR ${qrList.indexOf(qrItem) + 1}`,
                    type: qrItem.type || 'text',
                    ...options
                };
                
                const response = await fetch('/api/generate', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(qrData)
                });
                
                if (response.ok) {
                    const result = await response.json();
                    batchResults.push({
                        success: true,
                        data: result,
                        originalItem: qrItem
                    });
                } else {
                    batchResults.push({
                        success: false,
                        error: 'Failed to generate QR',
                        originalItem: qrItem
                    });
                }
            } catch (error) {
                batchResults.push({
                    success: false,
                    error: error.message,
                    originalItem: qrItem
                });
            }
            
            // تأخير بسيط بين الطلبات
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        return batchResults;
    }
}

// ========== جعل الكلاسات متاحة عالمياً ==========
window.ClientQRGenerator = ClientQRGenerator;
window.QRAnalyzer = QRAnalyzer;
window.QRTemplateDesigner = QRTemplateDesigner;
window.QRCampaignManager = QRCampaignManager;
window.QRDataSource = QRDataSource;
window.QRExporter = QRExporter;

// ========== تهيئة عند التحميل ==========
document.addEventListener('DOMContentLoaded', function() {
    console.log('QR Generator Advanced Tools loaded');
    
    // إضافة قوالب التصميم لواجهة المستخدم
    addTemplateButtons();
});

function addTemplateButtons() {
    const advancedCard = document.querySelector('.advanced-card .card-body');
    if (advancedCard) {
        const templateSection = document.createElement('div');
        templateSection.className = 'template-section';
        templateSection.innerHTML = `
            <label><i class="fas fa-palette"></i> قوالب التصميم السريعة</label>
            <div class="template-buttons">
                ${Object.keys(QRTemplateDesigner.templates).map(template => `
                    <button class="btn btn-sm btn-outline-secondary template-btn" data-template="${template}">
                        ${QRTemplateDesigner.templates[template].name}
                    </button>
                `).join('')}
            </div>
        `;
        
        advancedCard.appendChild(templateSection);
        
        // إضافة مستمعي الأحداث للأزرار
        document.querySelectorAll('.template-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const templateName = this.getAttribute('data-template');
                const template = QRTemplateDesigner.templates[templateName];
                
                if (template) {
                    const formElements = {
                        colorPicker: document.getElementById('qrColor'),
                        bgColorPicker: document.getElementById('qrBgColor'),
                        sizeSlider: document.getElementById('qrSize'),
                        borderSlider: document.getElementById('qrBorder')
                    };
                    
                    QRTemplateDesigner.applyTemplate(templateName, formElements);
                    showToast(`تم تطبيق قالب ${template.name}`, 'success');
                }
            });
        });
    }
}