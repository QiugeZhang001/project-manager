import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../services/api_service.dart';
import '../providers/auth_provider.dart';
import 'package:intl/intl.dart';

class ReportsScreen extends StatefulWidget {
  const ReportsScreen({super.key});

  @override
  State<ReportsScreen> createState() => _ReportsScreenState();
}

class _ReportsScreenState extends State<ReportsScreen> with SingleTickerProviderStateMixin {
  late TabController _tab;
  final _api = ApiService();
  final _contentCtl = TextEditingController();
  final _doneCtl = TextEditingController();
  final _planCtl = TextEditingController();
  final _issueCtl = TextEditingController();
  Map<String, dynamic>? _todayReport;
  List<dynamic> _recentReports = [];
  List<dynamic> _weeklyReports = [];

  @override
  void initState() {
    super.initState();
    _tab = TabController(length: 3, vsync: this);
    _fetchData();
  }

  @override
  void dispose() {
    _tab.dispose();
    _contentCtl.dispose();
    _doneCtl.dispose();
    _planCtl.dispose();
    _issueCtl.dispose();
    super.dispose();
  }

  Future<void> _fetchData() async {
    try {
      final today = DateFormat('yyyy-MM-dd').format(DateTime.now());
      final userId = context.read<AuthProvider>().user?.id;
      final recent = await _api.get('/reports/daily', params: {
        'userId': userId ?? '',
        'limit': '20',
      });
      final weekly = await _api.get('/reports/weekly', params: {
        'userId': userId ?? '',
      });
      if (mounted) {
        setState(() {
          _recentReports = recent is List ? recent as List : [];
          _weeklyReports = weekly is List ? weekly as List : [];
          _todayReport = _recentReports.isNotEmpty && _recentReports.first['report_date'] == today
              ? _recentReports.first as Map<String, dynamic>
              : null;
        });
      }
    } catch (_) {}
  }

  Future<void> _submitDaily() async {
    if (_contentCtl.text.isEmpty) return;
    await _api.post('/reports/daily', body: {
      'reportDate': DateFormat('yyyy-MM-dd').format(DateTime.now()),
      'content': _contentCtl.text,
      'completedTasks': _doneCtl.text,
      'planForTomorrow': _planCtl.text,
      'issues': _issueCtl.text,
    });
    _contentCtl.clear();
    _doneCtl.clear();
    _planCtl.clear();
    _issueCtl.clear();
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('日报已提交')));
      _fetchData();
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('日报/周报'),
        bottom: TabBar(
          controller: _tab,
          tabs: const [
            Tab(text: '写日报'),
            Tab(text: '日报历史'),
            Tab(text: '周报'),
          ],
        ),
      ),
      body: TabBarView(
        controller: _tab,
        children: [
          _buildDailyForm(),
          _buildDailyHistory(),
          _buildWeeklyView(),
        ],
      ),
    );
  }

  Widget _buildDailyForm() => ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (_todayReport != null)
            Card(
              color: Colors.green.shade50,
              child: ListTile(
                leading: const Icon(Icons.check_circle, color: Colors.green),
                title: const Text('今日日报已提交'),
                subtitle: Text('${_todayReport!['content']?.toString().substring(0, 50)}...'),
              ),
            ),
          const SizedBox(height: 16),
          TextField(controller: _contentCtl, decoration: const InputDecoration(labelText: '今日工作内容', border: OutlineInputBorder()), maxLines: 4),
          const SizedBox(height: 12),
          TextField(controller: _doneCtl, decoration: const InputDecoration(labelText: '已完成事项', border: OutlineInputBorder()), maxLines: 3),
          const SizedBox(height: 12),
          TextField(controller: _planCtl, decoration: const InputDecoration(labelText: '明日计划', border: OutlineInputBorder()), maxLines: 3),
          const SizedBox(height: 12),
          TextField(controller: _issueCtl, decoration: const InputDecoration(labelText: '遇到的问题', border: OutlineInputBorder()), maxLines: 2),
          const SizedBox(height: 24),
          SizedBox(
            height: 48,
            child: FilledButton.icon(
              onPressed: _submitDaily,
              icon: const Icon(Icons.send),
              label: const Text('提交日报'),
            ),
          ),
        ],
      );

  Widget _buildDailyHistory() => RefreshIndicator(
        onRefresh: _fetchData,
        child: ListView(
          padding: const EdgeInsets.all(8),
          children: _recentReports.map((r) => Card(
            margin: const EdgeInsets.only(bottom: 4),
            child: ListTile(
              title: Text(r['report_date'] ?? ''),
              subtitle: Text(r['content']?.toString().substring(0, 80) ?? ''),
              trailing: Chip(label: Text('${r['display_name'] ?? ''}', style: const TextStyle(fontSize: 11))),
            ),
          )).toList(),
        ),
      );

  Widget _buildWeeklyView() => ListView(
        padding: const EdgeInsets.all(16),
        children: [
          TextField(decoration: const InputDecoration(labelText: '本周总结', border: OutlineInputBorder()), maxLines: 4),
          const SizedBox(height: 12),
          TextField(decoration: const InputDecoration(labelText: '本周成果', border: OutlineInputBorder()), maxLines: 3),
          const SizedBox(height: 12),
          TextField(decoration: const InputDecoration(labelText: '下周计划', border: OutlineInputBorder()), maxLines: 3),
          const SizedBox(height: 24),
          SizedBox(height: 48, child: FilledButton.icon(icon: const Icon(Icons.send), label: const Text('提交周报'), onPressed: () {})),
          const Divider(height: 40),
          const Text('历史周报', style: TextStyle(fontWeight: FontWeight.bold)),
          ..._weeklyReports.map((w) => ListTile(
            title: Text('${w['week_start']} ~ ${w['week_end']}'),
            subtitle: Text(w['summary']?.toString().substring(0, 60) ?? ''),
          )),
        ],
      );
}
