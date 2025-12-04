from flask import Flask, render_template, request, jsonify, send_file, session
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
import qrcode
from io import BytesIO
import os
from datetime import datetime
import json
import base64

# إنشاء التطبيق
app = Flask(__name__, 
            template_folder='../frontend/templates',
            static_folder='../frontend/static')
CORS(app)

# تحميل الإعدادات
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'dev_key')
app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get('DATABASE_URL', 'sqlite:///qr.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)

# نموذج QR Code (مبسط بدون تسجيل دخول)
class QRCode(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200))
    content = db.Column(db.Text, nullable=False)
    qr_type = db.Column(db.String(50))  # url, text, wifi, etc.
    color = db.Column(db.String(20), default='#000000')
    bg_color = db.Column(db.String(20), default='#FFFFFF')
    size = db.Column(db.Integer, default=10)
    border = db.Column(db.Integer, default=4)
    custom_logo = db.Column(db.String(500))  # path to logo
    scan_count = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    last_scan = db.Column(db.DateTime)

# إنشاء الجداول
with app.app_context():
    db.create_all()

# ========== دوال توليد QR ==========
def generate_qr_code(data, **kwargs):
    """دالة أساسية لتوليد QR Code"""
    qr = qrcode.QRCode(
        version=kwargs.get('version', 1),
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=kwargs.get('size', 10),
        border=kwargs.get('border', 4),
    )
    qr.add_data(data)
    qr.make(fit=True)
    
    # إنشاء الصورة بالألوان المخصصة
    img = qr.make_image(
        fill_color=kwargs.get('fill_color', 'black'),
        back_color=kwargs.get('back_color', 'white')
    )
    
    # حفظ في الذاكرة
    img_buffer = BytesIO()
    img.save(img_buffer, format='PNG')
    img_buffer.seek(0)
    
    return img_buffer

def generate_qr_with_logo(data, logo_path, **kwargs):
    """توليد QR Code مع شعار في المنتصف"""
    # توليد QR الأساسي
    qr_img = generate_qr_code(data, **kwargs)
    
    # هنا يمكن إضافة الشعار (تخطيطي)
    # في الإصدارات المتقدمة، أضف دمج الصور
    return qr_img

# ========== نقاط النهاية (API Endpoints) ==========
@app.route('/')
def index():
    """الصفحة الرئيسية"""
    return render_template('index.html')

@app.route('/api/generate', methods=['POST'])
def generate_qr():
    """إنشاء QR Code جديد"""
    try:
        data = request.json
        content = data.get('content', '')
        title = data.get('title', 'Untitled QR')
        qr_type = data.get('type', 'text')
        
        # إعدادات التخصيص
        fill_color = data.get('color', '#000000')
        bg_color = data.get('bg_color', '#FFFFFF')
        size = data.get('size', 10)
        border = data.get('border', 4)
        
        if not content:
            return jsonify({'error': 'المحتوى مطلوب'}), 400
        
        # توليد QR
        qr_buffer = generate_qr_code(
            content,
            fill_color=fill_color,
            back_color=bg_color,
            size=size,
            border=border
        )
        
        # حفظ في قاعدة البيانات
        new_qr = QRCode(
            title=title,
            content=content,
            qr_type=qr_type,
            color=fill_color,
            bg_color=bg_color,
            size=size,
            border=border,
            scan_count=0
        )
        db.session.add(new_qr)
        db.session.commit()
        
        # تحويل الصورة لـ base64 للإرجاع
        qr_base64 = base64.b64encode(qr_buffer.getvalue()).decode('utf-8')
        
        return jsonify({
            'success': True,
            'qr_id': new_qr.id,
            'qr_image': f'data:image/png;base64,{qr_base64}',
            'download_url': f'/api/download/{new_qr.id}'
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/download/<int:qr_id>')
def download_qr(qr_id):
    """تحميل QR Code كصورة"""
    qr = QRCode.query.get_or_404(qr_id)
    qr_buffer = generate_qr_code(
        qr.content,
        fill_color=qr.color,
        back_color=qr.bg_color,
        size=qr.size,
        border=qr.border
    )
    
    return send_file(
        qr_buffer,
        mimetype='image/png',
        as_attachment=True,
        download_name=f'qr_{qr_id}_{qr.title}.png'
    )

@app.route('/api/qrcodes')
def get_qrcodes():
    """الحصول على قائمة جميع QR Codes"""
    qrcodes = QRCode.query.order_by(QRCode.created_at.desc()).all()
    
    result = []
    for qr in qrcodes:
        result.append({
            'id': qr.id,
            'title': qr.title,
            'type': qr.qr_type,
            'content_preview': qr.content[:50] + '...' if len(qr.content) > 50 else qr.content,
            'scan_count': qr.scan_count,
            'created_at': qr.created_at.strftime('%Y-%m-%d %H:%M'),
            'last_scan': qr.last_scan.strftime('%Y-%m-%d %H:%M') if qr.last_scan else None
        })
    
    return jsonify(result)

@app.route('/api/stats')
def get_stats():
    """إحصائيات النظام"""
    total_qr = QRCode.query.count()
    total_scans = db.session.query(db.func.sum(QRCode.scan_count)).scalar() or 0
    today_qr = QRCode.query.filter(
        db.func.date(QRCode.created_at) == db.func.date('now')
    ).count()
    
    return jsonify({
        'total_qr_codes': total_qr,
        'total_scans': total_scans,
        'today_qr_codes': today_qr,
        'avg_scans_per_qr': round(total_scans / total_qr, 2) if total_qr > 0 else 0
    })

@app.route('/api/scan/<int:qr_id>', methods=['POST'])
def track_scan(qr_id):
    """تتبع مسح QR Code"""
    qr = QRCode.query.get_or_404(qr_id)
    qr.scan_count += 1
    qr.last_scan = datetime.utcnow()
    db.session.commit()
    
    return jsonify({
        'success': True,
        'new_count': qr.scan_count
    })

@app.route('/api/delete/<int:qr_id>', methods=['DELETE'])
def delete_qr(qr_id):
    """حذف QR Code"""
    qr = QRCode.query.get_or_404(qr_id)
    db.session.delete(qr)
    db.session.commit()
    
    return jsonify({'success': True})

if __name__ == '__main__':
    app.run(debug=True, port=5000)