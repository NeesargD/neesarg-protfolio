import 'dart:ui' show ImageFilter;

import 'package:flutter/material.dart';

import '../core/theme/app_colors.dart';

/// A frosted-glass panel: a lifted translucent body, a bright specular highlight
/// catching the top edge, a hairline rim, and a soft shade at the foot for
/// depth — the "edge refraction" that makes glass read as glass rather than a
/// flat translucent box.
///
/// Two modes, chosen by [blurSigma]:
///  • `blurSigma == 0` — "faux glass": frosted fill + sheen + rim, no live blur.
///    GPU-cheap and safe for large panels that *scroll*, because the compositor
///    never re-samples a moving backdrop.
///  • `blurSigma > 0`  — a real [BackdropFilter] blur of whatever sits behind.
///    A live backdrop blur re-blurs its backdrop every frame, so reserve it for
///    small, mostly-fixed surfaces (e.g. the floating nav island).
///
/// Always wrapped in a [RepaintBoundary] so its paint is isolated from the
/// scrolling content around it.
class GlassSurface extends StatelessWidget {
  const GlassSurface({
    super.key,
    required this.child,
    this.borderRadius = 24,
    this.blurSigma = 0,
    this.padding,
    this.fillOpacity = 0.55,
    this.boxShadow,
  });

  final Widget child;
  final double borderRadius;

  /// Live backdrop-blur strength. `0` disables the [BackdropFilter] entirely.
  final double blurSigma;
  final EdgeInsetsGeometry? padding;

  /// How opaque the glass body is (0 = clear, 1 = solid surface colour).
  final double fillOpacity;
  final List<BoxShadow>? boxShadow;

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    final dark = context.isDarkTheme;
    final radius = BorderRadius.circular(borderRadius);

    // Body tint, lifted off the page so the panel reads as frosted glass rather
    // than a hole in the background. A touch of white/ink pulls it brighter
    // than the raw surface colour.
    final base = Color.alphaBlend(
      AppColors.surface.withValues(alpha: fillOpacity),
      AppColors.background,
    );
    final tint = Color.alphaBlend(
      (dark ? Colors.white : AppColors.ink).withValues(alpha: 0.04),
      base,
    );

    final sheen = Colors.white.withValues(alpha: dark ? 0.10 : 0.55);
    final shade = Colors.black.withValues(alpha: dark ? 0.14 : 0.03);
    final rim = dark
        ? Colors.white.withValues(alpha: 0.14)
        : AppColors.lineStrong;
    final topEdge = Colors.white.withValues(alpha: dark ? 0.22 : 0.75);

    Widget pane = Container(
      decoration: BoxDecoration(
        borderRadius: radius,
        gradient: LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [Color.alphaBlend(sheen, tint), tint, Color.alphaBlend(shade, tint)],
          stops: const [0.0, 0.45, 1.0],
        ),
        border: Border.all(color: rim),
      ),
      // A crisp specular line along the very top edge — the glass catching light.
      foregroundDecoration: BoxDecoration(
        borderRadius: radius,
        gradient: LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [topEdge, Colors.transparent],
          stops: const [0.0, 0.06],
        ),
      ),
      child: padding == null ? child : Padding(padding: padding!, child: child),
    );

    if (blurSigma > 0) {
      pane = BackdropFilter(
        filter: ImageFilter.blur(sigmaX: blurSigma, sigmaY: blurSigma),
        child: pane,
      );
    }

    return RepaintBoundary(
      child: DecoratedBox(
        // Ambient shadow lives outside the clip so it isn't clipped away.
        decoration: BoxDecoration(borderRadius: radius, boxShadow: boxShadow),
        child: ClipRRect(borderRadius: radius, child: pane),
      ),
    );
  }
}
