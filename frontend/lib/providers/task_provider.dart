import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';

class TaskProvider extends ChangeNotifier {
  final _api = ApiService();
  List<dynamic> _tasks = [];
  bool _loading = false;

  List<dynamic> get tasks => _tasks;
  bool get loading => _loading;

  void updateAuth(AuthProvider auth) {}

  Future<void> fetchMyTasks() async {
    _loading = true; notifyListeners();
    try {
      final data = await _api.get('/tasks', params: {
        'assigneeId': context?.read<AuthProvider>().user?.id ?? '',
      });
      _tasks = data is List ? data as List : [];
    } catch (_) {}
    _loading = false; notifyListeners();
  }

  BuildContext? context;
}
