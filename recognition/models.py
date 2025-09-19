from django.db import models
from django.utils import timezone
import uuid
from users.models import UserInfo


# Create your models here.
class AnimalImage(models.Model):
    """存储用户上传的图片（二进制数据）"""
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )
    user = models.ForeignKey(
        UserInfo,
        on_delete=models.CASCADE,
        related_name='animal_images',
        verbose_name="上传用户"
    )
    image_data = models.BinaryField(
        verbose_name="图片数据"
    )
    content_type = models.CharField(
        max_length=100,
        verbose_name="文件类型"
    )
    original_filename = models.CharField(
        max_length=255,
        verbose_name="原始文件名"
    )
    uploaded_at = models.DateTimeField(
        auto_now_add=True,
        verbose_name="上传时间"
    )

    class Meta:
        verbose_name = "动物图片"
        verbose_name_plural = "动物图片"
        ordering = ['-uploaded_at']
        indexes = [
            models.Index(fields=['uploaded_at']),
        ]

    def __str__(self):
        return f"{self.original_filename} ({self.user.username})"

    def get_image_size(self):
        """获取图片大小（KB）"""
        return len(self.image_data) / 1024

    def get_image_format(self):
        """获取图片格式"""
        return self.content_type.split('/')[-1].upper()


class RecognitionRecord(models.Model):
    """动物识别记录"""
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )
    user = models.ForeignKey(
        UserInfo,
        on_delete=models.CASCADE,
        related_name='recognition_records',
        verbose_name="用户"
    )
    image = models.ForeignKey(
        AnimalImage,
        on_delete=models.CASCADE,
        related_name='recognition_records',
        verbose_name="识别图片"
    )
    animal_name = models.CharField(
        max_length=100,
        verbose_name="动物名称"
    )
    confidence = models.FloatField(
        verbose_name="置信度"
    )
    created_at = models.DateTimeField(
        auto_now_add=True,
        verbose_name="识别时间"
    )

    class Meta:
        verbose_name = "动物识别记录"
        verbose_name_plural = "动物识别记录"
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['created_at']),
            models.Index(fields=['animal_name']),
        ]

    def __str__(self):
        return f"{self.animal_name} ({self.confidence:.0%})"

    @property
    def formatted_date(self):
        """格式化日期显示"""
        return self.created_at.strftime('%Y-%m-%d %H:%M')
