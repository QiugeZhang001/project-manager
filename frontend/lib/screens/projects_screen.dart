import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/project_provider.dart';
import '../models/project.dart';

class ProjectsScreen extends StatelessWidget {
  const ProjectsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<ProjectProvider>();
    final projects = provider.projects;

    return Scaffold(
      appBar: AppBar(title: const Text('项目管理')),
      floatingActionButton: FloatingActionButton(
        child: const Icon(Icons.add),
        onPressed: () => _showProjectDialog(context),
      ),
      body: RefreshIndicator(
        onRefresh: () => provider.fetchProjects(),
        child: projects.isEmpty
            ? const Center(child: Text('暂无项目，点击右下角创建'))
            : ListView.builder(
                padding: const EdgeInsets.all(12),
                itemCount: projects.length,
                itemBuilder: (_, i) => _ProjectCard(projects[i]),
              ),
      ),
    );
  }

  void _showProjectDialog(BuildContext context) {
    final nameCtl = TextEditingController();
    final descCtl = TextEditingController();
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('创建项目'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(controller: nameCtl, decoration: const InputDecoration(labelText: '项目名称')),
            TextField(controller: descCtl, decoration: const InputDecoration(labelText: '项目描述'), maxLines: 3),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('取消')),
          FilledButton(
            onPressed: () async {
              if (nameCtl.text.isEmpty) return;
              await context.read<ProjectProvider>().createProject({
                'name': nameCtl.text,
                'description': descCtl.text,
              });
              if (ctx.mounted) Navigator.pop(ctx);
            },
            child: const Text('创建'),
          ),
        ],
      ),
    );
  }
}

class _ProjectCard extends StatelessWidget {
  final Project project;
  const _ProjectCard(this.project);

  @override
  Widget build(BuildContext context) {
    final progress = project.progress;
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      child: ExpansionTile(
        leading: Icon(_statusIcon, color: _statusColor),
        title: Text(project.name, style: const TextStyle(fontWeight: FontWeight.w600)),
        subtitle: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (project.description != null)
              Text(project.description!, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12)),
            const SizedBox(height: 4),
            Row(
              children: [
                Text('${progress.toStringAsFixed(1)}%', style: TextStyle(fontSize: 12, color: _statusColor)),
                const SizedBox(width: 8),
                Expanded(
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(4),
                    child: LinearProgressIndicator(
                      value: progress / 100,
                      backgroundColor: Colors.grey.shade200,
                    ),
                  ),
                ),
              ],
            ),
            Row(
              children: [
                Text('${project.taskCount}个任务 · ${project.doneCount}个完成 · ${project.memberCount}人',
                    style: const TextStyle(fontSize: 11, color: Colors.grey)),
              ],
            ),
          ],
        ),
        children: [
          Padding(
            padding: const EdgeInsets.all(12),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceEvenly,
              children: [
                TextButton.icon(icon: const Icon(Icons.task, size: 18), label: const Text('任务'), onPressed: () {}),
                TextButton.icon(icon: const Icon(Icons.article, size: 18), label: const Text('日报'), onPressed: () {}),
                TextButton.icon(icon: const Icon(Icons.event, size: 18), label: const Text('会议'), onPressed: () {}),
              ],
            ),
          ),
        ],
      ),
    );
  }

  IconData get _statusIcon {
    switch (project.status) {
      case 'active': return Icons.play_circle;
      case 'completed': return Icons.check_circle;
      case 'paused': return Icons.pause_circle;
      case 'cancelled': return Icons.cancel;
      default: return Icons.radio_button_unchecked;
    }
  }

  Color get _statusColor {
    switch (project.status) {
      case 'active': return Colors.green;
      case 'completed': return Colors.blue;
      case 'paused': return Colors.orange;
      case 'cancelled': return Colors.red;
      default: return Colors.grey;
    }
  }
}
