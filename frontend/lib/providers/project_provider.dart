import 'package:flutter/material.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';
import '../models/project.dart';
import '../models/task.dart';
import 'package:provider/provider.dart';

class ProjectProvider extends ChangeNotifier {
  final _api = ApiService();
  List<Project> _projects = [];
  Map<String, List<Task>> _tasks = {};
  bool _loading = false;
  String? _error;
  Map<String, dynamic>? _overview;

  List<Project> get projects => _projects;
  bool get loading => _loading;
  String? get error => _error;
  Map<String, dynamic>? get overview => _overview;

  void updateAuth(AuthProvider auth) {
    if (auth.isLoggedIn && _projects.isEmpty) fetchProjects();
  }

  Future<void> fetchProjects() async {
    _loading = true; notifyListeners();
    try {
      final data = await _api.get('/projects');
      _projects = (data as List).map((j) => Project.fromJson(j)).toList();
      _error = null;
    } on ApiException catch (e) { _error = e.message; }
    _loading = false; notifyListeners();
  }

  Future<void> fetchOverview() async {
    try {
      _overview = await _api.get('/dashboard/project-overview');
      notifyListeners();
    } catch (_) {}
  }

  Future<String?> createProject(Map<String, dynamic> data) async {
    try {
      await _api.post('/projects', body: data);
      await fetchProjects();
      return null;
    } on ApiException catch (e) { return e.message; }
  }

  Future<String?> updateProject(String id, Map<String, dynamic> data) async {
    try {
      await _api.put('/projects/$id', body: data);
      await fetchProjects();
      return null;
    } on ApiException catch (e) { return e.message; }
  }

  Future<void> deleteProject(String id) async {
    await _api.delete('/projects/$id');
    await fetchProjects();
  }

  Future<List<Task>> fetchTasks(String projectId) async {
    try {
      final data = await _api.get('/tasks', params: {'projectId': projectId});
      final tasks = (data as List).map((j) => Task.fromJson(j)).toList();
      _tasks[projectId] = tasks;
      notifyListeners();
      return tasks;
    } catch (_) { return []; }
  }

  Future<String?> createTask(Map<String, dynamic> data) async {
    try {
      await _api.post('/tasks', body: data);
      if (data['projectId'] != null) await fetchTasks(data['projectId']);
      return null;
    } on ApiException catch (e) { return e.message; }
  }

  Future<String?> updateTask(String id, Map<String, dynamic> data) async {
    try {
      await _api.put('/tasks/$id', body: data);
      if (data['projectId'] != null) await fetchTasks(data['projectId']);
      return null;
    } on ApiException catch (e) { return e.message; }
  }

  Future<void> deleteTask(String id, String projectId) async {
    await _api.delete('/tasks/$id');
    await fetchTasks(projectId);
  }
}
