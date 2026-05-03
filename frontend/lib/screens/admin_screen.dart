import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';

class AdminScreen extends StatelessWidget {
  const AdminScreen({super.key});

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('管理后台')),
    body: const Center(child: Text('管理后台（管理员专享）')),
  );
}

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthProvider>().user;
    return Scaffold(
      appBar: AppBar(title: const Text('个人中心')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          CircleAvatar(
            radius: 40,
            child: Text(user?.displayName[0] ?? '?', style: const TextStyle(fontSize: 32)),
          ),
          const SizedBox(height: 16),
          Text(user?.displayName ?? '', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold), textAlign: TextAlign.center),
          Text('@${user?.username ?? ''}', style: const TextStyle(color: Colors.grey), textAlign: TextAlign.center),
          const SizedBox(height: 32),
          Card(child: ListTile(title: Text('角色: ${user?.role ?? ''}'), leading: const Icon(Icons.badge))),
          Card(child: ListTile(title: Text('邮箱: ${user?.email ?? '未设置'}'), leading: const Icon(Icons.email))),
          const SizedBox(height: 32),
          FilledButton.icon(
            onPressed: () => context.read<AuthProvider>().logout(),
            icon: const Icon(Icons.logout),
            label: const Text('退出登录'),
            style: FilledButton.styleFrom(backgroundColor: Colors.red),
          ),
        ],
      ),
    );
  }
}
