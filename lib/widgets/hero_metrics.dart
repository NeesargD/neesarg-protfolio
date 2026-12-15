import 'dart:math';
import 'dart:ui';

/// Sizes the hero's separate layers share, so the headline, the phone and the
/// 3D button keep out of each other's way at every screen size.
class HeroMetrics {
  HeroMetrics._();

  /// Distance from the bottom edge to the 3D button, clearing the marquee.
  static const double ctaBottom = 108;

  /// From the bottom edge to the headline on mobile: button plus a gap.
  static const double mobileTextBottom = ctaBottom + 76;

  static double displaySize(Size screen, {required bool isMobile}) => (isMobile
          ? min(screen.width * 0.18, screen.height * 0.083)
          : min(screen.width * 0.135, (screen.height - 390) / 2.95))
      .clamp(32.0, 200.0);

  /// Everything below the phone on mobile: three headline lines, the button
  /// and the marquee.
  static double mobileTextBlock(Size screen) =>
      displaySize(screen, isMobile: true) * 2.85 + mobileTextBottom + 8;
}
