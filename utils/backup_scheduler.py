import schedule
import time
import threading
from datetime import datetime
import os
from .file_handler import FileHandler

class BackupScheduler:
    """جدولة النسخ الاحتياطي التلقائي"""
    
    def __init__(self, db_path, backup_folder, app=None):
        self.db_path = db_path
        self.backup_folder = backup_folder
        self.app = app
        self.scheduler_thread = None
        self.running = False
        
        # إنشاء مجلد النسخ الاحتياطي
        os.makedirs(backup_folder, exist_ok=True)
    
    def create_backup(self):
        """إنشاء نسخة احتياطية"""
        try:
            if self.app:
                with self.app.app_context():
                    backup_path, error = FileHandler.backup_database(
                        self.db_path, 
                        self.backup_folder
                    )
                    
                    if error:
                        print(f"خطأ في النسخ الاحتياطي: {error}")
                    else:
                        timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
                        print(f"✅ تم إنشاء نسخة احتياطية في: {timestamp}")
                        
                        # تسجيل في ملف log
                        self.log_backup(backup_path)
                        
            return True
        except Exception as e:
            print(f"خطأ غير متوقع في النسخ الاحتياطي: {str(e)}")
            return False
    
    def log_backup(self, backup_path):
        """تسجيل عملية النسخ الاحتياطي"""
        log_file = os.path.join(self.backup_folder, 'backup_log.txt')
        timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        
        log_entry = f"{timestamp} - النسخ الاحتياطي: {os.path.basename(backup_path)}\n"
        
        try:
            with open(log_file, 'a', encoding='utf-8') as f:
                f.write(log_entry)
        except:
            pass
    
    def schedule_daily_backup(self, hour=2, minute=0):
        """جدولة نسخ احتياطي يومي"""
        schedule.every().day.at(f"{hour:02d}:{minute:02d}").do(self.create_backup)
        print(f"✅ تم جدولة النسخ الاحتياطي اليومي الساعة {hour:02d}:{minute:02d}")
    
    def schedule_weekly_backup(self, day='sunday', hour=3, minute=0):
        """جدولة نسخ احتياطي أسبوعي"""
        getattr(schedule.every(), day).at(f"{hour:02d}:{minute:02d}").do(self.create_backup)
        print(f"✅ تم جدولة النسخ الاحتياطي الأسبوعي يوم {day} الساعة {hour:02d}:{minute:02d}")
    
    def schedule_monthly_backup(self, day=1, hour=4, minute=0):
        """جدولة نسخ احتياطي شهري"""
        def monthly_job():
            if datetime.now().day == day:
                self.create_backup()
        
        schedule.every().day.at(f"{hour:02d}:{minute:02d}").do(monthly_job)
        print(f"✅ تم جدولة النسخ الاحتياطي الشهري يوم {day} الساعة {hour:02d}:{minute:02d}")
    
    def cleanup_old_backups(self, days_to_keep=30):
        """تنظيف النسخ الاحتياطية القديمة"""
        try:
            deleted_files, error = FileHandler.clean_old_files(
                self.backup_folder, 
                days_to_keep
            )
            
            if error:
                print(f"خطأ في تنظيف النسخ القديمة: {error}")
            elif deleted_files:
                print(f"تم حذف {len(deleted_files)} نسخة احتياطية قديمة")
            
            return deleted_files
        except Exception as e:
            print(f"خطأ في تنظيف النسخ القديمة: {str(e)}")
            return []
    
    def run_scheduler(self):
        """تشغيل المجدول في thread منفصل"""
        self.running = True
        print("🚀 بدء تشغيل مجدول النسخ الاحتياطي...")
        
        # تنظيف النسخ القديمة عند البدء
        self.cleanup_old_backups()
        
        while self.running:
            schedule.run_pending()
            time.sleep(60)  # التحقق كل دقيقة
    
    def start(self):
        """بدء خدمة الجدولة"""
        if self.scheduler_thread and self.scheduler_thread.is_alive():
            print("المجدول يعمل بالفعل")
            return
        
        # جدولة المهام
        self.schedule_daily_backup(hour=2, minute=0)
        self.schedule_weekly_backup(day='sunday', hour=3, minute=0)
        
        # بدء thread المجدول
        self.scheduler_thread = threading.Thread(target=self.run_scheduler, daemon=True)
        self.scheduler_thread.start()
    
    def stop(self):
        """إيقاف خدمة الجدولة"""
        self.running = False
        if self.scheduler_thread:
            self.scheduler_thread.join(timeout=5)
        print("⏹️ توقف مجدول النسخ الاحتياطي")
    
    def get_backup_info(self):
        """الحصول على معلومات النسخ الاحتياطية"""
        try:
            if not os.path.exists(self.backup_folder):
                return {
                    'total_backups': 0,
                    'total_size_mb': 0,
                    'latest_backup': None,
                    'backup_folder': self.backup_folder
                }
            
            backups = []
            total_size = 0
            
            for filename in os.listdir(self.backup_folder):
                if filename.endswith('.db'):
                    filepath = os.path.join(self.backup_folder, filename)
                    file_info = {
                        'name': filename,
                        'size_bytes': os.path.getsize(filepath),
                        'size_mb': round(os.path.getsize(filepath) / (1024 * 1024), 2),
                        'modified': datetime.fromtimestamp(os.path.getmtime(filepath)).strftime('%Y-%m-%d %H:%M:%S')
                    }
                    backups.append(file_info)
                    total_size += file_info['size_bytes']
            
            # ترتيب حسب التاريخ (الأحدث أولاً)
            backups.sort(key=lambda x: x['modified'], reverse=True)
            
            return {
                'total_backups': len(backups),
                'total_size_mb': round(total_size / (1024 * 1024), 2),
                'latest_backup': backups[0] if backups else None,
                'backup_folder': self.backup_folder,
                'backups': backups[:10]  # آخر 10 نسخ فقط
            }
            
        except Exception as e:
            print(f"خطأ في الحصول على معلومات النسخ: {str(e)}")
            return None