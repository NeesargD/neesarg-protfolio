import 'package:flutter/material.dart';

import '../core/data/resume_data.dart';
import '../core/theme/app_colors.dart';
import '../core/theme/app_motion.dart';
import '../core/theme/app_text_styles.dart';

/// A one-shot intro curtain: five start lights come on, go out, and the
/// panel lifts to reveal the page.
///
///  • [onRevealStart]    fires as the wipe begins (cue the hero to animate in).
///  • [onRevealComplete] fires once the curtain is fully gone (remove me).
class IntroLoader extends StatefulWidget {
  const IntroLoader({
    super.key,
    required this.onRevealStart,
    required this.onRevealComplete,
  });

  final VoidCallback onRevealStart;
  final VoidCallback onRevealComplete;

  @override
  State<IntroLoader> createState() => _IntroLoaderState();
}

class _IntroLoaderState extends State<IntroLoader>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;
  late final Animation<double> _count;
  late final Animation<double> _wipe;
  bool _revealFired = false;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1500),
    );

    _count = CurvedAnimation(
      parent: _controller,
      curve: const Interval(0.0, 0.68),
    );
    _wipe = CurvedAnimation(
      parent: _controller,
      curve: const Interval(0.82, 1.0, curve: AppMotion.weighted),
    );

    _controller.addListener(() {
      if (!_revealFired && _controller.value >= 0.82) {
        _revealFired = true;
        widget.onRevealStart();
      }
    });
    _controller.addStatusListener((status) {
      if (status == AnimationStatus.completed) widget.onRevealComplete();
    });

    WidgetsBinding.instance.addPostFrameCallback((_) => _controller.forward());
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    final size = MediaQuery.sizeOf(context);
    final lamp = (size.width * 0.11).clamp(34.0, 84.0);

    return AnimatedBuilder(
      animation: _controller,
      builder: (context, _) {
        // Five on, one at a time; then all out as the curtain lifts.
        final lit = _wipe.value > 0 ? 0 : (_count.value * 5).ceil();
        return Transform.translate(
          offset: Offset(0, -_wipe.value * size.height),
          child: ColoredBox(
            color: AppColors.background,
            child: Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Semantics(
                    label: 'Loading',
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        for (var i = 0; i < 5; i++)
                          Container(
                            width: lamp,
                            height: lamp,
                            margin: EdgeInsets.symmetric(
                              horizontal: lamp * 0.14,
                            ),
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: i < lit
                                  ? AppColors.accent
                                  : AppColors.surface,
                              border: Border.all(color: AppColors.lineStrong),
                            ),
                          ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 28),
                  Text(
                    ResumeData.contact.name.toUpperCase(),
                    style: AppText.display(size: lamp * 0.62),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}
