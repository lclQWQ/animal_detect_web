from django.db.models import Q
from django.shortcuts import render, HttpResponse
from django.http import JsonResponse
from django.views.decorators.http import require_POST
from .models import UserInfo
import json
from django.contrib.auth.hashers import make_password, check_password
from django.views.decorators.csrf import csrf_exempt




# Create your views here.


def main_page(request):
    if request.method == "GET":
        return render(request, "main_page.html")


@csrf_exempt  # 允许跨域请求（开发环境适用）
@require_POST  # 只接受 POST 请求
def register_user(request):
    try:
        # 解析 JSON 数据
        data = json.loads(request.body)
        username = data.get('username')
        phone_number = data.get('phone_number')
        password = data.get('password')
        confirm_password = data.get('confirm_password')

        # 验证必要字段
        if not username or not phone_number or not password or not confirm_password:
            return JsonResponse({
                'success': False,
                'message': '所有字段都必须填写'
            }, status=400)

        # 验证用户名长度
        if len(username) < 4:
            return JsonResponse({
                'success': False,
                'message': '用户名长度至少为4个字符'
            }, status=400)

        # 验证手机号格式
        if not phone_number.isdigit() or len(phone_number) != 11:
            return JsonResponse({
                'success': False,
                'message': '手机号格式不正确'
            }, status=400)

        # 验证密码长度
        if len(password) < 6:
            return JsonResponse({
                'success': False,
                'message': '密码长度至少为6位'
            }, status=400)

        # 验证密码匹配
        if password != confirm_password:
            return JsonResponse({
                'success': False,
                'message': '两次输入的密码不一致'
            }, status=400)

        # 检查用户名是否已存在
        if UserInfo.objects.filter(username=username).exists():
            return JsonResponse({
                'success': False,
                'message': '用户名已被注册'
            }, status=400)

        # 检查手机号是否已存在
        if UserInfo.objects.filter(phone_number=phone_number).exists():
            return JsonResponse({
                'success': False,
                'message': '手机号已被注册'
            }, status=400)

        # 创建新用户
        hashed_password = make_password(password)
        user = UserInfo.objects.create(
            username=username,
            phone_number=phone_number,
            password=hashed_password  # 注意：实际应用中应对密码进行哈希处理
        )

        return JsonResponse({
            'success': True,
            'message': '注册成功',
            'user_id': user.id
        })

    except Exception as e:
        return JsonResponse({
            'success': False,
            'message': f'服务器错误: {str(e)}'
        }, status=500)


@csrf_exempt
@require_POST
def login_user(request):
    try:
        # 解析 JSON 数据
        data = json.loads(request.body)
        identifier = data.get('identifier')
        password = data.get('password')

        # 基本非空检查 - 明确标识字段名称
        if not identifier:
            return JsonResponse({
                'success': False,
                'message': '请输入用户名或手机号'
            }, status=400)

        if not password:
            return JsonResponse({
                'success': False,
                'message': '请输入密码'
            }, status=400)

        # 查询用户：用户名或手机号
        user = UserInfo.objects.filter(
            Q(username=identifier) |
            Q(phone_number=identifier)
        ).first()

        if user is None:
            return JsonResponse({
                'success': False,
                'message': '用户不存在'
            }, status=400)

        # 验证密码
        if check_password(password, user.password):
            # 登录成功 - 在实际应用中，这里应该返回token或设置session
            return JsonResponse({
                'success': True,
                'message': '登录成功',
                'id': user.id,
                'username': user.username
            })
        else:
            return JsonResponse({
                'success': False,
                'message': '密码错误'
            }, status=400)

    except Exception as e:
        return JsonResponse({
            'success': False,
            'message': f'服务器错误: {str(e)}'
        }, status=500)


