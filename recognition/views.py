import json
import base64
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from users.models import UserInfo
from .models import AnimalImage, RecognitionRecord
import cv2
import numpy as np
import paddlehub as hub
import requests
# 加载模型（仅初始化一次）
try:
    module = hub.Module(name='resnet50_vd_animals')
    print("PaddleHub模型加载成功!")
except Exception as e:
    module = None
    print(f"模型加载失败: {str(e)}")

# 动物信息数据库（映射动物名称到详细信息）
ANIMAL_INFO_DB = {
    '东北虎': {
        'scientific_name': 'Panthera tigris altaica',
        'description': '东北虎（学名：Panthera tigris altaica）又称西伯利亚虎，是现存体型最大的猫科动物之一，主要分布于俄罗斯远东地区、中国东北和朝鲜北部。成年雄性东北虎体重可达300公斤以上，体长（含尾）可达3米。东北虎是独居动物，领地意识极强，每只虎的领地可达1000平方公里以上。',

    },
    '大熊猫': {
        'scientific_name': 'Ailuropoda melanoleuca',
        'description': '大熊猫（学名：Ailuropoda melanoleuca）是中国特有的珍稀动物，被誉为中国的"国宝"。它们具有黑白分明的毛色，圆润的脸颊和大大的黑眼圈。大熊猫主要生活在海拔2000-3500米的高山竹林中。',

    },
    '金丝猴': {
        'scientific_name': 'Rhinopithecus roxellana',
        'description': '金丝猴（学名：Rhinopithecus roxellana）又称川金丝猴，是中国特有的珍稀灵长类动物。它们具有金黄色的毛发、蓝色的面部和朝天的鼻子。金丝猴主要生活在海拔1500-3500米的原始森林中。',

    },
    '白鲸': {
        'scientific_name': 'Delphinapterus leucas',
        'description': '白鲸（学名：Delphinapterus leucas）是一种生活在北极和亚北极海域的小型齿鲸。它们具有白色的皮肤、圆润的额头和灵活的长颈，能够做出丰富的面部表情。',

    },
    '红熊猫': {
        'scientific_name': 'Ailurus fulgens',
        'description': '红熊猫（学名：Ailurus fulgens）又称小熊猫，是一种生活在喜马拉雅山脉东部森林中的小型哺乳动物。它们具有红褐色的皮毛、白色的面部斑纹和长长的蓬松尾巴。',

    },
    '亚洲象': {
        'scientific_name': 'Elephas maximus',
        'description': '亚洲象（学名：Elephas maximus）是亚洲现存最大的陆地哺乳动物。它们具有灰色的皮肤、小耳朵和只有雄象拥有的长牙。亚洲象的鼻子是一个多功能器官，用于呼吸、取食、饮水和交流。',
    }
}


# Create your views here.
def get_baike_info(animal_name):
    """从百度百科API获取动物描述信息"""
    try:
        url = f"https://baike.deno.dev/item/{requests.utils.quote(animal_name)}"
        response = requests.get(url, timeout=5)  # 设置5秒超时
        if response.status_code == 200:
            data = response.json()
            if data.get('status') == 200:
                return data['data'].get('description', '')
        return None
    except Exception:
        return None


# 处理描述文本，截取到最后一个句号
def truncate_description(description):
    """截取描述到最后一个句号，确保句子完整"""
    if not description:
        return ""

    # 找到最后一个句号的位置
    last_period_index = description.rfind('。')
    if last_period_index != -1:
        return description[:last_period_index + 1]  # 包含句号
    else:
        # 如果没有句号，返回前300个字符（如果太长）
        return description[:300] + (description[300:] and '...')


@csrf_exempt
def upload_and_recognize(request):
    if request.method == 'POST':
        try:
            # 验证用户登录状态
            data = json.loads(request.body)
            user_id = data.get('id')
            image_data = data.get('image')  # base64编码的图片数据

            if not user_id or not image_data:
                return JsonResponse({
                    'success': False,
                    'message': '缺少必要参数'
                }, status=400)

            # 确保user_id是整数
            try:
                user_id = int(user_id)
            except (TypeError, ValueError):
                return JsonResponse({
                    'success': False,
                    'message': '用户ID格式不正确'
                }, status=400)

            # 查找用户
            try:
                user = UserInfo.objects.get(id=user_id)
            except UserInfo.DoesNotExist:
                return JsonResponse({
                    'success': False,
                    'message': '用户不存在'
                }, status=404)

            # 解析base64图片数据
            if ';base64,' in image_data:
                base64_data = image_data.split(';base64,')[-1]
            else:
                # 如果没有前缀，直接使用整个字符串
                base64_data = image_data

            try:
                image_bytes = base64.b64decode(base64_data)
            except Exception as e:
                return JsonResponse({
                    'success': False,
                    'message': f'图片数据解码失败: {str(e)}'
                }, status=400)

            # 保存图片到数据库
            animal_image = AnimalImage.objects.create(
                user=user,
                image_data=image_bytes,
                content_type='image/jpeg',
                original_filename='animal_image.jpg'
            )

            # 使用PaddleHub进行动物识别
            if module is None:
                return JsonResponse({
                    'success': False,
                    'message': '动物识别模型未加载'
                }, status=500)

            # 将字节数据转换为OpenCV图像格式
            np_arr = np.frombuffer(image_bytes, np.uint8)
            img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

            # 检查图像是否有效
            if img is None:
                return JsonResponse({
                    'success': False,
                    'message': '无法解析图片，请检查图片格式'
                }, status=400)

            # 进行动物识别
            result = module.classification(images=[img])

            if not result or not result[0]:
                return JsonResponse({
                    'success': False,
                    'message': '未能识别出动物'
                }, status=400)

            # 获取识别结果（取置信度最高的结果）
            (animal_name, confidence), = result[0].items()

            # 从百度百科获取描述
            description = get_baike_info(animal_name)

            # 如果没有获取到描述，使用默认描述
            if not description:
                description = ANIMAL_INFO_DB.get(animal_name, {}).get('description', '暂无该动物的详细信息')
            else:
                # 截取描述到最后一个句号
                description = truncate_description(description)


            # 构建识别结果
            recognition_result = {
                'animal_name': animal_name,
                'confidence': confidence,
                'description': description
            }

            # 保存识别记录
            RecognitionRecord.objects.create(
                user=user,
                image=animal_image,
                animal_name=animal_name,
                confidence=confidence
            )

            return JsonResponse({
                'success': True,
                'recognition_result': recognition_result
            })

        except Exception as e:
            return JsonResponse({
                'success': False,
                'message': f'服务器错误: {str(e)}'
            }, status=500)

    return JsonResponse({
        'success': False,
        'message': '只接受POST请求'
    }, status=405)



