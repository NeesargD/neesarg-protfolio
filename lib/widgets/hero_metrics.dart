import 'dart:math';
import 'dart:ui';

/// Sizes the desktop hero's separate layers share, so the headline, the phone
/// and the 3D button keep out of each other's way at every screen size.
class HeroMetrics {
  HeroMetrics._();

  /// Distance from the bottom edge to the 3D button, clearing the marquee.
  static const double ctaBottom = 108;

  static double displaySize(Size screen) => min(
    screen.width * 0.145,
    (screen.height - 420) / 2.75,
  ).clamp(32.0, 240.0);
}
