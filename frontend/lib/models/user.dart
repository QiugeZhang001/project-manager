class User {
  final String id;
  final String username;
  final String? email;
  final String displayName;
  final String? avatarUrl;
  final String role;
  final String? status;

  User({
    required this.id,
    required this.username,
    this.email,
    required this.displayName,
    this.avatarUrl,
    this.role = 'member',
    this.status,
  });

  factory User.fromJson(Map<String, dynamic> json) => User(
        id: json['id'] ?? '',
        username: json['username'] ?? '',
        email: json['email'],
        displayName: json['displayname'] ?? json['display_name'] ?? '',
        avatarUrl: json['avatar_url'],
        role: json['role'] ?? 'member',
        status: json['status'],
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'username': username,
        'email': email,
        'displayName': displayName,
        'avatarUrl': avatarUrl,
        'role': role,
      };
}
