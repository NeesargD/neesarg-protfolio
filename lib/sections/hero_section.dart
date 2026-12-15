import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';

import '../core/data/resume_data.dart';
import '../core/theme/app_colors.dart';
import '../core/theme/app_text_styles.dart';
import '../core/utils/responsive.dart';
import '../widgets/aurora_background.dart';
import '../widgets/cursor/parallax.dart';
import '../widgets/hero_metrics.dart';
import '../widgets/marquee.dart';
import '../widgets/phone_3d.dart';
import '../widgets/rising_text.dart';
import '../widgets/spatial_button.dart';

/// A fixed hero the "camera" flies into: as the page scrolls through its first
/// viewport, the whole hero scales up toward the wireframe phone and fades,
/// revealing the next section beneath. Decorative, so it ignores pointers and
/// lets scroll pass through to the list underneath.
class HeroZoomOverlay extends StatelessWidget {
  const HeroZoomOverlay({
    super.key,
    required this.scroll,
    required this.viewportH,
    required this.play,
  });

  final ValueListenable<double> scroll;
  final double viewportH;
  final bool play;

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    return IgnorePointer(
      child: ValueListenableBuilder<double>(
        valueListenable: scroll,
        builder: (context, offset, _) {
          final p = (offset / viewportH).clamp(0.0, 1.0);
          // Fully gone — don't build the hero (frees its tickers).
          if (p >= 1.0) return const SizedBox.shrink();
          // Backdrop (name + aurora) fades early so the phone becomes the
          // focus; the whole layer dissolves at the very end to hand off to
          // the real content beneath.
          final bgFade = (1 - (p / 0.32)).clamp(0.0, 1.0);
          final overlayFade = (1 - ((p - 0.82) / 0.18)).clamp(0.0, 1.0);
          return Opacity(
            opacity: overlayFade,
            child: Stack(
              children: [
                Opacity(opacity: bgFade, child: HeroSection(play: play)),
                Positioned.fill(child: Phone3D(progress: p)),
              ],
            ),
          );
        },
      ),
    );
  }
}

/// The way into the 3D world, pinned to the hero's lower left. It fades with
/// the headline as the page scrolls, and stops taking taps once it is gone.
class HeroSpatialCta extends StatelessWidget {
  const HeroSpatialCta({
    super.key,
    required this.scroll,
    required this.viewportH,
    required this.play,
  });

  final ValueListenable<double> scroll;
  final double viewportH;
  final bool play;

  @override
  Widget build(BuildContext context) {
    return Positioned(
      left: Responsive.gutter(context),
      bottom: HeroMetrics.ctaBottom,
      child: ValueListenableBuilder<double>(
        valueListenable: scroll,
        builder: (context, offset, child) {
          final fade = (1 - offset / viewportH / 0.2).clamp(0.0, 1.0);
          if (fade == 0) return const SizedBox.shrink();
          return Opacity(opacity: fade, child: child);
        },
        child: const SpatialButton()
            .animate(target: play ? 1 : 0)
            .fadeIn(duration: 700.ms, delay: 600.ms),
      ),
    );
  }
}

/// Full-viewport opening: oversized editorial name + intro, an animated glow
/// backdrop and a skills marquee anchored to the bottom.
class HeroSection extends StatelessWidget {
  const HeroSection({super.key, required this.play});

  /// Flips true once the intro loader lifts, triggering the headline reveal.
  final bool play;

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    final size = MediaQuery.sizeOf(context);
    final gutter = Responsive.gutter(context);
    final isMobile = Responsive.isMobile(context);

    final displaySize = HeroMetrics.displaySize(size, isMobile: isMobile);

    return SizedBox(
      height: size.height,
      child: Stack(
        children: [
          const Positioned.fill(
            child: Parallax(strength: 46, child: AuroraBackground()),
          ),
          Positioned.fill(
            child: Padding(
              padding: EdgeInsets.fromLTRB(gutter, 100, gutter, 0),
              child: isMobile
                  // Mobile: the phone (overlay) sits up top; the headline sits
                  // BELOW it. No overlap, phone is the star.
                  ? Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const SizedBox(height: 6),
                        _Eyebrow(play: play),
                        // The phone (overlay) floats in this gap, between the
                        // eyebrow above and the headline below.
                        const Spacer(),
                        Parallax(
                          strength: 10,
                          child: _Headline(play: play, size: displaySize),
                        ),
                        const SizedBox(height: HeroMetrics.mobileTextBottom),
                      ],
                    )
                  : Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Spacer(),
                        _Eyebrow(play: play),
                        const SizedBox(height: 20),
                        Parallax(
                          strength: 15,
                          child: _Headline(play: play, size: displaySize),
                        ),
                        const Spacer(),
                        _IntroRow(play: play),
                        const SizedBox(height: HeroMetrics.ctaBottom),
                      ],
                    ),
            ),
          ),
          Positioned(
            left: 0,
            right: 0,
            bottom: 28,
            child: _BottomMarquee(play: play),
          ),
        ],
      ),
    );
  }
}

/// The three-line headline. Scales down instead of wrapping if a fallback font
/// (before the web font arrives) turns out wider than the space.
class _Headline extends StatelessWidget {
  const _Headline({required this.play, required this.size});
  final bool play;
  final double size;

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    return FittedBox(
      fit: BoxFit.scaleDown,
      alignment: Alignment.topLeft,
      child: RisingLines(
        play: play,
        startDelay: const Duration(milliseconds: 150),
        lines: const [
          ResumeData.heroLineOne,
          ResumeData.heroLineTwo,
          ResumeData.heroLineThree,
        ],
        style: AppText.display(
          size: size,
          weight: FontWeight.w600,
          letterSpacing: -size * 0.02,
        ),
      ),
    );
  }
}

class _Eyebrow extends StatelessWidget {
  const _Eyebrow({required this.play});
  final bool play;

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    return FittedBox(
      fit: BoxFit.scaleDown,
      alignment: Alignment.centerLeft,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          _PulseDot(),
          const SizedBox(width: 10),
          Text(
            'AVAILABLE FOR WORK · BASED IN AHMEDABAD',
            style: AppText.mono(size: 12, color: AppColors.muted),
          ),
        ],
      ),
    )
        .animate(target: play ? 1 : 0)
        .fadeIn(duration: 600.ms, delay: 200.ms)
        .slideX(begin: -0.1, end: 0);
  }
}

class _PulseDot extends StatefulWidget {
  @override
  State<_PulseDot> createState() => _PulseDotState();
}

class _PulseDotState extends State<_PulseDot>
    with SingleTickerProviderStateMixin {
  late final AnimationController _c =
      AnimationController(vsync: this, duration: const Duration(seconds: 2))
        ..repeat();

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    return AnimatedBuilder(
      animation: _c,
      builder: (context, _) {
        return SizedBox(
          width: 10,
          height: 10,
          child: Stack(
            alignment: Alignment.center,
            children: [
              Opacity(
                opacity: (1 - _c.value).clamp(0.0, 1.0),
                child: Transform.scale(
                  scale: 1 + _c.value * 1.8,
                  child: Container(
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      border: Border.all(color: AppColors.accent),
                    ),
                  ),
                ),
              ),
              Container(
                width: 6,
                height: 6,
                decoration: BoxDecoration(
                  color: AppColors.accent,
                  shape: BoxShape.circle,
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

/// Intro copy beside the (separately layered) 3D button, with the scroll cue
/// at the far right. Desktop and tablet only; mobile gives the room to the phone.
class _IntroRow extends StatelessWidget {
  const _IntroRow({required this.play});
  final bool play;

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    return Row(
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [
        // Room for the 3D button, which lives above the pointer-proof hero.
        const SizedBox(width: 286),
        Expanded(
          child: Align(
            alignment: Alignment.bottomLeft,
            heightFactor: 1,
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 470),
              child: Text(
                ResumeData.intro,
                style: AppText.sans(
                  size: 16,
                  height: 1.5,
                  color: AppColors.muted,
                ),
              ),
            ),
          ),
        ),
        const SizedBox(width: 32),
        Text('SCROLL', style: AppText.mono(size: 11)),
        const SizedBox(width: 10),
        Icon(Icons.arrow_downward, size: 16, color: AppColors.accent),
      ],
    ).animate(target: play ? 1 : 0).fadeIn(
          duration: 700.ms,
          delay: 700.ms,
        );
  }
}

class _BottomMarquee extends StatelessWidget {
  const _BottomMarquee({required this.play});
  final bool play;

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    return Column(
      children: [
        Divider(color: AppColors.line, height: 1),
        const SizedBox(height: 18),
        // Bounded height — the marquee's OverflowBox needs a finite height
        // constraint (the parent Positioned gives it unbounded height).
        SizedBox(
          height: 30,
          child: Marquee(
            velocity: 40,
            spacing: 44,
            children: [
              for (final s in ResumeData.skillMarquee)
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      s,
                      style: AppText.display(
                        size: 20,
                        weight: FontWeight.w500,
                        letterSpacing: 0,
                        style: FontStyle.italic,
                      ),
                    ),
                    const SizedBox(width: 44),
                    Container(
                      width: 6,
                      height: 6,
                      decoration: BoxDecoration(
                        color: AppColors.accent,
                        shape: BoxShape.circle,
                      ),
                    ),
                  ],
                ),
            ],
          ),
        ),
      ],
    ).animate(target: play ? 1 : 0).fadeIn(duration: 800.ms, delay: 900.ms);
  }
}
