from django.urls import path
from users import views

urlpatterns = [

    path('main_page/', views.main_page),
    path('register/', views.register_user, name='register_user'),
    path('login/', views.login_user, name='login_user'),

]
