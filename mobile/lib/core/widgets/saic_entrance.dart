import 'package:material_ui/material_ui.dart';

import '../../app/theme/saic_tokens.dart';

/// Adds a short entrance to important dashboard content, respecting the
/// platform's reduced-motion preference.
class SaicEntrance extends StatelessWidget {
  const SaicEntrance({super.key, required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    if (MediaQuery.disableAnimationsOf(context)) return child;

    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: 1),
      duration: SaicMotion.entrance,
      curve: Curves.easeOutCubic,
      builder: (context, progress, child) => Opacity(
        opacity: progress,
        child: Transform.translate(
          offset: Offset(0, 8 * (1 - progress)),
          child: child,
        ),
      ),
      child: child,
    );
  }
}
