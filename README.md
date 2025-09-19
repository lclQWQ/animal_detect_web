# 请安装项目所需依赖，例如Django

### 对于识别动物部分功能，需安装OpenCV库以及PaddlePaddle库和相关模型。

pip install opencv-python

pip install paddlepaddle

pip install paddlehub

hub install resnet50_vd_animals==1.1.0

**注意：protobuf版本最好为3.20.2，否则可能无法下载resnet50_vd_animals**

# 部署到服务器

### 把项目代码上传到服务器，并安装好依赖库。

### setting.py设置
```python
DEBUG=False # 若要在生产环境下使用，请设置为False；在开发环境下，请设置为True

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.mysql',
        'NAME': 'your_database_name',  # 数据库名称
        'USER': 'your_username',  # 数据库用户名
        'PASSWORD': 'your_password',  # 数据库密码
        'HOST': '127.0.0.1',  # 数据库主机
        'PORT': '3306',  # 数据库端口
    }
}
```

### 服务器安装gunicorn，nginx，mysql



#### nginx.conf配置：
```text
user  byhy;          # 设置你自己的服务器用户名
worker_processes  2; # 启动两个Nginx worker 进程

events {
    # 每个工作进程 可以同时接收 1024 个连接
    worker_connections  1024; 
}

# 配置 Nginx worker 进程 最大允许 2000个网络连接
worker_rlimit_nofile 2000;

http {
    include       mime.types;
    default_type  application/octet-stream;

    sendfile        on;

    keepalive_timeout  30;

    gzip  on;

    # 配置 动态服务器（比如Gunicorn/Django）
    # 主要配置 名称（这里是apiserver） 地址和端口    
    upstream apiserver  {

        # maintain a maximum of 20 idle connections to each upstream server
        keepalive 20;

        server 127.0.0.1:8000; # 设置Django/Gunicorn 服务器的IP地址和端口
    }

    # 配置 HTTP 服务器信息
    server {
        # 配置网站的域名，这里请改为你申请的域名， 如果没有域名，使用你服务器的IP地址代替。
        server_name  xx.xx.xx.xx;  

        # 配置访问静态文件的根目录，        
        root /home/byhy/bysms_frontend/z_dist;

        # 配置动态数据请求怎么处理
        # 下面这个配置项说明了，当 HTTP 请求 URL以 / 开头，
        # 则转发给 apiserver 服务器进程去处理        
        location /     {
            proxy_pass         http://apiserver;
            proxy_set_header   Host $host;
        }
    }

}


```
配置好nginx.conf后，启动nginx：
```bash
sudo nginx -c /etc/nginx/nginx.conf
```

启动gunicorn,设置Django项目的路径和wsgi文件名称:webproject.wsgi
```bash
gunicorn --workers 3 --bind 127.0.0.1:8000 webproject.wsgi:application
```


### 至此应该没什么问题了，然后访问时输入服务器IP/users/main_page即可访问项目的主页。例：10.16.xx.xx/users/main_page
