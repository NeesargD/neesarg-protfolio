import 'package:flutter/material.dart';

import '../core/theme/app_colors.dart';

/// A strip of trackside kerb, or of chequered flag.
class Kerb extends StatelessWidget {
  const Kerb({super.key, this.flag = false});

  final bool flag;

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    return CustomPaint(
      size: Size(double.infinity, flag ? 24 : 10),
      painter: _KerbPainter(flag, AppColors.accent, AppColors.ink),
    );
  }
}

class _KerbPainter extends CustomPainter {
  _KerbPainter(this.flag, this.red, this.ink);

  final bool flag;
  final Color red;
  final Color ink;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()..color = flag ? ink : red;
    if (flag) {
      final s = size.height / 2;
      for (var i = 0; i * s < size.width; i++) {
        canvas.drawRect(Rect.fromLTWH(i * s, i.isEven ? 0 : s, s, s), paint);
      }
      return;
    }
    const block = 56.0;
    for (var x = 0.0; x < size.width; x += block * 2) {
      canvas.drawRect(Rect.fromLTWH(x, 0, block, size.height), paint);
    }
  }

  @override
  bool shouldRepaint(_KerbPainter old) =>
      old.flag != flag || old.red != red || old.ink != ink;
}
