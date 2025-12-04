import os
import shutil
import hashlib
from datetime import datetime
from werkzeug.utils import secure_filename
import uuid

class FileHandler:
    """فئة لمعالجة وإدارة الملفات في النظام"""
    
    # الدلول المسموح بها للرفع
    ALLOWED_EXTENSIONS = {
        'images': {'png', 'jpg', 'jpeg', 'gif', 'svg', 'bmp', 'webp'},
        'documents': {'pdf', 'txt', 'csv', 'json', 'xml'},
        'archives': {'zip', 'rar', '7z'}
    }
    
    @staticmethod
    def allowed_file(filename, file_type='images'):
        """التحقق من نوع الملف"""
        if '.' not in filename:
            return False
        ext = filename.rsplit('.', 1)[1].lower()
        return ext in FileHandler.ALLOWED_EXTENSIONS.get(file_type, set())
    
    @staticmethod
    def generate_unique_filename(original_filename):
        """إنشاء اسم ملف فريد"""
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        unique_id = str(uuid.uuid4())[:8]
        name, ext = os.path.splitext(secure_filename(original_filename))
        return f"{name}_{timestamp}_{unique_id}{ext}"
    
    @staticmethod
    def save_uploaded_file(file, upload_folder, file_type='images'):
        """حفظ الملف المرفوع بأمان"""
        if not file or file.filename == '':
            return None, 'لم يتم اختيار ملف'
        
        if not FileHandler.allowed_file(file.filename, file_type):
            return None, 'نوع الملف غير مسموح به'
        
        # إنشاء اسم ملف آمن وفريد
        filename = FileHandler.generate_unique_filename(file.filename)
        
        # التأكد من وجود مجلد الرفع
        os.makedirs(upload_folder, exist_ok=True)
        
        # مسار الملف الكامل
        filepath = os.path.join(upload_folder, filename)
        
        try:
            # حفظ الملف
            file.save(filepath)
            
            # التحقق من حجم الملف (الحد الأقصى 5MB للصور)
            if file_type == 'images':
                max_size = 5 * 1024 * 1024  # 5MB
                if os.path.getsize(filepath) > max_size:
                    os.remove(filepath)
                    return None, 'حجم الملف كبير جداً (الحد الأقصى 5MB)'
            
            return filename, None
            
        except Exception as e:
            return None, f'خطأ في حفظ الملف: {str(e)}'
    
    @staticmethod
    def delete_file(filepath):
        """حذف ملف بأمان"""
        try:
            if os.path.exists(filepath):
                os.remove(filepath)
                return True, None
            return False, 'الملف غير موجود'
        except Exception as e:
            return False, f'خطأ في حذف الملف: {str(e)}'
    
    @staticmethod
    def get_file_hash(filepath, algorithm='sha256'):
        """حساب بصمة الملف"""
        hash_func = getattr(hashlib, algorithm, hashlib.sha256)
        
        try:
            with open(filepath, 'rb') as f:
                file_hash = hash_func()
                chunk = f.read(8192)
                while chunk:
                    file_hash.update(chunk)
                    chunk = f.read(8192)
            return file_hash.hexdigest()
        except Exception as e:
            return None
    
    @staticmethod
    def backup_database(db_path, backup_folder):
        """إنشاء نسخة احتياطية من قاعدة البيانات"""
        try:
            os.makedirs(backup_folder, exist_ok=True)
            
            timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
            backup_name = f"qr_database_backup_{timestamp}.db"
            backup_path = os.path.join(backup_folder, backup_name)
            
            shutil.copy2(db_path, backup_path)
            
            # الحفاظ على آخر 10 نسخ فقط
            backups = sorted(
                [f for f in os.listdir(backup_folder) if f.endswith('.db')],
                key=lambda x: os.path.getmtime(os.path.join(backup_folder, x)),
                reverse=True
            )
            
            for old_backup in backups[10:]:
                os.remove(os.path.join(backup_folder, old_backup))
            
            return backup_path, None
            
        except Exception as e:
            return None, f'خطأ في إنشاء النسخة الاحتياطية: {str(e)}'
    
    @staticmethod
    def restore_database(backup_path, db_path):
        """استعادة قاعدة البيانات من نسخة احتياطية"""
        try:
            if not os.path.exists(backup_path):
                return False, 'النسخة الاحتياطية غير موجودة'
            
            # إنشاء نسخة احتياطية من قاعدة البيانات الحالية أولاً
            current_backup = f"{db_path}.backup_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
            shutil.copy2(db_path, current_backup)
            
            # استعادة من النسخة الاحتياطية
            shutil.copy2(backup_path, db_path)
            
            return True, None
            
        except Exception as e:
            return False, f'خطأ في استعادة قاعدة البيانات: {str(e)}'
    
    @staticmethod
    def clean_old_files(folder_path, days_old=30):
        """تنظيف الملفات القديمة"""
        try:
            cutoff_time = datetime.now().timestamp() - (days_old * 24 * 60 * 60)
            deleted_files = []
            
            for filename in os.listdir(folder_path):
                filepath = os.path.join(folder_path, filename)
                if os.path.isfile(filepath):
                    file_time = os.path.getmtime(filepath)
                    if file_time < cutoff_time:
                        os.remove(filepath)
                        deleted_files.append(filename)
            
            return deleted_files, None
            
        except Exception as e:
            return [], f'خطأ في تنظيف الملفات: {str(e)}'
    
    @staticmethod
    def get_storage_info(folder_path):
        """الحصول على معلومات التخزين"""
        try:
            total_size = 0
            file_count = 0
            
            for dirpath, dirnames, filenames in os.walk(folder_path):
                for filename in filenames:
                    filepath = os.path.join(dirpath, filename)
                    total_size += os.path.getsize(filepath)
                    file_count += 1
            
            return {
                'total_size_bytes': total_size,
                'total_size_mb': round(total_size / (1024 * 1024), 2),
                'file_count': file_count,
                'folder_path': folder_path
            }
            
        except Exception as e:
            return None