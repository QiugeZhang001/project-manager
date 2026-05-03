class Project {
  final String id;
  final String name;
  final String? description;
  String status;
  String priority;
  final String? startDate;
  final String? endDate;
  double progress;
  final String? createdBy;
  final String? creatorName;
  int memberCount;
  int taskCount;
  int doneCount;

  Project({
    required this.id,
    required this.name,
    this.description,
    this.status = 'planning',
    this.priority = 'medium',
    this.startDate,
    this.endDate,
    this.progress = 0,
    this.createdBy,
    this.creatorName,
    this.memberCount = 0,
    this.taskCount = 0,
    this.doneCount = 0,
  });

  factory Project.fromJson(Map<String, dynamic> json) => Project(
        id: json['id'] ?? '',
        name: json['name'] ?? '',
        description: json['description'],
        status: json['status'] ?? 'planning',
        priority: json['priority'] ?? 'medium',
        startDate: json['start_date'],
        endDate: json['end_date'],
        progress: (json['progress'] ?? 0).toDouble(),
        createdBy: json['created_by'],
        creatorName: json['creator_name'],
        memberCount: json['member_count'] ?? 0,
        taskCount: json['task_count'] ?? 0,
        doneCount: json['done_count'] ?? 0,
      );

  Map<String, dynamic> toJson() => {
        'name': name,
        'description': description,
        'status': status,
        'priority': priority,
        'startDate': startDate,
        'endDate': endDate,
      };
}
