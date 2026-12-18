import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

import '../core/theme/app_colors.dart';
import '../core/theme/app_motion.dart';
import '../core/theme/app_text_styles.dart';
import '../core/utils/responsive.dart';
import '../widgets/aurora_background.dart';
import '../widgets/phone_3d.dart';
import '../widgets/spatial_button.dart';
import 'hero_section.dart';

/// The phone-sized opening. Unlike desktop, where the page flies into a fixed
/// hero, this is ordinary content: the words first, then the phone, which
/// turns to face you as it scrolls up.
class HeroMobile extends StatelessWidget {
  const HeroMobile({
    super.key,
    required this.play,
    required this.scroll,
    required this.onWork,
  });

  final bool play;
  final ValueListenable<double> scroll;
  final VoidCallback onWork;

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    final size = MediaQuery.sizeOf(context);
    final gutter = Responsive.gutter(context);
    final top = MediaQuery.paddingOf(context).top;
    final words = (size.width * 0.18).clamp(46.0, size.height * 0.088);

    return Stack(
      children: [
        const Positioned.fill(child: AuroraBackground()),
        Padding(
          padding: EdgeInsets.fromLTRB(gutter, top + 88, gutter, 32),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              HeroEyebrow(play: play),
              const SizedBox(height: 14),
              Semantics(
                header: true,
                child: HeroHeadline(play: play, size: words),
              ),
              const SizedBox(height: 20),
              AnimatedOpacity(
                opacity: play ? 1 : 0,
                duration: AppMotion.slow,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '5+ years shipping iOS and Android apps in healthcare '
                      'and e-commerce.',
                      style: AppText.sans(
                        size: 18,
                        height: 1.45,
                        color: AppColors.muted,
                      ),
                    ),
                    const SizedBox(height: 22),
                    Wrap(
                      spacing: 10,
                      runSpacing: 10,
                      children: [
                        const SpatialButton(label: 'Explore in 3D'),
                        OutlinePill(label: 'See my work', onTap: onWork),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 36),
              Center(
                child: ValueListenableBuilder<double>(
                  valueListenable: scroll,
                  builder: (context, offset, _) =>
                      Phone3D(progress: (offset / size.height).clamp(0.0, 1.0)),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

/// A quiet button for touch screens, the same height as [SpatialButton].
class OutlinePill extends StatelessWidget {
  const OutlinePill({
    super.key,
    required this.label,
    required this.onTap,
    this.icon,
  });

  final String label;
  final VoidCallback onTap;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    return OutlinedButton(
      onPressed: onTap,
      style: OutlinedButton.styleFrom(
        foregroundColor: AppColors.ink,
        side: BorderSide(color: AppColors.lineStrong),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(6)),
        minimumSize: const Size(52, 52),
        visualDensity: VisualDensity.standard,
        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
        padding: const EdgeInsets.symmetric(horizontal: 20),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Flexible(
            child: Text(
              label,
              style: AppText.sans(
                size: 16,
                height: 1.2,
                weight: FontWeight.w600,
              ),
            ),
          ),
          if (icon != null) ...[
            const SizedBox(width: 8),
            Icon(icon, size: 18, color: AppColors.muted),
          ],
        ],
      ),
    );
  }
}
