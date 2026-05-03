import 'package:flutter/material.dart';

class Task {
  final String id;
  final String projectId;
  final String? parentId;
  final String title;
  final String? description;
  String status;
  String priority;
  final String? assigneeId;
  final String? assigneeName;
  final String? assigneeAvatar;
  final String? creatorId;
  final String? startDate;
  final String? dueDate;
  final double? estimatedHours;
  double? actualHours;
  int sortOrder;

  Task({
    required this.id,
    required this.projectId,
    this.parentId,
    required this.title,
    this.description,
    this.status = 'todo',
    this.priority = 'medium',
    this.assigneeId,
    this.assigneeName,
    this.assigneeAvatar,
    this.creatorId,
    this.startDate,
    this.dueDate,
    this.estimatedHours,
    this.actualHours,
    this.sortOrder = 0,
  });

  factory Task.fromJson(Map<String, dynamic> json) => Task(
        id: json['id'] ?? '',
        projectId: json['project_id'] ?? '',
        parentId: json['parent_id'],
        title: json['title'] ?? '',
        description: json['description'],
        status: json['status'] ?? 'todo',
        priority: json['priority'] ?? 'medium',
        assigneeId: json['assignee_id'],
        assigneeName: json['assignee_name'],
        assigneeAvatar: json['assignee_avatar'],
        creatorId: json['creator_id'],
        startDate: json['start_date'],
        dueDate: json['due_date'],
        estimatedHours: json['estimated_hours']?.toDouble(),
        actualHours: json['actual_hours']?.toDouble(),
        sortOrder: json['sort_order'] ?? 0,
      );

  static const Map<String, String> statusLabels = {
    'todo': '待办',
    'in_progress': '进行中',
    'review': '评审中',
    'done': '已完成',
    'cancelled': '已取消',
  };

  static const Map<String, Color> statusColors = {
  };

  String get statusLabel => statusLabels[status] ?? status;
}
