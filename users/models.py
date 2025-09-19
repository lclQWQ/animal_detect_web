from django.contrib.auth.models import User
from django.db import models
from django.contrib.auth.hashers import make_password


# Create your models here.



class UserInfo(models.Model):
    username = models.CharField(max_length=20, unique=True)
    phone_number = models.CharField(max_length=20, unique=True)
    password = models.CharField(max_length=128)

    def set_password(self, raw_password):
        self.password = make_password(raw_password)

    def save(self, *args, **kwargs):
        if not self.password.startswith('pbkdf2_sha256$'):
            self.set_password(self.password)
        super().save(*args, **kwargs)
