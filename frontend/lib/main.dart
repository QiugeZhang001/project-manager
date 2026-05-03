import 'package:flutter/material.dart';
import 'providers/auth_provider.dart';
import 'providers/project_provider.dart';
import 'providers/task_provider.dart';
import 'providers/report_provider.dart';
import 'providers/meeting_provider.dart';
import 'screens/login_screen.dart';
import 'screens/home_screen.dart';
import 'screens/projects_screen.dart';
import 'screens/tasks_screen.dart';
import 'screens/reports_screen.dart';
import 'screens/meetings_screen.dart';
import 'screens/admin_screen.dart';
import 'package:provider/provider.dart';

void main() {
  runApp(const ProjectManagerApp());
}

class ProjectManagerApp extends StatelessWidget {
  const ProjectManagerApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => AuthProvider()),
        ChangeNotifierProxyProvider<AuthProvider, ProjectProvider>(
          create: (_) => ProjectProvider(),
          update: (_, auth, projects) => projects!..updateAuth(auth),
        ),
        ChangeNotifierProxyProvider<AuthProvider, TaskProvider>(
          create: (_) => TaskProvider(),
          update: (_, auth, tasks) => tasks!..updateAuth(auth),
        ),
        ChangeNotifierProxyProvider<AuthProvider, ReportProvider>(
          create: (_) => ReportProvider(),
          update: (_, auth, reports) => reports!..updateAuth(auth),
        ),
        ChangeNotifierProxyProvider<AuthProvider, MeetingProvider>(
          create: (_) => MeetingProvider(),
          update: (_, auth, meetings) => meetings!..updateAuth(auth),
        ),
      ],
      child: MaterialApp(
        title: '项目管理',
        debugShowCheckedModeBanner: false,
        theme: ThemeData(
          colorScheme: ColorScheme.fromSeed(
            seedColor: const Color(0xFF0D6EFD),
            brightness: Brightness.light,
          ),
          useMaterial3: true,
          appBarTheme: const AppBarTheme(centerTitle: true, elevation: 0),
        ),
        home: Consumer<AuthProvider>(
          builder: (_, auth, __) =>
              auth.isLoggedIn ? const HomeScreen() : const LoginScreen(),
        ),
        routes: {
          '/projects': (_) => const ProjectsScreen(),
          '/tasks': (_) => const TasksScreen(),
          '/reports': (_) => const ReportsScreen(),
          '/meetings': (_) => const MeetingsScreen(),
          '/admin': (_) => const AdminScreen(),
          '/profile': (_) => const ProfileScreen(),
        },
      ),
    );
  }
}
