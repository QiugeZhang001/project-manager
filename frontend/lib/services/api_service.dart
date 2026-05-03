import 'dart:convert';
import 'dart:io';
import 'package:http/http.dart' as http;
import '../config/api_config.dart';

class ApiService {
  String? _token;
  static final ApiService _instance = ApiService._();
  factory ApiService() => _instance;
  ApiService._();

  void setToken(String? token) => _token = token;

  Future<Map<String, dynamic>> get(String path, {Map<String, String>? params}) async {
    final uri = Uri.parse('${ApiConfig.baseUrl}$path')
        .replace(queryParameters: params);
    final res = await http
        .get(uri, headers: ApiConfig.headers(_token))
        .timeout(ApiConfig.timeout);
    return _handle(res);
  }

  Future<Map<String, dynamic>> post(String path, {Map<String, dynamic>? body}) async {
    final uri = Uri.parse('${ApiConfig.baseUrl}$path');
    final res = await http
        .post(uri, headers: ApiConfig.headers(_token), body: body != null ? jsonEncode(body) : null)
        .timeout(ApiConfig.timeout);
    return _handle(res);
  }

  Future<Map<String, dynamic>> put(String path, {Map<String, dynamic>? body}) async {
    final uri = Uri.parse('${ApiConfig.baseUrl}$path');
    final res = await http
        .put(uri, headers: ApiConfig.headers(_token), body: body != null ? jsonEncode(body) : null)
        .timeout(ApiConfig.timeout);
    return _handle(res);
  }

  Future<Map<String, dynamic>> delete(String path) async {
    final uri = Uri.parse('${ApiConfig.baseUrl}$path');
    final res = await http
        .delete(uri, headers: ApiConfig.headers(_token))
        .timeout(ApiConfig.timeout);
    return _handle(res);
  }

  Future<Map<String, dynamic>> uploadFile(String path, File file, {Map<String, String>? fields}) async {
    final uri = Uri.parse('${ApiConfig.baseUrl}$path');
    final request = http.MultipartRequest('POST', uri);
    request.headers['Authorization'] = 'Bearer $_token';
    request.files.add(await http.MultipartFile.fromPath('file', file.path));
    if (fields != null) request.fields.addAll(fields);
    final streamed = await request.send().timeout(const Duration(minutes: 5));
    final res = await http.Response.fromStream(streamed);
    return _handle(res);
  }

  Map<String, dynamic> _handle(http.Response res) {
    final data = res.body.isNotEmpty ? jsonDecode(res.body) : {};
    if (res.statusCode >= 200 && res.statusCode < 300) return data;
    throw ApiException(data['error'] ?? '请求失败', res.statusCode);
  }
}

class ApiException implements Exception {
  final String message;
  final int statusCode;
  ApiException(this.message, this.statusCode);
  @override
  String toString() => message;
}
