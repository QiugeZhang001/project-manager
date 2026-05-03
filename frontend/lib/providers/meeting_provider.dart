import 'package:flutter/material.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';

class MeetingProvider extends ChangeNotifier {
  final _api = ApiService();
  List<dynamic> _meetings = [];

  List<dynamic> get meetings => _meetings;

  void updateAuth(AuthProvider auth) {}

  Future<void> fetchMeetings({String? projectId}) async {
    try {
      final data = await _api.get('/meetings', params: {
        if (projectId != null) 'projectId': projectId,
      });
      _meetings = data is List ? data as List : [];
      notifyListeners();
    } catch (_) {}
  }

  Future<String?> createMeeting(Map<String, dynamic> data) async {
    try {
      await _api.post('/meetings', body: data);
      await fetchMeetings();
      return null;
    } on ApiException catch (e) { return e.message; }
  }
}
