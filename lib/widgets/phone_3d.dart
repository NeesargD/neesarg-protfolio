import 'dart:math';
import 'dart:ui' show lerpDouble;

import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:visibility_detector/visibility_detector.dart';

import '../core/theme/app_colors.dart';
import '../core/utils/responsive.dart';
import 'cursor/cursor_controller.dart';
import 'phone_home.dart';

/// A realistic phone as a true 3D object (Matrix4 perspective). At rest it sits
/// to the RIGHT, angled, lit and cursor-reactive, its screen showing the
/// nine shipped apps. As [progress] grows (driven by scroll) it
/// swings to centre, faces the viewer and zooms in — so its screen fills the
/// viewport and hands off to the real (mobile-framed) page.
class Phone3D extends StatefulWidget {
  const Phone3D({super.key, required this.progress});

  /// 0 = hero at rest, 1 = zoomed fully into the screen.
  final double progress;

  @override
  State<Phone3D> createState() => _Phone3DState();
}

class _Phone3DState extends State<Phone3D> with SingleTickerProviderStateMixin {
  late final Ticker _ticker;
  double _t = 0;
  double _cx = 0, _cy = 0, _cxT = 0, _cyT = 0;
  bool _visible = false;

  CursorController? _cursor;
  Size _screenSize = Size.zero;
  final ValueNotifier<int> _tick = ValueNotifier(0);

  @override
  void initState() {
    super.initState();
    _ticker = createTicker(_onTick);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _screenSize = MediaQuery.sizeOf(context);
    final c = CursorScope.maybeOf(context);
    if (c != _cursor) {
      _cursor?.target.removeListener(_onCursor);
      _cursor = c;
      _cursor?.target.addListener(_onCursor);
    }
  }

  void _onCursor() {
    if (_screenSize.width == 0) return;
    final p = _cursor!.target.value;
    _cxT = ((p.dx / _screenSize.width) - 0.5) * 2;
    _cyT = ((p.dy / _screenSize.height) - 0.5) * 2;
  }

  void _onTick(Duration elapsed) {
    _t += 0.016;
    _cx += (_cxT - _cx) * 0.05;
    _cy += (_cyT - _cy) * 0.05;
    _tick.value++;
  }

  void _onVisibility(VisibilityInfo info) {
    final v = info.visibleFraction > 0.05;
    if (v == _visible) return;
    _visible = v;
    if (v) {
      _ticker.start();
    } else {
      _ticker.stop();
    }
  }

  @override
  void dispose() {
    _cursor?.target.removeListener(_onCursor);
    _ticker.dispose();
    _tick.dispose();
    super.dispose();
  }

  double _ss(double a, double b, double x) {
    final t = ((x - a) / (b - a)).clamp(0.0, 1.0);
    return t * t * (3 - 2 * t);
  }

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    final vp = MediaQuery.sizeOf(context);
    final isMobile = Responsive.isMobile(context);
    final isTablet = Responsive.isTablet(context);
    // Mobile: a large phone in the flow of the page, as wide as it can be
    // without crowding. Desktop: a layer that fills the viewport.
    final phoneH = isMobile
        ? min(vp.width * 0.64, 300.0) * 2.05
        : min(vp.height * 0.62, vp.width * 0.62);
    final phoneW = phoneH / 2.05;
    final p = widget.progress;
    final faceP = _ss(0.0, 0.5, p);
    final posP = _ss(0.0, 0.62, p);
    final scale = lerpDouble(0.96, 2.5, p * p)!;

    // Rest pose on desktop: centre-right, above the intro.
    final rest = Alignment(isTablet ? 0.94 : 0.62, isTablet ? -0.3 : -0.16);
    final align = Alignment.lerp(rest, Alignment.center, posP)!;

    return VisibilityDetector(
      key: const ValueKey('phone3d'),
      onVisibilityChanged: _onVisibility,
      child: isMobile
          ? _posed(phoneW, phoneH, 1, faceP)
          : Align(
              alignment: align,
              child: _posed(phoneW, phoneH, scale, faceP),
            ),
    );
  }

  Widget _posed(double w, double h, double scale, double faceP) =>
      AnimatedBuilder(
        animation: _tick,
        builder: (context, child) {
          final sway = sin(_t * 0.6);
          final rotY = (1 - faceP) * (-0.42 + sway * 0.06 + _cx * 0.3);
          final rotX = (1 - faceP) * (0.12 + _cy * 0.16 - sway * 0.03);
          final m = Matrix4.identity()
            ..setEntry(3, 2, 0.0013)
            ..rotateX(rotX)
            ..rotateY(rotY)
            ..scaleByDouble(scale, scale, 1, 1);
          return Transform(
            transform: m,
            alignment: Alignment.center,
            child: _PhoneBody(width: w, height: h, rotY: rotY),
          );
        },
      );
}

class _PhoneBody extends StatelessWidget {
  const _PhoneBody({
    required this.width,
    required this.height,
    required this.rotY,
  });

  final double width;
  final double height;
  final double rotY;

  @override
  Widget build(BuildContext context) {
    final radius = width * 0.15;
    final bezel = width * 0.028;
    return Container(
      width: width,
      height: height,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(radius),
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF5B5C62), Color(0xFF141416)],
        ),
        border: Border.all(color: Colors.white.withValues(alpha: 0.08)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.3),
            blurRadius: 44,
            spreadRadius: -16,
            offset: const Offset(0, 32),
          ),
        ],
      ),
      padding: EdgeInsets.all(bezel),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(radius - bezel),
        child: Stack(
          fit: StackFit.expand,
          children: [
            // Laid out at one phone width, then scaled, so the text never
            // rewraps on small screens.
            FittedBox(
              child: SizedBox(
                width: PhoneHome.width,
                height:
                    PhoneHome.width *
                    (height - bezel * 2) /
                    (width - bezel * 2),
                child: const PhoneHome(),
              ),
            ),
            // Notch.
            Align(
              alignment: Alignment.topCenter,
              child: Container(
                margin: EdgeInsets.only(top: width * 0.03),
                width: width * 0.3,
                height: width * 0.05,
                decoration: BoxDecoration(
                  color: Colors.black.withValues(alpha: 0.9),
                  borderRadius: BorderRadius.circular(width * 0.03),
                ),
              ),
            ),
            // Glass sheen that shifts with rotation.
            IgnorePointer(
              child: DecoratedBox(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment(-1 + rotY * 2.2, -1),
                    end: Alignment(1 + rotY * 2.2, 1),
                    colors: [
                      Colors.white.withValues(alpha: 0.1),
                      Colors.white.withValues(alpha: 0.0),
                      Colors.white.withValues(alpha: 0.04),
                    ],
                    stops: const [0, 0.45, 1],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
