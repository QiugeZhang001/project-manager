import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../services/api_service.dart';
import '../models/user.dart';

class AuthProvider extends ChangeNotifier {
  User? _user;
  String? _token;
  bool _loading = false;
  final _api = ApiService();

  User? get user => _user;
  String? get token => _token;
  bool get isLoggedIn => _token != null && _user != null;
  bool get loading => _loading;
  bool get isAdmin => _user?.role == 'admin';

  AuthProvider() {
    _loadSaved();
  }

  Future<void> _loadSaved() async {
    final prefs = await SharedPreferences.getInstance();
    _token = prefs.getString('token');
    if (_token != null) {
      _api.setToken(_token);
      try {
        final data = await _api.get('/auth/me');
        _user = User.fromJson(data);
        notifyListeners();
      } catch (_) {
        await _logout();
      }
    }
  }

  Future<String?> login(String username, String password) async {
    _loading = true;
    notifyListeners();
    try {
      final data = await _api.post('/auth/login', body: {
        'username': username,
        'password': password,
      });
      _token = data['token'];
      _user = User.fromJson(data['user']);
      _api.setToken(_token);
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('token', _token!);
      _loading = false;
      notifyListeners();
      return null;
    } on ApiException catch (e) {
      _loading = false;
      notifyListeners();
      return e.message;
    } catch (e) {
      _loading = false;
      notifyListeners();
      return '网络连接失败，请检查服务器';
    }
  }

  Future<String?> register(String username, String email, String password, String displayName) async {
    _loading = true;
    notifyListeners();
    try {
      await _api.post('/auth/register', body: {
        'username': username,
        'email': email,
        'password': password,
        'displayName': displayName,
      });
      _loading = false;
      notifyListeners();
      return null;
    } on ApiException catch (e) {
      _loading = false;
      notifyListeners();
      return e.message;
    } catch (e) {
      _loading = false;
      notifyListeners();
      return '注册失败';
    }
  }

  Future<void> logout() async {
    await _logout();
  }

  Future<void> _logout() async {
    _token = null;
    _user = null;
    _api.setToken(null);
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('token');
    notifyListeners();
  }
}
