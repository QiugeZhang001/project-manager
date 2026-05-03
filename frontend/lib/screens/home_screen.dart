import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../providers/project_provider.dart';
import '../services/api_service.dart';
import 'projects_screen.dart';
import 'tasks_screen.dart';
import 'reports_screen.dart';
import 'meetings_screen.dart';
import 'admin_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final _api = ApiService();
  Map<String, dynamic>? _overview;
  List<dynamic> _recentTasks = [];
  List<dynamic> _upcomingMeetings = [];
  int _thisWeekReports = 0;

  @override
  void initState() {
    super.initState();
    _fetchData();
  }

  Future<void> _fetchData() async {
    try {
      final data = await _api.get('/dashboard/my-overview');
      if (mounted) {
        setState(() {
          _overview = data;
          _recentTasks = data['recentTasks'] ?? [];
          _upcomingMeetings = data['upcomingMeetings'] ?? [];
          _thisWeekReports = data['thisWeekReports'] ?? 0;
        });
      }
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthProvider>().user;
    final projects = context.watch<ProjectProvider>().projects;
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(
        title: Text('你好, ${user?.displayName ?? ''}'),
        actions: [
          IconButton(
            icon: const Icon(Icons.admin_panel_settings),
            onPressed: () => Navigator.pushNamed(context, '/admin'),
          ),
          IconButton(
            icon: const Icon(Icons.person),
            onPressed: () => Navigator.pushNamed(context, '/profile'),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _fetchData,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            // 统计卡片
            SizedBox(
              height: 100,
              child: Row(
                children: [
                  _StatCard('项目', _overview?['projectCount'] ?? projects.length, Colors.blue, Icons.folder, () => Navigator.pushNamed(context, '/projects')),
                  _StatCard('待办任务', _overview?['tasks']?['todo'] ?? 0, Colors.orange, Icons.task, () => Navigator.pushNamed(context, '/tasks')),
                  _StatCard('今日会议', _upcomingMeetings.length, Colors.green, Icons.event, () => Navigator.pushNamed(context, '/meetings')),
                  _StatCard('本周日报', _thisWeekReports, Colors.purple, Icons.article, () => Navigator.pushNamed(context, '/reports')),
                ].map((c) => Expanded(child: c)).toList(),
              ),
            ),
            const SizedBox(height: 16),

            // 功能入口
            Text('功能模块', style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8, runSpacing: 8,
              children: [
                _FeatureChip(Icons.folder, '项目管理', Colors.blue, () => Navigator.pushNamed(context, '/projects')),
                _FeatureChip(Icons.task_alt, '任务看板', Colors.orange, () => Navigator.pushNamed(context, '/tasks')),
                _FeatureChip(Icons.article, '日报/周报', Colors.green, () => Navigator.pushNamed(context, '/reports')),
                _FeatureChip(Icons.event, '会议管理', Colors.purple, () => Navigator.pushNamed(context, '/meetings')),
              ],
            ),
            const SizedBox(height: 20),

            // 近期任务
            Text('我的待办任务', style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            ..._recentTasks.take(5).map((t) => Card(
              margin: const EdgeInsets.only(bottom: 4),
              child: ListTile(
                leading: _statusIcon(t['status'] ?? ''),
                title: Text(t['title'] ?? '', maxLines: 1, overflow: TextOverflow.ellipsis),
                subtitle: Text('${t['project_name'] ?? ''} · ${_formatDate(t['due_date'])}'),
                trailing: Chip(label: Text(t['status'] ?? '', style: const TextStyle(fontSize: 11))),
                onTap: () {},
              ),
            )),
            if (_recentTasks.isEmpty) const Card(
              child: ListTile(title: Text('暂无待办任务'), leading: Icon(Icons.check_circle_outline)),
            ),
            const SizedBox(height: 16),

            // 近期会议
            Text('近期会议', style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            ..._upcomingMeetings.take(3).map((m) => Card(
              margin: const EdgeInsets.only(bottom: 4),
              child: ListTile(
                leading: const Icon(Icons.event, color: Colors.green),
                title: Text(m['title'] ?? '', maxLines: 1),
                subtitle: Text('${m['project_name'] ?? ''} · ${_formatDateTime(m['date'])}'),
              ),
            )),
          ],
        ),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: 0,
        onDestinationSelected: (i) {
          switch (i) {
            case 0: break;
            case 1: Navigator.pushNamed(context, '/projects');
            case 2: Navigator.pushNamed(context, '/tasks');
            case 3: Navigator.pushNamed(context, '/profile');
          }
        },
        destinations: const [
          NavigationDestination(icon: Icon(Icons.home), label: '首页'),
          NavigationDestination(icon: Icon(Icons.folder), label: '项目'),
          NavigationDestination(icon: Icon(Icons.task_alt), label: '任务'),
          NavigationDestination(icon: Icon(Icons.person), label: '我的'),
        ],
      ),
    );
  }

  Widget _StatCard(String label, dynamic count, Color color, IconData icon, VoidCallback onTap) =>
      GestureDetector(
        onTap: onTap,
        child: Card(
          margin: const EdgeInsets.all(4),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, color: color, size: 24),
              const SizedBox(height: 4),
              Text('${count ?? 0}', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: color)),
              Text(label, style: const TextStyle(fontSize: 11)),
            ],
          ),
        ),
      );

  Widget _FeatureChip(IconData icon, String label, Color color, VoidCallback onTap) =>
      ActionChip(
        avatar: Icon(icon, color: color, size: 18),
        label: Text(label),
        onPressed: onTap,
      );

  Widget _statusIcon(String status) {
    switch (status) {
      case 'done': return const Icon(Icons.check_circle, color: Colors.green);
      case 'in_progress': return const Icon(Icons.play_circle, color: Colors.orange);
      case 'review': return const Icon(Icons.rate_review, color: Colors.blue);
      default: return const Icon(Icons.radio_button_unchecked, color: Colors.grey);
    }
  }

  String _formatDate(String? d) {
    if (d == null) return '';
    return d.substring(0, 10);
  }

  String _formatDateTime(String? d) {
    if (d == null) return '';
    return d.substring(0, 16).replaceAll('T', ' ');
  }
}
