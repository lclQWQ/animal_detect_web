from django.urls import path
from recognition import views

urlpatterns = [
    path('upload/', views.upload_and_recognize, name='upload_and_recognize'),

]