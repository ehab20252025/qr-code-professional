// ملف التحليلات والرسوم البيانية - يستخدم Chart.js

// المتغيرات العالمية
let dailyScansChart = null;
let qrTypesChart = null;

// ========== تهيئة المخططات ==========
document.addEventListener('DOMContentLoaded', function() {
    console.log('Analytics module loaded');
    
    // تهيئة المخططات
    initCharts();
    
    // تحديث البيانات كل 30 ثانية
    setInterval(updateCharts, 30000);
});

// ========== تهيئة المخططات ==========
function initCharts() {
    const dailyCtx = document.getElementById('dailyScansChart');
    const typesCtx = document.getElementById('qrTypesChart');
    
    if (dailyCtx) {
        dailyScansChart = new Chart(dailyCtx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'عدد مرات المسح',
                    data: [],
                    borderColor: 'rgba(74, 111, 165, 1)',
                    backgroundColor: 'rgba(74, 111, 165, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        display: true,
                        position: 'top',
                        rtl: true,
                        labels: {
                            font: {
                                family: 'Segoe UI'
                            }
                        }
                    },
                    tooltip: {
                        rtl: true,
                        titleFont: {
                            family: 'Segoe UI'
                        },
                        bodyFont: {
                            family: 'Segoe UI'
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'عدد المسح'
                        }
                    },
                    x: {
                        title: {
                            display: true,
                            text: 'التاريخ'
                        }
                    }
                }
            }
        });
    }
    
    if (typesCtx) {
        qrTypesChart = new Chart(typesCtx, {
            type: 'doughnut',
            data: {
                labels: [],
                datasets: [{
                    data: [],
                    backgroundColor: [
                        '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0',
                        '#9966FF', '#FF9F40', '#C9CBCF', '#8AC926'
                    ],
                    hoverBackgroundColor: [
                        '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0',
                        '#9966FF', '#FF9F40', '#C9CBCF', '#8AC926'
                    ],
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        display: true,
                        position: 'right',
                        rtl: true,
                        labels: {
                            font: {
                                family: 'Segoe UI',
                                size: 12
                            },
                            padding: 20
                        }
                    },
                    tooltip: {
                        rtl: true,
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = context.raw || 0;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = Math.round((value / total) * 100);
                                return `${label}: ${value} (${percentage}%)`;
                            }
                        }
                    }
                },
                cutout: '60%'
            }
        });
    }
    
    // تحميل البيانات الأولية
    updateCharts();
}

// ========== تحديث المخططات بالبيانات ==========
async function updateCharts() {
    await updateDailyScansChart();
    await updateQrTypesChart();
}

async function updateDailyScansChart() {
    if (!dailyScansChart) return;
    
    try {
        const data = await QRDataSource.getDailyScansData(7);
        if (data) {
            dailyScansChart.data.labels = data.labels;
            dailyScansChart.data.datasets[0].data = data.datasets[0].data;
            dailyScansChart.update();
        }
    } catch (error) {
        console.error('Error updating daily scans chart:', error);
    }
}

async function updateQrTypesChart() {
    if (!qrTypesChart) return;
    
    try {
        const data = await QRDataSource.getQRTypesData();
        if (data) {
            qrTypesChart.data.labels = data.labels;
            qrTypesChart.data.datasets[0].data = data.datasets[0].data;
            qrTypesChart.update();
        }
    } catch (error) {
        console.error('Error updating QR types chart:', error);
    }
}

// ========== أدوات تصدير المخططات ==========
function exportChartAsImage(chartId, format = 'png') {
    const chartCanvas = document.getElementById(chartId);
    if (!chartCanvas) return;
    
    const link = document.createElement('a');
    link.download = `chart-${chartId}-${new Date().toISOString().split('T')[0]}.${format}`;
    link.href = chartCanvas.toDataURL(`image/${format}`);
    link.click();
}

// ========== إنشاء تقارير متقدمة ==========
class AdvancedAnalytics {
    static generatePerformanceReport(qrCodes) {
        const report = {
            summary: {
                totalQRCodes: qrCodes.length,
                totalScans: qrCodes.reduce((sum, qr) => sum + qr.scan_count, 0),
                averageScans: 0,
                mostScannedQR: null,
                leastScannedQR: null
            },
            dailyActivity: {},
            typePerformance: {},
            recommendations: []
        };
        
        if (qrCodes.length > 0) {
            // حساب المتوسط
            report.summary.averageScans = report.summary.totalScans / report.summary.totalQRCodes;
            
            // الأكثر والأقل مسحاً
            report.summary.mostScannedQR = qrCodes.reduce((max, qr) => 
                qr.scan_count > max.scan_count ? qr : max
            );
            
            report.summary.leastScannedQR = qrCodes.reduce((min, qr) => 
                qr.scan_count < min.scan_count ? qr : min
            );
            
            // تحليل النشاط اليومي
            qrCodes.forEach(qr => {
                if (qr.last_scan) {
                    const date = qr.last_scan.split(' ')[0];
                    report.dailyActivity[date] = (report.dailyActivity[date] || 0) + qr.scan_count;
                }
            });
            
            // أداء الأنواع
            const typeStats = {};
            qrCodes.forEach(qr => {
                if (!typeStats[qr.type]) {
                    typeStats[qr.type] = {
                        count: 0,
                        totalScans: 0,
                        averageScans: 0
                    };
                }
                typeStats[qr.type].count++;
                typeStats[qr.type].totalScans += qr.scan_count;
            });
            
            // حساب المتوسط لكل نوع
            Object.keys(typeStats).forEach(type => {
                typeStats[type].averageScans = 
                    typeStats[type].totalScans / typeStats[type].count;
            });
            
            report.typePerformance = typeStats;
            
            // التوصيات
            if (report.summary.averageScans < 10) {
                report.recommendations.push({
                    type: 'warning',
                    message: 'متوسط المسح منخفض. حاول تحسين محتوى QR Codes.',
                    suggestion: 'أضف محتوى أكثر جاذبية أو استخدم ألوان وتصاميم أفضل.'
                });
            }
            
            const inactiveQRs = qrCodes.filter(qr => qr.scan_count === 0);
            if (inactiveQRs.length > 0) {
                report.recommendations.push({
                    type: 'info',
                    message: `لديك ${inactiveQRs.length} QR Code لم يتم مسحها أبداً.`,
                    suggestion: 'فكر في تحديث محتواها أو توزيعها في أماكن مختلفة.'
                });
            }
            
            const popularTypes = Object.entries(typeStats)
                .sort((a, b) => b[1].averageScans - a[1].averageScans)
                .slice(0, 2);
                
            if (popularTypes.length > 0) {
                report.recommendations.push({
                    type: 'success',
                    message: `أنواع QR الأكثر نجاحاً: ${popularTypes.map(t => t[0]).join(', ')}`,
                    suggestion: 'ركز على إنشاء المزيد من هذه الأنواع.'
                });
            }
        }
        
        return report;
    }
    
    static generateGrowthPrediction(qrCodes, days = 30) {
        if (qrCodes.length === 0) return null;
        
        const predictions = {
            dailyGrowthRate: 0,
            predictedScans: [],
            confidence: 'low'
        };
        
        // حساب متوسط النمو اليومي (مثال مبسط)
        const today = new Date();
        const lastWeekScans = [];
        
        for (let i = 6; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            const dateStr = date.toISOString().split('T')[0];
            
            const dailyScans = qrCodes.reduce((sum, qr) => {
                if (qr.last_scan && qr.last_scan.startsWith(dateStr)) {
                    return sum + qr.scan_count;
                }
                return sum;
            }, 0);
            
            lastWeekScans.push(dailyScans);
        }
        
        // حساب معدل النمو
        if (lastWeekScans.length > 1) {
            const growthRates = [];
            for (let i = 1; i < lastWeekScans.length; i++) {
                if (lastWeekScans[i-1] > 0) {
                    const rate = ((lastWeekScans[i] - lastWeekScans[i-1]) / lastWeekScans[i-1]) * 100;
                    growthRates.push(rate);
                }
            }
            
            if (growthRates.length > 0) {
                predictions.dailyGrowthRate = growthRates.reduce((a, b) => a + b, 0) / growthRates.length;
                
                // تقدير عدد المسح المستقبلي
                let currentScans = lastWeekScans[lastWeekScans.length - 1];
                for (let day = 1; day <= days; day++) {
                    currentScans *= (1 + predictions.dailyGrowthRate / 100);
                    predictions.predictedScans.push(Math.round(currentScans));
                }
                
                // تحديد مستوى الثقة
                const variance = growthRates.reduce((sum, rate) => {
                    return sum + Math.pow(rate - predictions.dailyGrowthRate, 2);
                }, 0) / growthRates.length;
                
                predictions.confidence = variance < 10 ? 'high' : variance < 25 ? 'medium' : 'low';
            }
        }
        
        return predictions;
    }
    
    static exportReport(report, format = 'json') {
        switch(format.toLowerCase()) {
            case 'json':
                const jsonData = JSON.stringify(report, null, 2);
                return {
                    data: jsonData,
                    mimeType: 'application/json',
                    filename: `qr-report-${new Date().toISOString().split('T')[0]}.json`
                };
                
            case 'html':
                const htmlData = this.generateHTMLReport(report);
                return {
                    data: htmlData,
                    mimeType: 'text/html',
                    filename: `qr-report-${new Date().toISOString().split('T')[0]}.html`
                };
                
            default:
                return null;
        }
    }
    
    static generateHTMLReport(report) {
        return `
        <!DOCTYPE html>
        <html dir="rtl" lang="ar">
        <head>
            <meta charset="UTF-8">
            <title>تقرير أداء QR Codes</title>
            <style>
                body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 40px; }
                .header { background: linear-gradient(135deg, #4a6fa5, #166088); color: white; padding: 30px; border-radius: 10px; }
                .section { margin: 30px 0; padding: 20px; border: 1px solid #ddd; border-radius: 10px; }
                .stat-card { background: #f8f9fa; padding: 15px; border-radius: 8px; margin: 10px 0; }
                .recommendation { padding: 10px; margin: 10px 0; border-radius: 5px; }
                .success { background: #d4edda; border-left: 5px solid #28a745; }
                .warning { background: #fff3cd; border-left: 5px solid #ffc107; }
                .info { background: #d1ecf1; border-left: 5px solid #17a2b8; }
                table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                th, td { padding: 12px; text-align: right; border-bottom: 1px solid #ddd; }
                th { background-color: #f2f2f2; }
            </style>
        </head>
        <body>
            <div class="header">
                <h1>📊 تقرير أداء QR Codes</h1>
                <p>تاريخ التقرير: ${new Date().toLocaleDateString('ar-SA')}</p>
            </div>
            
            <div class="section">
                <h2>📈 ملخص الأداء</h2>
                <div class="stat-card">
                    <strong>إجمالي QR Codes:</strong> ${report.summary.totalQRCodes}<br>
                    <strong>إجمالي مرات المسح:</strong> ${report.summary.totalScans}<br>
                    <strong>متوسط المسح لكل QR:</strong> ${report.summary.averageScans.toFixed(2)}<br>
                    <strong>أكثر QR مسحاً:</strong> ${report.summary.mostScannedQR ? report.summary.mostScannedQR.title : 'لا يوجد'}<br>
                    <strong>أقل QR مسحاً:</strong> ${report.summary.leastScannedQR ? report.summary.leastScannedQR.title : 'لا يوجد'}
                </div>
            </div>
            
            ${report.recommendations.length > 0 ? `
            <div class="section">
                <h2>💡 التوصيات</h2>
                ${report.recommendations.map(rec => `
                    <div class="recommendation ${rec.type}">
                        <strong>${rec.message}</strong><br>
                        ${rec.suggestion}
                    </div>
                `).join('')}
            </div>
            ` : ''}
            
            ${Object.keys(report.typePerformance).length > 0 ? `
            <div class="section">
                <h2>📊 أداء الأنواع</h2>
                <table>
                    <tr>
                        <th>النوع</th>
                        <th>العدد</th>
                        <th>إجمالي المسح</th>
                        <th>متوسط المسح</th>
                    </tr>
                    ${Object.entries(report.typePerformance).map(([type, stats]) => `
                        <tr>
                            <td>${type}</td>
                            <td>${stats.count}</td>
                            <td>${stats.totalScans}</td>
                            <td>${stats.averageScans.toFixed(2)}</td>
                        </tr>
                    `).join('')}
                </table>
            </div>
            ` : ''}
            
            <div class="section">
                <h2>📋 معلومات النظام</h2>
                <p><strong>تم إنشاء التقرير بواسطة:</strong> QR Code Generator Pro</p>
                <p><strong>وقت الإنشاء:</strong> ${new Date().toLocaleString('ar-SA')}</p>
                <p><strong>الإصدار:</strong> 1.0.0</p>
            </div>
        </body>
        </html>
        `;
    }
}

// ========== إدارة الإشعارات الذكية ==========
class SmartNotifications {
    constructor() {
        this.notifications = JSON.parse(localStorage.getItem('qrNotifications') || '[]');
        this.checkInterval = null;
    }
    
    startMonitoring() {
        if (this.checkInterval) {
            clearInterval(this.checkInterval);
        }
        
        // التحقق كل 5 دقائق
        this.checkInterval = setInterval(() => {
            this.checkForNotifications();
        }, 5 * 60 * 1000);
        
        // التحقق الأولي
        this.checkForNotifications();
    }
    
    stopMonitoring() {
        if (this.checkInterval) {
            clearInterval(this.checkInterval);
            this.checkInterval = null;
        }
    }
    
    async checkForNotifications() {
        try {
            const response = await fetch('/api/qrcodes');
            if (response.ok) {
                const qrCodes = await response.json();
                this.analyzeQRData(qrCodes);
            }
        } catch (error) {
            console.error('Error checking for notifications:', error);
        }
    }
    
    analyzeQRData(qrCodes) {
        const now = new Date();
        const newNotifications = [];
        
        // التحقق من QR Codes التي لم يتم مسحها أبداً
        const inactiveQRCodes = qrCodes.filter(qr => qr.scan_count === 0);
        if (inactiveQRCodes.length > 5) {
            newNotifications.push({
                id: 'inactive_qr',
                type: 'warning',
                title: 'QR Codes غير نشطة',
                message: `لديك ${inactiveQRCodes.length} QR Code لم يتم مسحها أبداً`,
                timestamp: now.toISOString(),
                action: { type: 'view', target: 'inactive' }
            });
        }
        
        // التحقق من النمو البطيء
        const totalScans = qrCodes.reduce((sum, qr) => sum + qr.scan_count, 0);
        const avgScans = qrCodes.length > 0 ? totalScans / qrCodes.length : 0;
        
        if (avgScans < 3 && qrCodes.length > 10) {
            newNotifications.push({
                id: 'low_engagement',
                type: 'warning',
                title: 'معدل تفاعل منخفض',
                message: 'متوسط المسح لكل QR أقل من 3 مرات',
                timestamp: now.toISOString(),
                action: { type: 'suggest', target: 'improve_content' }
            });
        }
        
        // التحقق من نجاح الحملات
        const successfulQRCodes = qrCodes.filter(qr => qr.scan_count > 50);
        if (successfulQRCodes.length > 0) {
            newNotifications.push({
                id: 'successful_qr',
                type: 'success',
                title: 'QR Codes ناجحة',
                message: `لديك ${successfulQRCodes.length} QR Code تم مسحها أكثر من 50 مرة`,
                timestamp: now.toISOString(),
                action: { type: 'celebrate', target: 'success' }
            });
        }
        
        // إضافة الإشعارات الجديدة
        newNotifications.forEach(notification => {
            if (!this.notifications.find(n => n.id === notification.id)) {
                this.notifications.push(notification);
                this.showBrowserNotification(notification);
            }
        });
        
        // حفظ في localStorage
        localStorage.setItem('qrNotifications', JSON.stringify(this.notifications));
        
        // تحديث عداد الإشعارات في الواجهة
        this.updateNotificationBadge();
    }
    
    showBrowserNotification(notification) {
        // التحقق من إذن الإشعارات
        if (!('Notification' in window)) {
            console.log('This browser does not support notifications');
            return;
        }
        
        if (Notification.permission === 'granted') {
            this.createNotification(notification);
        } else if (Notification.permission !== 'denied') {
            Notification.requestPermission().then(permission => {
                if (permission === 'granted') {
                    this.createNotification(notification);
                }
            });
        }
    }
    
    createNotification(notification) {
        const notif = new Notification(notification.title, {
            body: notification.message,
            icon: '/static/images/logo.png',
            tag: notification.id
        });
        
        notif.onclick = function() {
            window.focus();
            this.close();
            
            // تنفيذ الإجراء المطلوب
            if (notification.action) {
                handleNotificationAction(notification.action);
            }
        };
    }
    
    updateNotificationBadge() {
        const unreadCount = this.notifications.length;
        const badge = document.getElementById('notificationBadge');
        
        if (badge) {
            if (unreadCount > 0) {
                badge.textContent = unreadCount;
                badge.style.display = 'inline-block';
            } else {
                badge.style.display = 'none';
            }
        }
    }
    
    getAllNotifications() {
        return this.notifications;
    }
    
    markAsRead(notificationId) {
        const notification = this.notifications.find(n => n.id === notificationId);
        if (notification) {
            notification.read = true;
            localStorage.setItem('qrNotifications', JSON.stringify(this.notifications));
            this.updateNotificationBadge();
        }
    }
    
    clearAll() {
        this.notifications = [];
        localStorage.setItem('qrNotifications', JSON.stringify(this.notifications));
        this.updateNotificationBadge();
    }
}

// ========== معالجة إجراءات الإشعارات ==========
function handleNotificationAction(action) {
    switch(action.type) {
        case 'view':
            if (action.target === 'inactive') {
                // عرض QR Codes غير النشطة
                document.querySelector('.filter-buttons button[data-filter="all"]').click();
                showToast('تم عرض QR Codes غير النشطة', 'info');
            }
            break;
            
        case 'suggest':
            if (action.target === 'improve_content') {
                // عرض اقتراحات لتحسين المحتوى
                const suggestions = [
                    'أضف ألواناً جذابة لـ QR Codes',
                    'استخدم شعاراً مميزاً في المنتصف',
                    'حسن المحتوى ليكون أكثر فائدة',
                    'وزع QR Codes في أماكن مختلفة'
                ];
                const randomSuggestion = suggestions[Math.floor(Math.random() * suggestions.length)];
                showToast(`اقتراح: ${randomSuggestion}`, 'info');
            }
            break;
            
        case 'celebrate':
            // عرض رسالة تهنئة
            showToast('🎉 تهانينا! لديك QR Codes ناجحة جداً', 'success');
            break;
    }
}

// ========== جعل الدوال متاحة عالمياً ==========
window.AdvancedAnalytics = AdvancedAnalytics;
window.SmartNotifications = SmartNotifications;
window.exportChartAsImage = exportChartAsImage;

// تهيئة الإشعارات الذكية عند التحميل
document.addEventListener('DOMContentLoaded', function() {
    const notifications = new SmartNotifications();
    notifications.startMonitoring();
    window.qrNotifications = notifications;
});