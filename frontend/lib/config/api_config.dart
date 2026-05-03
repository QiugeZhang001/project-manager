class ApiConfig {
  // 前后端同域部署，使用相对路径
  // 生产环境由后端同时提供 API 和静态文件
  static const String baseUrl = '/api';

  static const Duration timeout = Duration(seconds: 30);

  static Map<String, String> headers(String? token) => {
        'Content-Type': 'application/json',
        if (token != null) 'Authorization': 'Bearer $token',
      };
}
