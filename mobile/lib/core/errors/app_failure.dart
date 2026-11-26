sealed class AppFailure {
  const AppFailure(this.message, {this.code});

  final String message;
  final String? code;
}

final class NetworkFailure extends AppFailure {
  const NetworkFailure(super.message, {super.code});
}

final class ApiFailure extends AppFailure {
  const ApiFailure(super.message, {super.code, this.statusCode});

  final int? statusCode;
}

final class StorageFailure extends AppFailure {
  const StorageFailure(super.message, {super.code});
}

final class UnknownFailure extends AppFailure {
  const UnknownFailure(super.message, {super.code});
}
