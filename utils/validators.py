import re
import json
from urllib.parse import urlparse

class Validators:
    """فئة للتحقق من صحة البيانات المدخلة"""
    
    @staticmethod
    def validate_email(email):
        """التحقق من صحة البريد الإلكتروني"""
        pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        return bool(re.match(pattern, email)) if email else False
    
    @staticmethod
    def validate_phone(phone):
        """التحقق من صحة رقم الهاتف"""
        # دعم الأرقام الدولية
        pattern = r'^\+?[1-9]\d{7,14}$'
        return bool(re.match(pattern, phone.replace(' ', ''))) if phone else False
    
    @staticmethod
    def validate_url(url):
        """التحقق من صحة الرابط"""
        try:
            result = urlparse(url)
            return all([result.scheme, result.netloc])
        except:
            return False
    
    @staticmethod
    def validate_content(content, content_type='text', max_length=4000):
        """التحقق من صحة المحتوى"""
        if not content or len(content.strip()) == 0:
            return False, 'المحتوى لا يمكن أن يكون فارغاً'
        
        if len(content) > max_length:
            return False, f'المحتوى طويل جداً (الحد الأقصى {max_length} حرف)'
        
        # تحقق خاص حسب نوع المحتوى
        if content_type == 'url':
            if not content.startswith(('http://', 'https://')):
                content = 'https://' + content
            
            if not Validators.validate_url(content):
                return False, 'الرابط غير صالح'
        
        elif content_type == 'email':
            if not Validators.validate_email(content):
                return False, 'البريد الإلكتروني غير صالح'
        
        elif content_type == 'phone':
            if not Validators.validate_phone(content):
                return False, 'رقم الهاتف غير صالح'
        
        return True, 'المحتوى صالح'
    
    @staticmethod
    def validate_wifi_data(ssid, password, security):
        """التحقق من بيانات WiFi"""
        if not ssid or len(ssid.strip()) == 0:
            return False, 'اسم الشبكة مطلوب'
        
        if len(ssid) > 32:
            return False, 'اسم الشبكة طويل جداً'
        
        if password and len(password) > 63:
            return False, 'كلمة المرور طويلة جداً'
        
        valid_securities = ['WPA', 'WEP', 'nopass']
        if security not in valid_securities:
            return False, 'نوع الحماية غير صالح'
        
        return True, 'بيانات WiFi صالحة'
    
    @staticmethod
    def validate_vcard_data(name, phone, email):
        """التحقق من بيانات vCard"""
        if not name or len(name.strip()) == 0:
            return False, 'الاسم مطلوب'
        
        if not phone or len(phone.strip()) == 0:
            return False, 'رقم الهاتف مطلوب'
        
        if not Validators.validate_phone(phone):
            return False, 'رقم الهاتف غير صالح'
        
        if not email or len(email.strip()) == 0:
            return False, 'البريد الإلكتروني مطلوب'
        
        if not Validators.validate_email(email):
            return False, 'البريد الإلكتروني غير صالح'
        
        return True, 'بيانات vCard صالحة'
    
    @staticmethod
    def validate_geo_data(lat, lng):
        """التحقق من بيانات الموقع الجغرافي"""
        try:
            lat_float = float(lat)
            lng_float = float(lng)
            
            if not (-90 <= lat_float <= 90):
                return False, 'خط العرض يجب أن يكون بين -90 و 90'
            
            if not (-180 <= lng_float <= 180):
                return False, 'خط الطول يجب أن يكون بين -180 و 180'
            
            return True, 'بيانات الموقع صالحة'
            
        except ValueError:
            return False, 'إحداثيات الموقع غير صالحة'
    
    @staticmethod
    def validate_json(data):
        """التحقق من صحة JSON"""
        try:
            json.loads(data)
            return True, 'JSON صالح'
        except json.JSONDecodeError as e:
            return False, f'JSON غير صالح: {str(e)}'
    
    @staticmethod
    def sanitize_input(text):
        """تنظيف الإدخال من الأحرف الخطرة"""
        if not text:
            return ''
        
        # إزالة علامات HTML
        text = re.sub(r'<[^>]*>', '', text)
        
        # إزالة الأحرف الخاصة الخطرة
        text = re.sub(r'[;\'"\\]', '', text)
        
        # قص المسافات الزائدة
        text = ' '.join(text.split())
        
        return text.strip()
    
    @staticmethod
    def validate_color(color):
        """التحقق من صحة لون HEX"""
        pattern = r'^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$'
        return bool(re.match(pattern, color)) if color else False
    
    @staticmethod
    def validate_qr_settings(size, border, color, bg_color):
        """التحقق من إعدادات QR"""
        errors = []
        
        if not (5 <= size <= 20):
            errors.append('الحجم يجب أن يكون بين 5 و 20')
        
        if not (1 <= border <= 10):
            errors.append('الحدود يجب أن تكون بين 1 و 10')
        
        if not Validators.validate_color(color):
            errors.append('لون QR غير صالح')
        
        if not Validators.validate_color(bg_color):
            errors.append('لون الخلفية غير صالح')
        
        if color == bg_color:
            errors.append('لون QR ولون الخلفية لا يمكن أن يكونا متماثلين')
        
        return len(errors) == 0, errors