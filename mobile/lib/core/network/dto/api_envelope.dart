class ApiSuccessEnvelope<T> {
  const ApiSuccessEnvelope({
    required this.success,
    required this.data,
    this.message,
  });

  final bool success;
  final T data;
  final String? message;

  factory ApiSuccessEnvelope.fromJson(
    Map<String, dynamic> json,
    T Function(Object? raw) fromData,
  ) {
    final success = json['success'];
    if (success != true) {
      throw const FormatException(
        'Expected success=true in ApiSuccessEnvelope',
      );
    }
    return ApiSuccessEnvelope<T>(
      success: true,
      data: fromData(json['data']),
      message: json['message'] as String?,
    );
  }
}

class ApiErrorDetail {
  const ApiErrorDetail({required this.code, required this.message});

  final String code;
  final String message;

  factory ApiErrorDetail.fromJson(Map<String, dynamic> json) {
    return ApiErrorDetail(
      code: json['code'] as String,
      message: json['message'] as String,
    );
  }
}

class ApiErrorEnvelope {
  const ApiErrorEnvelope({required this.success, required this.error});

  final bool success;
  final ApiErrorDetail error;

  factory ApiErrorEnvelope.fromJson(Map<String, dynamic> json) {
    final success = json['success'];
    if (success != false) {
      throw const FormatException('Expected success=false in ApiErrorEnvelope');
    }
    return ApiErrorEnvelope(
      success: false,
      error: ApiErrorDetail.fromJson(json['error'] as Map<String, dynamic>),
    );
  }
}

class HealthStatusDto {
  const HealthStatusDto({
    required this.status,
    required this.database,
    required this.timestampUtc,
    required this.storageDriver,
  });

  final String status;
  final String database;
  final DateTime timestampUtc;
  final String storageDriver;

  factory HealthStatusDto.fromJson(Map<String, dynamic> json) {
    return HealthStatusDto(
      status: json['status'] as String,
      database: json['database'] as String,
      timestampUtc: DateTime.parse(json['timestampUtc'] as String).toUtc(),
      storageDriver: json['storageDriver'] as String,
    );
  }
}
