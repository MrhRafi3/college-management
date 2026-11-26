import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/network/dto/auth_dtos.dart';
import '../../../l10n/app_localizations.dart';
import '../application/auth_controller.dart';
import '../data/auth_repository.dart';
import 'college_id_picker.dart';

class StudentRegistrationScreen extends ConsumerStatefulWidget {
  const StudentRegistrationScreen({super.key});

  @override
  ConsumerState<StudentRegistrationScreen> createState() =>
      _StudentRegistrationScreenState();
}

class _StudentRegistrationScreenState
    extends ConsumerState<StudentRegistrationScreen> {
  final _fullNameController = TextEditingController();
  final _emailController = TextEditingController();
  final _phoneController = TextEditingController();
  final _studentIdController = TextEditingController();
  final _passwordController = TextEditingController();

  AcademicCatalogDto? _catalog;
  String? _loadError;
  String? _programId;
  String? _departmentId;
  String? _sessionId;
  String? _termId;
  String? _batchId;
  String? _sectionId;
  PickedCollegeIdFile? _collegeIdFile;
  String? _validationError;

  @override
  void initState() {
    super.initState();
    _loadCatalog();
  }

  @override
  void dispose() {
    _fullNameController.dispose();
    _emailController.dispose();
    _phoneController.dispose();
    _studentIdController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _loadCatalog() async {
    try {
      final catalog = await ref
          .read(authRepositoryProvider)
          .fetchAcademicCatalog();
      if (!mounted) return;
      final firstProg = catalog.programs.firstOrNull?.id;
      final depts = catalog.departments
          .where((d) => d.programId == firstProg)
          .toList();
      final firstDept =
          (depts.firstOrNull ?? catalog.departments.firstOrNull)?.id;
      final firstSession = catalog.sessions.firstOrNull?.id;
      final terms = catalog.terms
          .where((t) => t.sessionId == firstSession)
          .toList();
      final firstTerm = (terms.firstOrNull ?? catalog.terms.firstOrNull)?.id;
      final batches = catalog.batches
          .where(
            (b) => b.departmentId == firstDept && b.sessionId == firstSession,
          )
          .toList();
      final firstBatch =
          (batches.firstOrNull ?? catalog.batches.firstOrNull)?.id;
      final sections = catalog.sections
          .where((s) => s.batchId == firstBatch)
          .toList();
      final firstSection =
          (sections.firstOrNull ?? catalog.sections.firstOrNull)?.id;

      setState(() {
        _catalog = catalog;
        _programId = firstProg;
        _departmentId = firstDept;
        _sessionId = firstSession;
        _termId = firstTerm;
        _batchId = firstBatch;
        _sectionId = firstSection;
      });
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _loadError = error.toString();
      });
    }
  }

  Widget _buildSelector({
    required String label,
    required String? value,
    required List<AcademicNodeDto> items,
    required ValueChanged<String?> onChanged,
  }) {
    final effectiveValue = items.any((item) => item.id == value) ? value : null;
    return InputDecorator(
      decoration: InputDecoration(
        labelText: label,
        border: const OutlineInputBorder(),
        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      ),
      child: DropdownButtonHideUnderline(
        child: DropdownButton<String>(
          isExpanded: true,
          value: effectiveValue,
          items: items
              .map(
                (item) => DropdownMenuItem<String>(
                  value: item.id,
                  child: Text(
                    item.displayLabel,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
              )
              .toList(),
          onChanged: onChanged,
        ),
      ),
    );
  }

  Future<void> _attachCollegeId() async {
    final picker = ref.read(collegeIdPickerProvider);
    try {
      final file = await picker();
      if (!mounted) return;
      if (file != null) {
        setState(() {
          _collegeIdFile = file;
          _validationError = null;
        });
      }
    } on CollegeIdPickerException catch (error) {
      if (!mounted) return;
      setState(() {
        _validationError = error.message;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _validationError =
            'Unable to attach College ID image. Please try again.';
      });
    }
  }

  Future<void> _submit() async {
    final file = _collegeIdFile;
    if (_programId == null ||
        _departmentId == null ||
        _sessionId == null ||
        _termId == null ||
        _batchId == null ||
        _sectionId == null ||
        file == null) {
      setState(() {
        _validationError = 'Please complete all academic selections and attach your College ID image.';
      });
      return;
    }

    setState(() {
      _validationError = null;
    });

    await ref
        .read(authControllerProvider.notifier)
        .registerStudent(
          StudentRegistrationInput(
            fullName: _fullNameController.text,
            email: _emailController.text,
            phone: _phoneController.text,
            password: _passwordController.text,
            studentIdNumber: _studentIdController.text,
            programId: _programId!,
            departmentId: _departmentId!,
            sessionId: _sessionId!,
            termId: _termId!,
            batchId: _batchId!,
            sectionId: _sectionId!,
            collegeIdBytes: file.bytes,
            collegeIdFilename: file.filename,
          ),
        );
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final authState = ref.watch(authControllerProvider);
    final catalog = _catalog;

    return Scaffold(
      appBar: AppBar(
        title: Text(l10n.registrationTitle),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.go('/login'),
        ),
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: catalog == null
              ? _loadError != null
                    ? Text(_loadError!)
                    : const Center(child: CircularProgressIndicator())
              : Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    TextField(
                      controller: _fullNameController,
                      decoration: InputDecoration(
                        labelText: l10n.fullNameLabel,
                        border: const OutlineInputBorder(),
                      ),
                    ),
                    const SizedBox(height: 10),
                    TextField(
                      controller: _emailController,
                      keyboardType: TextInputType.emailAddress,
                      decoration: InputDecoration(
                        labelText: l10n.emailLabel,
                        border: const OutlineInputBorder(),
                      ),
                    ),
                    const SizedBox(height: 10),
                    TextField(
                      controller: _phoneController,
                      keyboardType: TextInputType.phone,
                      decoration: InputDecoration(
                        labelText: l10n.phoneLabel,
                        border: const OutlineInputBorder(),
                      ),
                    ),
                    const SizedBox(height: 10),
                    TextField(
                      controller: _studentIdController,
                      decoration: InputDecoration(
                        labelText: l10n.studentIdLabel,
                        border: const OutlineInputBorder(),
                      ),
                    ),
                    const SizedBox(height: 10),
                    TextField(
                      controller: _passwordController,
                      obscureText: true,
                      decoration: InputDecoration(
                        labelText: l10n.passwordLabel,
                        border: const OutlineInputBorder(),
                      ),
                    ),
                    const SizedBox(height: 12),
                    _buildSelector(
                      label: l10n.programLabel,
                      value: _programId,
                      items: catalog.programs,
                      onChanged: (next) {
                        final depts = catalog.departments
                            .where((d) => d.programId == next)
                            .toList();
                        final nextDept = depts.firstOrNull?.id;
                        final batches = catalog.batches
                            .where(
                              (b) =>
                                  b.departmentId == nextDept &&
                                  b.sessionId == _sessionId,
                            )
                            .toList();
                        final nextBatch = batches.firstOrNull?.id;
                        final sections = catalog.sections
                            .where((s) => s.batchId == nextBatch)
                            .toList();
                        setState(() {
                          _programId = next;
                          _departmentId = nextDept;
                          _batchId = nextBatch;
                          _sectionId = sections.firstOrNull?.id;
                        });
                      },
                    ),
                    const SizedBox(height: 10),
                    _buildSelector(
                      label: l10n.departmentLabel,
                      value: _departmentId,
                      items: catalog.departments
                          .where(
                            (d) =>
                                _programId == null || d.programId == _programId,
                          )
                          .toList(),
                      onChanged: (next) {
                        final batches = catalog.batches
                            .where(
                              (b) =>
                                  b.departmentId == next &&
                                  b.sessionId == _sessionId,
                            )
                            .toList();
                        final nextBatch = batches.firstOrNull?.id;
                        final sections = catalog.sections
                            .where((s) => s.batchId == nextBatch)
                            .toList();
                        setState(() {
                          _departmentId = next;
                          _batchId = nextBatch;
                          _sectionId = sections.firstOrNull?.id;
                        });
                      },
                    ),
                    const SizedBox(height: 10),
                    _buildSelector(
                      label: l10n.sessionLabel,
                      value: _sessionId,
                      items: catalog.sessions,
                      onChanged: (next) {
                        final terms = catalog.terms
                            .where((t) => t.sessionId == next)
                            .toList();
                        final batches = catalog.batches
                            .where(
                              (b) =>
                                  b.departmentId == _departmentId &&
                                  b.sessionId == next,
                            )
                            .toList();
                        final nextBatch = batches.firstOrNull?.id;
                        final sections = catalog.sections
                            .where((s) => s.batchId == nextBatch)
                            .toList();
                        setState(() {
                          _sessionId = next;
                          _termId = terms.firstOrNull?.id;
                          _batchId = nextBatch;
                          _sectionId = sections.firstOrNull?.id;
                        });
                      },
                    ),
                    const SizedBox(height: 10),
                    _buildSelector(
                      label: l10n.termLabel,
                      value: _termId,
                      items: catalog.terms
                          .where(
                            (t) =>
                                _sessionId == null || t.sessionId == _sessionId,
                          )
                          .toList(),
                      onChanged: (next) => setState(() => _termId = next),
                    ),
                    const SizedBox(height: 10),
                    _buildSelector(
                      label: l10n.batchLabel,
                      value: _batchId,
                      items: catalog.batches
                          .where(
                            (b) =>
                                (_departmentId == null ||
                                    b.departmentId == _departmentId) &&
                                (_sessionId == null ||
                                    b.sessionId == _sessionId),
                          )
                          .toList(),
                      onChanged: (next) {
                        final sections = catalog.sections
                            .where((s) => s.batchId == next)
                            .toList();
                        setState(() {
                          _batchId = next;
                          _sectionId = sections.firstOrNull?.id;
                        });
                      },
                    ),
                    const SizedBox(height: 10),
                    _buildSelector(
                      label: l10n.sectionLabel,
                      value: _sectionId,
                      items: catalog.sections
                          .where(
                            (s) => _batchId == null || s.batchId == _batchId,
                          )
                          .toList(),
                      onChanged: (next) => setState(() => _sectionId = next),
                    ),
                    const SizedBox(height: 14),
                    Text(
                      l10n.collegeIdSectionTitle,
                      style: Theme.of(context).textTheme.titleSmall,
                    ),
                    const SizedBox(height: 6),
                    OutlinedButton.icon(
                      onPressed: _attachCollegeId,
                      icon: const Icon(Icons.upload_file),
                      label: Text(l10n.attachCollegeIdButton),
                    ),
                    if (_collegeIdFile != null)
                      Padding(
                        padding: const EdgeInsets.only(top: 6),
                        child: Text(
                          '${l10n.collegeIdAttachedLabel}: ${_collegeIdFile!.filename}',
                        ),
                      ),
                    if (_validationError != null ||
                        authState.errorMessage != null) ...[
                      const SizedBox(height: 10),
                      Text(
                        _validationError ?? authState.errorMessage!,
                        style: TextStyle(
                          color: Theme.of(context).colorScheme.error,
                        ),
                      ),
                    ],
                    const SizedBox(height: 16),
                    FilledButton(
                      onPressed: authState.isBusy ? null : _submit,
                      child: Text(l10n.submitRegistrationButton),
                    ),
                  ],
                ),
        ),
      ),
    );
  }
}
