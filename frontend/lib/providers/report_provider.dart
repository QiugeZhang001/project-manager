import 'package:flutter/material.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';

class ReportProvider extends ChangeNotifier {
  final _api = ApiService();
  List<dynamic> _dailyReports = [];
  List<dynamic> _weeklyReports = [];

  List<dynamic> get dailyReports => _dailyReports;
  List<dynamic> get weeklyReports => _weeklyReports;

  void updateAuth(AuthProvider auth) {}

  Future<void> fetchDailyReports({String? userId}) async {
    try {
      final data = await _api.get('/reports/daily', params: {
        if (userId != null) 'userId': userId,
        'limit': '50',
      });
      _dailyReports = data is List ? data as List : [];
      notifyListeners();
    } catch (_) {}
  }

  Future<void> fetchWeeklyReports({String? userId}) async {
    try {
      final data = await _api.get('/reports/weekly', params: {
        if (userId != null) 'userId': userId,
      });
      _weeklyReports = data is List ? data as List : [];
      notifyListeners();
    } catch (_) {}
  }
}
